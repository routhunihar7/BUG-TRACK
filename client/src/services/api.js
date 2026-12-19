import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1",
  withCredentials: true,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

let onUnauthorizedCallback = null;

export const setUnauthorizedHandler = (handler) => {
  onUnauthorizedCallback = handler;
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";

    // Avoid firing session-expired redirect for login/register/me checks
    const isAuthCheck =
      url.includes("/auth/me") ||
      url.includes("/auth/login") ||
      url.includes("/auth/register");

    if (status === 401 && !isAuthCheck && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }

    return Promise.reject(error);
  }
);

export const getErrorMessage = (error) => {
  if (error?.code === "ERR_CANCELED") {
    return "";
  }
  if (error?.response?.data?.errors?.length) {
    return error.response.data.errors
      .map((item) => item.message)
      .join(". ");
  }
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.code === "ECONNABORTED") {
    return "Request timed out. Please try again.";
  }
  if (error?.message === "Network Error") {
    return "Unable to reach the server. Check that the backend is running on localhost:5000.";
  }
  return error?.message || "Something went wrong";
};

export const isCanceledError = (error) =>
  axios.isCancel(error) || error?.code === "ERR_CANCELED";

export default api;
