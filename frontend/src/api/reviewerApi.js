import apiClient from './axiosClient';

export async function getPendingReviewQueue() {
  const response = await apiClient.get('/reviews/pending');
  return response.data;
}

export async function getReviewQueue(status) {
  const params = status ? { status } : {};
  const response = await apiClient.get('/reviews/queue', { params });
  return response.data;
}

export async function submitAccessibilityReview(resourceId, payload) {
  const response = await apiClient.patch(`/resources/${resourceId}/review`, payload);
  return response.data;
}

export async function getReviewHistory(resourceId) {
  const response = await apiClient.get(`/resources/${resourceId}/reviews`);
  return response.data;
}

export async function getAccessibilityReport(params = {}) {
  const response = await apiClient.get('/reports/accessibility', { params });
  return response.data;
}

export async function downloadAccessibilityCsv(params = {}) {
  const response = await apiClient.get('/reports/accessibility/export', {
    params,
    responseType: 'blob',
  });
  return response.data;
}

export async function downloadAccessibilityPdf(params = {}) {
  const response = await apiClient.get('/reports/accessibility/export-pdf', {
    params,
    responseType: 'blob',
  });
  return response.data;
}

export async function getModerationReports(status) {
  const params = status ? { status } : {};
  const response = await apiClient.get('/moderation/reports', { params });
  return response.data;
}

export async function resolveModerationReport(reportId, payload) {
  const response = await apiClient.patch(`/moderation/reports/${reportId}`, payload);
  return response.data;
}
