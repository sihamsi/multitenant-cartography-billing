import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';

const BASE_URL = (import.meta.env.VITE_CARTO_API_BASE_URL as string | undefined) ?? 'http://localhost:8089';

export const apiClient = axios.create({
  baseURL: `${BASE_URL}/api/carto/v1`,
  timeout: 15_000,
});

apiClient.interceptors.request.use((config) => {
  const { token, tenantId } = useAuthStore.getState();
  if (token) config.headers['Authorization'] = `Bearer ${token}`;
  if (tenantId) config.headers['X-Tenant-Id'] = tenantId;
  return config;
});
