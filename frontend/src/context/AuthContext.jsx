import { createContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/authApi';
import { clearAuthToken, getAuthToken, setAuthToken } from '../utils/authToken';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCurrent = true;
    const token = getAuthToken();

    if (!token) {
      setIsLoading(false);
      return () => { isCurrent = false; };
    }

    authApi.me()
      .then(({ data }) => { if (isCurrent) setUser(data.user); })
      .catch(() => { clearAuthToken(); if (isCurrent) setUser(null); })
      .finally(() => { if (isCurrent) setIsLoading(false); });

    return () => { isCurrent = false; };
  }, []);

  const authenticate = async (request) => {
    setError(null);
    setIsLoading(true);
    try {
      return await request();
    } catch (requestError) {
      setError(requestError.message);
      throw requestError;
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (credentials) => {
    const { data } = await authenticate(() => authApi.login(credentials));
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = (details) => authenticate(() => authApi.register(details));
  const logout = () => { clearAuthToken(); setUser(null); setError(null); };
  const clearError = () => setError(null);

  const value = useMemo(() => ({ user, isLoading, error, login, register, logout, clearError }), [error, isLoading, user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
