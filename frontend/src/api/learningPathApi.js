import apiClient from './axiosClient';

export async function listPublishedPaths(params = {}) {
  const response = await apiClient.get('/learning-paths', { params });
  return response.data;
}

export async function listMyPaths() {
  const response = await apiClient.get('/learning-paths/mine');
  return response.data;
}

export async function getPathDetail(id) {
  const response = await apiClient.get(`/learning-paths/${id}`);
  return response.data;
}

export async function createLearningPath(payload) {
  const response = await apiClient.post('/learning-paths', payload);
  return response.data;
}

export async function updateLearningPath(pathId, payload) {
  const response = await apiClient.put(`/learning-paths/${pathId}`, payload);
  return response.data;
}

export async function reorderPathItems(pathId, orderedItemIds) {
  const response = await apiClient.put(`/learning-paths/${pathId}/items/reorder`, { orderedItemIds });
  return response.data;
}

export async function addPathItem(pathId, payload) {
  const response = await apiClient.post(`/learning-paths/${pathId}/items`, payload);
  return response.data;
}

export async function updatePathItemPrerequisite(pathId, itemId, prerequisiteItemId) {
  const params = prerequisiteItemId ? { prerequisiteItemId } : {};
  const response = await apiClient.patch(`/learning-paths/${pathId}/items/${itemId}/prerequisite`, null, { params });
  return response.data;
}

export async function deletePathItem(pathId, itemId) {
  const response = await apiClient.delete(`/learning-paths/${pathId}/items/${itemId}`);
  return response.data;
}

export async function enrollInPath(pathId) {
  const response = await apiClient.post(`/learning-paths/${pathId}/enroll`);
  return response.data;
}

export async function getMyEnrollments() {
  const response = await apiClient.get('/enrollments/me');
  return response.data;
}

export async function updateStepProgress(enrollmentId, itemId, completed) {
  const response = await apiClient.patch(`/enrollments/${enrollmentId}/progress/${itemId}`, { completed });
  return response.data;
}

export async function recordStepRevision(enrollmentId, itemId) {
  const response = await apiClient.post(`/enrollments/${enrollmentId}/revise/${itemId}`);
  return response.data;
}
