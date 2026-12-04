import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

// 1. Storage Access Token in memory & sessionStorage for session-scoped reload
const TOKEN_STORAGE_KEY = "eclinic_access_token";

let memoryAccessToken: string | null =
  typeof window !== "undefined"
    ? window.sessionStorage.getItem(TOKEN_STORAGE_KEY) ||
      window.localStorage.getItem(TOKEN_STORAGE_KEY)
    : null;

export const setAccessToken = (token: string | null) => {
  memoryAccessToken = token;
  if (typeof window !== "undefined") {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }
};

export const getAccessToken = () => {
  return memoryAccessToken;
};

const getRequestLanguage = () => {
  if (typeof window === "undefined") return "en";
  return window.localStorage.getItem("eclinic_language") === "vi" ? "vi" : "en";
};

// 2. Init Axios Client config
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? "" : "http://localhost:8080");

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// 3. Request Interceptor
axiosClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    config.headers["Accept-Language"] = getRequestLanguage();
    if (config.data instanceof FormData && config.headers) {
      delete config.headers["Content-Type"];
    }
    const isPublicAuthRequest = config.url?.startsWith("/api/auth/");
    if (memoryAccessToken && config.headers && !isPublicAuthRequest) {
      config.headers["Authorization"] = `Bearer ${memoryAccessToken}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Refresh the session with the refresh-token cookie. The server rotates the cookie
// on every refresh and rejects a token that is used twice, so only one refresh may
// be in flight: callers in this tab share the running one (React StrictMode runs the
// session restore twice), and tabs take turns through the Web Locks API so each one
// sends the cookie the previous refresh just set.
let refreshPromise: Promise<unknown> | null = null;

const requestRefresh = () =>
  axios
    .post(
      `${API_BASE_URL}/api/auth/refresh-token`,
      {},
      {
        withCredentials: true,
        headers: { "Accept-Language": getRequestLanguage() },
      },
    )
    .then((res) => res.data);

export const refreshSession = <T>(): Promise<T> => {
  if (!refreshPromise) {
    const run =
      typeof navigator !== "undefined" && navigator.locks
        ? navigator.locks.request("eclinic_refresh_token", requestRefresh)
        : requestRefresh();
    refreshPromise = run.finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise as Promise<T>;
};

// 4. Response Interceptor
axiosClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const data = await refreshSession<{ duLieu?: { accessToken?: string } }>();
        const newToken = data.duLieu?.accessToken;
        if (newToken) {
          setAccessToken(newToken);
          if (originalRequest.headers) {
            originalRequest.headers["Authorization"] = `Bearer ${newToken}`;
          }
          return axiosClient(originalRequest);
        }
      } catch (refreshError) {
        setAccessToken(null);
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default axiosClient;
