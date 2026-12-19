import apiClient from './axiosClient';

/**
 * Calls POST /api/auth/register
 */
export async function registerUser(requestBody) {
  const response = await apiClient.post('/auth/register', requestBody);
  return response.data;
}

/**
 * Calls POST /api/auth/register/activate-role for existing users unlocking another role directly
 */
export async function activateRoleFromRegistration(requestBody) {
  const response = await apiClient.post('/auth/register/activate-role', requestBody);
  return response.data;
}

/**
 * Calls POST /api/auth/login
 */
export async function loginUser(requestBody) {
  const response = await apiClient.post('/auth/login', requestBody);
  return response.data;
}

/**
 * Calls GET /api/auth/me (JWT is attached automatically by axiosClient)
 */
export async function getCurrentUser() {
  const response = await apiClient.get('/auth/me');
  return response.data;
}

/**
 * Calls POST /api/auth/roles/activate to unlock an additional role on the signed-in account.
 */
export async function activateUserRole(requestBody) {
  const response = await apiClient.post('/auth/roles/activate', requestBody);
  return response.data;
}

/**
 * Calls POST /api/auth/roles/switch to switch the active role and receive a new signed JWT.
 */
export async function switchUserRole(requestBody) {
  const response = await apiClient.post('/auth/roles/switch', requestBody);
  return response.data;
}
