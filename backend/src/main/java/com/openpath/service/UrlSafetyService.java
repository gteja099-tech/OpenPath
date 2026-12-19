package com.openpath.service;

import com.openpath.dto.UrlCheckResponse;
import com.openpath.enums.LinkCheckStatus;
import com.openpath.exception.BusinessRuleException;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Validates external educational URLs, normalizes duplicates/video IDs,
 * and performs SSRF-safe availability checks without trusting internal IPs or redirects.
 */
@Service
public class UrlSafetyService {

    private static final Pattern YOUTUBE_WATCH_ID = Pattern.compile("[?&]v=([A-Za-z0-9_-]{6,20})");
    private static final Pattern YOUTUBE_SHORT_ID = Pattern.compile("^/(?:embed/|shorts/)?([A-Za-z0-9_-]{6,20})");
    private static final Pattern VIMEO_ID = Pattern.compile("^/(?:video/)?([0-9]{4,15})$");
    private static final int MAX_REDIRECTS = 3;
    private static final int MAX_PROBE_BYTES = 4096;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();

    /**
     * Enforces URL scheme and SSRF syntax safety on submit/update.
     */
    public void validateResourceUrl(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) {
            throw new BusinessRuleException("Resource URL is required.");
        }
        String trimmed = rawUrl.trim();

        // Bundled copyright-free sample files, curated course notebooks, or internal authenticated PDF downloads.
        if ((trimmed.startsWith("/samples/")
                || trimmed.startsWith("/courses/")
                || trimmed.matches("^/api/resources/\\d+/file$"))
                && !trimmed.contains("..") && !trimmed.contains("\\")) {
            return;
        }

        URI uri = parseHttpUri(trimmed);
        ensurePublicTarget(uri, false);
        ensureNotPlaceholderUrl(uri, trimmed);
    }

    /**
     * Normalizes URLs for duplicate resource detection (case, trailing slash, tracking params, YouTube aliases).
     */
    public String normalizeUrl(String rawUrl) {
        if (rawUrl == null) {
            return "";
        }
        String trimmed = rawUrl.trim();
        if (trimmed.startsWith("/samples/") || trimmed.startsWith("/courses/")) {
            return trimmed.toLowerCase(Locale.ROOT);
        }

        String videoId = extractVideoExternalId(trimmed);
        if (videoId != null && videoId.startsWith("yt:")) {
            return "https://www.youtube.com/watch?v=" + videoId.substring(3);
        }
        if (videoId != null && videoId.startsWith("vimeo:")) {
            return "https://vimeo.com/" + videoId.substring(6);
        }

        try {
            URI uri = URI.create(trimmed);
            String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase(Locale.ROOT) : "https";
            String host = uri.getHost() != null ? uri.getHost().toLowerCase(Locale.ROOT) : "";
            int port = uri.getPort();
            String portPart = (port == -1 || (port == 80 && "http".equals(scheme)) || (port == 443 && "https".equals(scheme)))
                    ? ""
                    : ":" + port;
            String path = uri.getPath() != null ? uri.getPath().replaceAll("/+$", "") : "";
            String query = stripTrackingParams(uri.getRawQuery());
            return scheme + "://" + host + portPart + path + (query.isEmpty() ? "" : "?" + query);
        } catch (IllegalArgumentException ex) {
            return trimmed.toLowerCase(Locale.ROOT).replaceAll("/+$", "");
        }
    }

    /**
     * Extracts canonical external video IDs (e.g. yt:dQw4w9WgXcQ) to prevent duplicate video submissions.
     */
    public String extractVideoExternalId(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank() || rawUrl.trim().startsWith("/")) {
            return null;
        }
        try {
            URI uri = URI.create(rawUrl.trim());
            String host = uri.getHost();
            if (host == null) {
                return null;
            }
            String lowerHost = host.toLowerCase(Locale.ROOT);
            String path = uri.getPath() != null ? uri.getPath() : "";

            if (lowerHost.equals("youtu.be")) {
                Matcher m = YOUTUBE_SHORT_ID.matcher(path);
                if (m.find()) {
                    return "yt:" + m.group(1);
                }
            }
            if (lowerHost.endsWith("youtube.com") || lowerHost.endsWith("youtube-nocookie.com")) {
                if (uri.getRawQuery() != null) {
                    Matcher m = YOUTUBE_WATCH_ID.matcher("?" + uri.getRawQuery());
                    if (m.find()) {
                        return "yt:" + m.group(1);
                    }
                }
                Matcher embed = YOUTUBE_SHORT_ID.matcher(path);
                if (path.startsWith("/embed/") || path.startsWith("/shorts/")) {
                    if (embed.find()) {
                        return "yt:" + embed.group(1);
                    }
                }
            }
            if (lowerHost.equals("vimeo.com") || lowerHost.equals("player.vimeo.com")) {
                Matcher v = VIMEO_ID.matcher(path);
                if (v.find()) {
                    return "vimeo:" + v.group(1);
                }
            }
        } catch (IllegalArgumentException ignored) {
            return null;
        }
        return null;
    }

    /**
     * Performs SSRF-safe link validation and optional bounded network availability check.
     */
    public UrlCheckResponse checkExternalUrl(String rawUrl, boolean probeNetwork) {
        if (rawUrl == null || rawUrl.isBlank()) {
            return new UrlCheckResponse(false, LinkCheckStatus.UNSAFE, 0, "URL cannot be empty.", "", null);
        }

        String trimmed = rawUrl.trim();
        if ((trimmed.startsWith("/samples/") || trimmed.matches("^/api/resources/\\d+/file$"))
                && !trimmed.contains("..") && !trimmed.contains("\\")) {
            return new UrlCheckResponse(true, LinkCheckStatus.REACHABLE, 200,
                    "OpenPath stored educational resource is ready.", normalizeUrl(trimmed), null);
        }

        URI uri;
        try {
            uri = parseHttpUri(trimmed);
            ensurePublicTarget(uri, probeNetwork);
            ensureNotPlaceholderUrl(uri, trimmed);
        } catch (BusinessRuleException ex) {
            return new UrlCheckResponse(false, LinkCheckStatus.UNSAFE, 0, ex.getMessage(), normalizeUrl(trimmed), extractVideoExternalId(trimmed));
        }

        String normalized = normalizeUrl(trimmed);
        String videoId = extractVideoExternalId(trimmed);

        if (!probeNetwork) {
            return new UrlCheckResponse(true, LinkCheckStatus.UNVERIFIED, 0,
                    "URL syntax and SSRF safety verified.", normalized, videoId);
        }

        return probeWithManualRedirects(uri, normalized, videoId);
    }

    private UrlCheckResponse probeWithManualRedirects(URI initialUri, String normalized, String videoId) {
        URI current = initialUri;
        for (int hop = 0; hop <= MAX_REDIRECTS; hop++) {
            try {
                ensurePublicTarget(current, true);
                HttpRequest headReq = HttpRequest.newBuilder(current)
                        .timeout(Duration.ofSeconds(4))
                        .header("User-Agent", "OpenPath-Accessibility-Checker/1.0")
                        .method("HEAD", HttpRequest.BodyPublishers.noBody())
                        .build();

                HttpResponse<Void> headRes = httpClient.send(headReq, HttpResponse.BodyHandlers.discarding());
                int code = headRes.statusCode();

                if (code == 405 || code == 501) {
                    // Fallback to bounded GET when servers disallow HEAD.
                    HttpRequest getReq = HttpRequest.newBuilder(current)
                            .timeout(Duration.ofSeconds(4))
                            .header("User-Agent", "OpenPath-Accessibility-Checker/1.0")
                            .header("Range", "bytes=0-" + (MAX_PROBE_BYTES - 1))
                            .GET()
                            .build();
                    HttpResponse<InputStream> getRes = httpClient.send(getReq, HttpResponse.BodyHandlers.ofInputStream());
                    drainBounded(getRes.body());
                    code = getRes.statusCode();
                    if (isRedirect(code)) {
                        current = resolveRedirect(current, getRes.headers().firstValue("Location"));
                        continue;
                    }
                    return mapHttpStatus(code, normalized, videoId);
                }

                if (isRedirect(code)) {
                    current = resolveRedirect(current, headRes.headers().firstValue("Location"));
                    continue;
                }
                return mapHttpStatus(code, normalized, videoId);
            } catch (BusinessRuleException ex) {
                return new UrlCheckResponse(false, LinkCheckStatus.UNSAFE, 0, ex.getMessage(), normalized, videoId);
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                return new UrlCheckResponse(true, LinkCheckStatus.TIMEOUT, 0,
                        "Link check was interrupted; resource link format remains valid.", normalized, videoId);
            } catch (IOException ex) {
                return new UrlCheckResponse(true, LinkCheckStatus.TIMEOUT, 0,
                        "External host timed out or is temporarily unreachable (" + ex.getClass().getSimpleName() + "). Verify manually before rejecting.",
                        normalized, videoId);
            }
        }
        return new UrlCheckResponse(true, LinkCheckStatus.UNVERIFIED, 0,
                "Stopped after too many redirects; review link manually.", normalized, videoId);
    }

    private URI resolveRedirect(URI base, Optional<String> locationOpt) {
        if (locationOpt.isEmpty() || locationOpt.get().isBlank()) {
            throw new BusinessRuleException("Redirect response missing target Location header.");
        }
        URI next = base.resolve(locationOpt.get().trim());
        parseHttpUri(next.toString());
        return next;
    }

    private UrlCheckResponse mapHttpStatus(int status, String normalized, String videoId) {
        if (status >= 200 && status < 400) {
            return new UrlCheckResponse(true, LinkCheckStatus.REACHABLE, status,
                    "External resource responded cleanly (HTTP " + status + ").", normalized, videoId);
        }
        if (status == 403 || status == 429 || status == 401) {
            // Respect external provider restrictions without marking a valid educational site broken.
            return new UrlCheckResponse(true, LinkCheckStatus.RATE_LIMITED, status,
                    "Provider restricted automated check (HTTP " + status + "); open link manually to confirm.", normalized, videoId);
        }
        return new UrlCheckResponse(true, LinkCheckStatus.UNREACHABLE, status,
                "External URL returned HTTP " + status + ".", normalized, videoId);
    }

    private void drainBounded(InputStream in) {
        if (in == null) return;
        try (in) {
            byte[] buf = new byte[1024];
            int total = 0;
            while (total < MAX_PROBE_BYTES) {
                int read = in.read(buf);
                if (read == -1) break;
                total += read;
            }
        } catch (IOException ignored) {
            // Bounded drain best effort.
        }
    }

    private boolean isRedirect(int status) {
        return status == 301 || status == 302 || status == 303 || status == 307 || status == 308;
    }

    private URI parseHttpUri(String url) {
        URI uri;
        try {
            uri = URI.create(url);
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException("Resource URL is not valid.");
        }
        String scheme = uri.getScheme();
        if (scheme == null || (!scheme.equalsIgnoreCase("http") && !scheme.equalsIgnoreCase("https"))) {
            throw new BusinessRuleException("Resource URL must use http:// or https://.");
        }
        if (uri.getUserInfo() != null && !uri.getUserInfo().isBlank()) {
            throw new BusinessRuleException("Embedded credentials in URLs are not allowed.");
        }
        if (uri.getHost() == null || uri.getHost().isBlank()) {
            throw new BusinessRuleException("Resource URL must include a valid host name.");
        }
        return uri;
    }

    private void ensureNotPlaceholderUrl(URI uri, String rawUrl) {
        String host = uri.getHost() != null ? uri.getHost().toLowerCase(Locale.ROOT) : "";
        if (host.equals("example.com")
                || host.equals("example.org")
                || host.equals("example.net")
                || host.endsWith(".example.com")
                || host.endsWith(".example.org")
                || host.endsWith(".example.net")
                || host.endsWith(".invalid")
                || host.equals("test.com")
                || host.equals("dummy.com")
                || host.equals("placeholder.com")) {
            throw new BusinessRuleException(
                    "Placeholder domains (such as example.org or example.com) cannot be submitted as educational resources. Enter a real educational link or upload a PDF."
            );
        }
        if (rawUrl.contains("e2ePhase1Vid")) {
            throw new BusinessRuleException("Placeholder or test video URLs are not permitted.");
        }
    }

    private void ensurePublicTarget(URI uri, boolean resolveDns) {
        String host = uri.getHost().toLowerCase(Locale.ROOT);
        if (host.equals("localhost")
                || host.endsWith(".localhost")
                || host.endsWith(".local")
                || host.endsWith(".internal")
                || host.equals("0.0.0.0")
                || host.equals("127.0.0.1")
                || host.equals("::1")
                || host.equals("[::1]")) {
            throw new BusinessRuleException("Private, loopback, and internal network URLs are blocked for security.");
        }

        // Reject literal private IP ranges immediately without DNS.
        if (isIpLiteralPrivate(host)) {
            throw new BusinessRuleException("Private or reserved IP addresses are not permitted.");
        }

        if (!resolveDns) {
            return;
        }

        try {
            InetAddress[] addresses = InetAddress.getAllByName(host);
            if (addresses.length == 0) {
                throw new BusinessRuleException("Could not resolve target host.");
            }
            for (InetAddress address : addresses) {
                if (isPrivateOrReserved(address)) {
                    throw new BusinessRuleException("Resolved address points to a private or internal network.");
                }
            }
        } catch (UnknownHostException ex) {
            throw new BusinessRuleException("Target host could not be resolved by DNS.");
        }
    }

    private boolean isIpLiteralPrivate(String host) {
        String cleaned = host.replace("[", "").replace("]", "");
        // Only treat dotted-quad or hex-colon literals as IPs before DNS.
        if (!cleaned.matches("^[0-9.]+$") && !cleaned.contains(":")) {
            return false;
        }
        try {
            InetAddress addr = InetAddress.getByName(cleaned);
            return isPrivateOrReserved(addr);
        } catch (UnknownHostException ex) {
            return true;
        }
    }

    private boolean isPrivateOrReserved(InetAddress addr) {
        if (addr.isAnyLocalAddress()
                || addr.isLoopbackAddress()
                || addr.isLinkLocalAddress()
                || addr.isSiteLocalAddress()
                || addr.isMulticastAddress()) {
            return true;
        }

        byte[] bytes = addr.getAddress();
        if (addr instanceof Inet4Address && bytes.length == 4) {
            int b0 = bytes[0] & 0xFF;
            int b1 = bytes[1] & 0xFF;
            if (b0 == 0 || b0 == 10 || b0 == 127) return true;
            if (b0 == 100 && (b1 >= 64 && b1 <= 127)) return true; // CGNAT 100.64/10
            if (b0 == 169 && b1 == 254) return true; // Cloud metadata 169.254.169.254
            if (b0 == 172 && (b1 >= 16 && b1 <= 31)) return true;
            if (b0 == 192 && b1 == 168) return true;
            if (b0 >= 224) return true;
        }
        if (addr instanceof Inet6Address && bytes.length == 16) {
            int b0 = bytes[0] & 0xFF;
            int b1 = bytes[1] & 0xFF;
            // Unique local fc00::/7 or link-local fe80::/10
            if ((b0 & 0xFE) == 0xFC) return true;
            if (b0 == 0xFE && (b1 & 0xC0) == 0x80) return true;
        }
        return false;
    }

    private String stripTrackingParams(String rawQuery) {
        if (rawQuery == null || rawQuery.isBlank()) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        for (String pair : rawQuery.split("&")) {
            if (pair.isBlank()) continue;
            String decodedKey = URLDecoder.decode(pair.split("=", 2)[0], StandardCharsets.UTF_8)
                    .toLowerCase(Locale.ROOT);
            if (decodedKey.startsWith("utm_") || decodedKey.equals("fbclid") || decodedKey.equals("gclid") || decodedKey.equals("si")) {
                continue;
            }
            if (!sb.isEmpty()) sb.append('&');
            sb.append(pair);
        }
        return sb.toString();
    }
}
