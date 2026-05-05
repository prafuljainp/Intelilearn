import React, { createContext, useState, useEffect, useContext } from "react";
import { toast } from "react-hot-toast";
import * as API from "../api/APICalls";

interface User {
  children?: boolean;
  enrolledCourses?: any;
  _id?: any;
  id: string;
  email: string;
  name: string;
  role: "student" | "teacher" | "parent";
  avatar?: string;
  studentCode?: string;
  preferences?: {
    darkMode: boolean;
    notifications: boolean;
  };
}

interface AuthState {
  token: string;
  user: User;
}

interface AuthContextType {
  auth: AuthState | null;
  user: User | null;
  login: (
    email: string,
    password: string,
    role: "student" | "teacher" | "parent"
  ) => Promise<boolean>;
  register: (
    userData: Partial<User> & { password: string }
  ) => Promise<boolean>;
  logout: () => void;
  setAuth: (auth: AuthState | null) => void;
}

const defaultValue: AuthContextType = {
  auth: null,
  user: null,
  setAuth: () => {},
  login: async () => false,
  register: async () => false,
  logout: () => {},
};

export const AuthContext = createContext<AuthContextType>(defaultValue);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [auth, setAuthState] = useState<AuthState | null>(() => {
    try {
      const token = localStorage.getItem("token");
      const user = localStorage.getItem("user");
      return token && user ? { token, user: JSON.parse(user) } : null;
    } catch {
      return null;
    }
  });

  const setAuth = (a: AuthState | null) => {
    setAuthState(a);
    if (a && a.token) {
      localStorage.setItem("token", a.token);
      localStorage.setItem("user", JSON.stringify(a.user));
    } else {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
  };

  const login = async (
    email: string,
    password: string,
    role: "student" | "teacher" | "parent"
  ): Promise<boolean> => {
    try {
      const response = await API.login({ email, password, role });
      if (response.token && response.user) {
        setAuth({ token: response.token, user: response.user });
        toast.success("Login successful!");
        return true;
      }
      return false;
    } catch (error: any) {
      console.error("Login error:", error);
      toast.error(error.response?.data?.message || "Login failed");
      return false;
    }
  };

  const register = async (
    userData: Partial<User> & { password: string }
  ): Promise<boolean> => {
    try {
      const response = await API.register(userData as any);
      if (response.token && response.user) {
        setAuth({ token: response.token, user: response.user });
        toast.success("Registration successful!");
        return true;
      }
      return false;
    } catch (error: any) {
      console.error("Registration error:", error);
      toast.error(error.response?.data?.error || "Registration failed");
      return false;
    }
  };

  const logout = () => {
    setAuth(null);
    toast.success("Logged out successfully");
  };

  // keep in sync with external localStorage changes (optional)
  useEffect(() => {
    const onStorage = () => {
      try {
        const token = localStorage.getItem("token");
        const user = localStorage.getItem("user");
        setAuthState(token && user ? { token, user: JSON.parse(user) } : null);
      } catch {
        setAuthState(null);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <AuthContext.Provider value={{ 
      auth, 
      user: auth?.user || null, 
      setAuth, 
      login, 
      register, 
      logout 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

// convenient hook used across the app (matches existing useAuth imports)
export const useAuth = () => {
  return useContext(AuthContext);
};
