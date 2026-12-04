import axios from "axios";

import { userManager } from "@/auth";

// The shared axios instance that the API Functions in todos.ts use. The base URL is /api, from VITE_API_BASE_URL.
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
});

// Each request carries the stored User's access token, which the API checks.
apiClient.interceptors.request.use(async (config) => {
  const user = await userManager.getUser();
  if (user) {
    config.headers.Authorization = `Bearer ${user.access_token}`;
  }
  return config;
});
