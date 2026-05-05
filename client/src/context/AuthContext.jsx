import { createContext, useContext, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { authApi } from "../api/services";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("automart_token");
    const cachedUser = localStorage.getItem("automart_user");
    if (cachedUser) {
      try {
        setUser(JSON.parse(cachedUser));
      } catch {
        localStorage.removeItem("automart_user");
      }
    }
    if (!token) {
      setLoading(false);
      return;
    }

    authApi
      .me()
      .then(({ data }) => {
        localStorage.setItem("automart_user", JSON.stringify(data.user));
        setUser(data.user);
      })
      .catch(() => {
        localStorage.removeItem("automart_token");
        localStorage.removeItem("automart_user");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (payload) => {
    const { data } = await authApi.login(payload);
    localStorage.setItem("automart_token", data.token);
    localStorage.setItem("automart_user", JSON.stringify(data.user));
    setUser(data.user);
    toast.success("Login successful");
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await authApi.register(payload);
    localStorage.setItem("automart_token", data.token);
    localStorage.setItem("automart_user", JSON.stringify(data.user));
    setUser(data.user);
    toast.success("Account created");
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem("automart_token");
    localStorage.removeItem("automart_user");
    setUser(null);
    toast.success("Logged out");
  };

  const refreshUser = async () => {
    const { data } = await authApi.me();
    setUser(data.user);
    return data.user;
  };

  const updateProfile = async (payload) => {
    const { data } = await authApi.updateProfile(payload);
    localStorage.setItem("automart_user", JSON.stringify(data.user));
    setUser(data.user);
    toast.success("Profile updated");
  };

  const forgotPassword = async (payload) => {
    const { data } = await authApi.forgotPassword(payload);
    toast.success(data.message || "Reset code generated");
    return data;
  };

  const resetPassword = async (payload) => {
    const { data } = await authApi.resetPassword(payload);
    toast.success(data.message || "Password reset successful");
    return data;
  };

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refreshUser, updateProfile, forgotPassword, resetPassword }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
