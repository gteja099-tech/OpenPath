package com.openpath.service;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * Generates clean, valid binary PDF 1.4 documents for accessibility analytics exports
 * using standard built-in PDF Helvetica typography without heavy external libraries.
 */
public final class SimplePdfReportBuilder {

    private SimplePdfReportBuilder() {
    }

    public static byte[] buildTextPdf(String title, List<String> lines) {
        List<List<String>> pages = new ArrayList<>();
        List<String> current = new ArrayList<>();
        current.add(title);
        current.add("--------------------------------------------------------------------------------");
        int maxLinesPerPage = 44;

        for (String line : lines) {
            for (String wrapped : wrapLine(sanitizeAscii(line), 86)) {
                if (current.size() >= maxLinesPerPage) {
                    pages.add(current);
                    current = new ArrayList<>();
                    current.add(title + " (cont.)");
                    current.add("--------------------------------------------------------------------------------");
                }
                current.add(wrapped);
            }
        }
        if (!current.isEmpty()) {
            pages.add(current);
        }

        // PDF object numbering:
        // 1 = Catalog, 2 = Pages, 3 = Helvetica Font, then pairs (PageObj, ContentStreamObj)
        int fontObjId = 3;
        List<String> objects = new ArrayList<>();
        StringBuilder kidsRef = new StringBuilder();
        int nextObjId = 4;

        List<String> pageAndContentObjects = new ArrayList<>();
        for (List<String> pageLines : pages) {
            int pageObjId = nextObjId++;
            int streamObjId = nextObjId++;
            kidsRef.append(pageObjId).append(" 0 R ");

            StringBuilder stream = new StringBuilder();
            stream.append("BT\n/F1 10 Tf\n48 760 Td\n14 TL\n");
            for (int i = 0; i < pageLines.size(); i++) {
                String safe = escapePdfLiteral(pageLines.get(i));
                if (i == 0) {
                    stream.append("/F1 13 Tf\n(").append(safe).append(") Tj\nT*\n/F1 10 Tf\n");
                } else {
                    stream.append("(").append(safe).append(") Tj\nT*\n");
                }
            }
            stream.append("ET\n");
            byte[] streamBytes = stream.toString().getBytes(StandardCharsets.US_ASCII);

            pageAndContentObjects.add(
                    pageObjId + " 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
                            + "/Resources << /Font << /F1 " + fontObjId + " 0 R >> >> /Contents " + streamObjId + " 0 R >>\nendobj\n"
            );
            pageAndContentObjects.add(
                    streamObjId + " 0 obj\n<< /Length " + streamBytes.length + " >>\nstream\n"
                            + stream + "endstream\nendobj\n"
            );
        }

        objects.add("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
        objects.add("2 0 obj\n<< /Type /Pages /Kids [ " + kidsRef.toString().trim() + " ] /Count " + pages.size() + " >>\nendobj\n");
        objects.add("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
        objects.addAll(pageAndContentObjects);

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        writeAscii(out, "%PDF-1.4\n");

        List<Integer> offsets = new ArrayList<>();
        offsets.add(0);
        for (String obj : objects) {
            offsets.add(out.size());
            writeAscii(out, obj);
        }

        int xrefOffset = out.size();
        writeAscii(out, "xref\n0 " + (objects.size() + 1) + "\n");
        writeAscii(out, "0000000000 65535 f \n");
        for (int i = 1; i < offsets.size(); i++) {
            writeAscii(out, String.format("%010d 00000 n \n", offsets.get(i)));
        }
        writeAscii(out, "trailer\n<< /Size " + (objects.size() + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF\n");
        return out.toByteArray();
    }

    private static void writeAscii(ByteArrayOutputStream out, String text) {
        byte[] bytes = text.getBytes(StandardCharsets.US_ASCII);
        out.write(bytes, 0, bytes.length);
    }

    private static String sanitizeAscii(String s) {
        if (s == null) return "";
        StringBuilder sb = new StringBuilder();
        for (char c : s.toCharArray()) {
            sb.append((c >= 32 && c <= 126) ? c : ' ');
        }
        return sb.toString();
    }

    private static String escapePdfLiteral(String s) {
        return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)");
    }

    private static List<String> wrapLine(String text, int maxLen) {
        List<String> out = new ArrayList<>();
        if (text.isEmpty()) {
            out.add("");
            return out;
        }
        int start = 0;
        while (start < text.length()) {
            int end = Math.min(start + maxLen, text.length());
            out.add(text.substring(start, end));
            start = end;
        }
        return out;
    }
}
