// The one Axios client the whole app uses.
import axios from 'axios';

export const USER_KEY = 'stravlite.demoUser';

const api = axios.create({
  // Empty in development: Vite forwards /api to the Express server.
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api`,
  timeout: 60000, // free hosting can take a while to wake up
});

api.interceptors.request.use((config) => {
  const userId = localStorage.getItem(USER_KEY);
  // A request may name the user itself; otherwise use the selected one.
  if (userId && !config.headers['X-Demo-User-Id']) config.headers['X-Demo-User-Id'] = userId;
  return config;
});

// Components receive just the data part of a successful reply.
api.interceptors.response.use((response) => {
  if (response.data?.success !== true) {
    throw new Error('The server sent an unexpected reply.');
  }
  return response.data.data;
});

export function getErrorMessage(error) {
  const message = error.response?.data?.error?.message;
  if (message) return message;
  if (error.response) return `The server had a problem (status ${error.response.status}).`;
  if (error.request) return 'Cannot reach the server. Check that it is running.';
  return error.message;
}

export default api;

export const asUser = (userId) => ({ 'X-Demo-User-Id': userId });
