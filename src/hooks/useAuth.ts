import { useState, useEffect } from "react";

interface AuthState {
  isAuthenticated: boolean;
  accessToken: string | null;
}

export const useAuth = () => {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    accessToken: null,
  });

  useEffect(() => {
    // Check for existing token in localStorage
    const token = localStorage.getItem("accessToken");
    if (token) {
      setAuthState({
        isAuthenticated: true,
        accessToken: token,
      });
    }
  }, []);

  const getAccessToken = async (): Promise<string | null> => {
    // If we already have a token, return it
    if (authState.accessToken) {
      return authState.accessToken;
    }

    // Check localStorage for token
    const token = localStorage.getItem("accessToken");
    if (token) {
      setAuthState({
        isAuthenticated: true,
        accessToken: token,
      });
      return token;
    }

    return null;
  };

  const setAccessToken = (token: string) => {
    localStorage.setItem("accessToken", token);
    setAuthState({
      isAuthenticated: true,
      accessToken: token,
    });
  };

  const clearAccessToken = () => {
    localStorage.removeItem("accessToken");
    setAuthState({
      isAuthenticated: false,
      accessToken: null,
    });
  };

  return {
    isAuthenticated: authState.isAuthenticated,
    accessToken: authState.accessToken,
    getAccessToken,
    setAccessToken,
    clearAccessToken,
  };
};
