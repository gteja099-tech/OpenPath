import apiClient from './axiosClient';

export async function searchApprovedResources(params = {}) {
  const response = await apiClient.get('/resources', { params });
  return response.data;
}

export async function getRecommendations() {
  const response = await apiClient.get('/resources/recommendations');
  return response.data;
}

export async function getResourceDetail(id) {
  const response = await apiClient.get(`/resources/${id}`);
  return response.data;
}

export async function submitResource(payload) {
  const response = await apiClient.post('/resources', payload);
  return response.data;
}

export async function updateAndResubmitResource(id, payload) {
  const response = await apiClient.put(`/resources/${id}`, payload);
  return response.data;
}

export async function getMySubmissions() {
  const response = await apiClient.get('/resources/mine');
  return response.data;
}

export async function addBookmark(resourceId) {
  const response = await apiClient.post(`/resources/${resourceId}/bookmarks`);
  return response.data;
}

export async function removeBookmark(resourceId) {
  const response = await apiClient.delete(`/resources/${resourceId}/bookmarks`);
  return response.data;
}

export async function getMyBookmarks() {
  const response = await apiClient.get('/bookmarks');
  return response.data;
}

export async function getResourceRatings(resourceId) {
  const response = await apiClient.get(`/resources/${resourceId}/ratings`);
  return response.data;
}

export async function rateResource(resourceId, payload) {
  const response = await apiClient.post(`/resources/${resourceId}/ratings`, payload);
  return response.data;
}

export async function getContributorRatings() {
  const response = await apiClient.get('/contributor/ratings');
  return response.data;
}

export async function getPreferences() {
  const response = await apiClient.get('/preferences');
  return response.data;
}

export async function updatePreferences(payload) {
  const response = await apiClient.put('/preferences', payload);
  return response.data;
}

export async function getNotifications() {
  const response = await apiClient.get('/notifications');
  return response.data;
}

export async function getUnreadNotificationCount() {
  const response = await apiClient.get('/notifications/unread-count');
  return response.data;
}

export async function markNotificationRead(id) {
  const response = await apiClient.patch(`/notifications/${id}/read`);
  return response.data;
}

export async function markAllNotificationsRead() {
  const response = await apiClient.patch('/notifications/read-all');
  return response.data;
}

export async function resetAccessibilityPreferences() {
  const response = await apiClient.post('/preferences/reset');
  return response.data;
}

export async function checkDuplicateUrl(url, excludeId) {
  const params = excludeId ? { url, excludeId } : { url };
  const response = await apiClient.get('/resources/check-duplicate', { params });
  return response.data;
}

export async function checkExternalUrl(url, probeNetwork = false) {
  const response = await apiClient.post('/resources/check-url', { url, probeNetwork });
  return response.data;
}

export async function verifySavedResourceLink(resourceId, probeNetwork = true) {
  const response = await apiClient.post(`/resources/${resourceId}/check-url`, null, {
    params: { probeNetwork },
  });
  return response.data;
}

export async function saveTranscriptText(resourceId, payload) {
  const response = await apiClient.post(`/resources/${resourceId}/transcripts`, payload);
  return response.data;
}

export async function uploadTranscriptFile(resourceId, language, file) {
  const formData = new FormData();
  formData.append('language', language);
  formData.append('file', file);
  const response = await apiClient.post(`/resources/${resourceId}/transcripts/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function deleteTranscript(resourceId, transcriptId) {
  const response = await apiClient.delete(`/resources/${resourceId}/transcripts/${transcriptId}`);
  return response.data;
}

export async function downloadTranscriptBlob(resourceId, transcriptId) {
  const response = await apiClient.get(`/resources/${resourceId}/transcripts/${transcriptId}/download`, {
    responseType: 'blob',
  });
  return response.data;
}

export async function saveCaptionText(resourceId, payload) {
  const response = await apiClient.post(`/resources/${resourceId}/captions`, payload);
  return response.data;
}

export async function uploadCaptionFile(resourceId, language, file) {
  const formData = new FormData();
  formData.append('language', language);
  formData.append('file', file);
  const response = await apiClient.post(`/resources/${resourceId}/captions/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function deleteCaption(resourceId, captionId) {
  const response = await apiClient.delete(`/resources/${resourceId}/captions/${captionId}`);
  return response.data;
}

export async function downloadCaptionText(resourceId, captionId, vtt = true) {
  const response = await apiClient.get(`/resources/${resourceId}/captions/${captionId}/download`, {
    params: { vtt },
    responseType: 'text',
  });
  return response.data;
}

export async function uploadPdfResource(formData, onUploadProgress) {
  const response = await apiClient.post('/resources/upload-pdf', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000,
    onUploadProgress,
  });
  return response.data;
}

export async function downloadUploadedPdfBlob(resourceId, asDownload = true) {
  const response = await apiClient.get(`/resources/${resourceId}/file`, {
    params: { download: asDownload },
    responseType: 'blob',
    timeout: 30000,
  });
  return response.data;
}

export async function getCachedPdfPages(resourceId) {
  const response = await apiClient.get(`/resources/${resourceId}/pdf-pages`);
  return response.data;
}

export async function cachePdfPageText(resourceId, pageNumber, extractedText) {
  const response = await apiClient.post(`/resources/${resourceId}/pdf-pages`, {
    pageNumber,
    extractedText,
  });
  return response.data;
}

export async function getVideoWorkspace(resourceId) {
  const response = await apiClient.get(`/resources/${resourceId}/video-workspace`);
  return response.data;
}

export async function saveVideoProgress(resourceId, payload) {
  const response = await apiClient.put(`/resources/${resourceId}/video-progress`, payload);
  return response.data;
}
