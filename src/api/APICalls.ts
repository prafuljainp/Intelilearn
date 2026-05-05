import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 60000
});

/**
 * Attach JWT token automatically
 * Supports token stored as:
 * - localStorage.token
 * - localStorage.user.token
 */
apiClient.interceptors.request.use((config) => {
  let token = localStorage.getItem("token");

  if (!token) {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      token = user.token;
    } catch {
      token = null;
    }
  }

  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

/**
 * Global response error handling
 */
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === "ERR_NETWORK") {
      console.error("Network error. Is backend running?");
    }
    return Promise.reject(error);
  }
);

// ---------------- AUTH ----------------

export const login = async (data: {
  email: string;
  password: string;
  role: "student" | "teacher" | "parent";
}) => {
  const res = await apiClient.post("/api/auth/login", data);
  return res.data;
};

// ---------------- USERS ----------------

export const getStudents = async () => {
  const res = await apiClient.get("/api/users/students");
  return res.data;
};

export const getTeacherAnalytics = async () => {
  const res = await apiClient.get("/api/users/teacher-analytics");
  return res.data;
};

// ---------------- MARKS ----------------

export const updateStudentMarks = async (data: {
  studentId: string;
  test1: number;
  test2: number;
}) => {
  const res = await apiClient.post("/api/marks/update", data);
  return res.data;
};

export const getStudentMarks = async (studentId: string) => {
  const res = await apiClient.get(`/api/marks/view/${studentId}`);
  return res.data;
};

export default apiClient;
