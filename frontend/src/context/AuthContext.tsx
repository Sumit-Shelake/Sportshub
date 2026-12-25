import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User, AthleteSport } from '../types/index';
import { apiClient } from '../api/client';

export interface AuthContextType {
  user: User | null;
  sports: AthleteSport[];
  activeSport: AthleteSport | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, user: User, sports?: AthleteSport[]) => void;
  logout: () => void;
  switchSport: (sportId: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const savedUser = localStorage.getItem('sportshub_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [sports, setSports] = useState<AthleteSport[]>([]);
  const [activeSport, setActiveSport] = useState<AthleteSport | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshProfile = async (): Promise<void> => {
    const token = localStorage.getItem('sportshub_token');
    if (!token) {
      setUser(null);
      setSports([]);
      setActiveSport(null);
      setIsLoading(false);
      return;
    }

    try {
      const res = await apiClient.get('/auth/me');
      const payload = res.data.data || res.data;
      const userData = payload.user || payload;
      const sportsData: AthleteSport[] = payload.sports || userData?.sports || [];

      if (userData && userData.id) {
        setUser(userData);
        localStorage.setItem('sportshub_user', JSON.stringify(userData));
        setSports(sportsData);
        const active = sportsData.find((s: AthleteSport) => s.isActive) || sportsData[0] || null;
        setActiveSport(active);
      }
    } catch (err: any) {
      console.error('Auth verification failed:', err);
      if (err.response?.status === 401) {
        localStorage.removeItem('sportshub_token');
        localStorage.removeItem('sportshub_user');
        setUser(null);
        setSports([]);
        setActiveSport(null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshProfile();
  }, []);

  const login = (token: string, userData: User, initialSports: AthleteSport[] = []): void => {
    console.log('Login triggered with user:', userData.email);
    localStorage.setItem('sportshub_token', token);
    localStorage.setItem('sportshub_user', JSON.stringify(userData));
    setUser(userData);
    setSports(initialSports);

    if (initialSports.length > 0) {
      const active = initialSports.find((s) => s.isActive) || initialSports[0];
      setActiveSport(active);
    }

    setIsLoading(false);
    // Background sync
    refreshProfile();
  };

  const logout = (): void => {
    localStorage.removeItem('sportshub_token');
    localStorage.removeItem('sportshub_user');
    setUser(null);
    setSports([]);
    setActiveSport(null);
  };

  const switchSport = async (sportId: string): Promise<void> => {
    try {
      await apiClient.patch(`/sports/${sportId}/activate`);
      await refreshProfile();
    } catch (err) {
      console.error('Error switching sport:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        sports,
        activeSport,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        switchSport,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};