import axios from "axios";

const axiosInstance = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000",

  withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },

  timeout: 15000,
});

// Centralized response handling
axiosInstance.interceptors.response.use(
  (response) => response,

  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url ?? "";

      if (!url.startsWith("/auth/")) {
        error.message = "UNAUTHORIZED";
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;