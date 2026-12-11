import { createContext, useMemo, useState } from 'react';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const value = useMemo(() => ({ user, setUser, isLoading, setIsLoading, error, setError }), [error, isLoading, user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
