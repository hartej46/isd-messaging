import React, { createContext, useContext, useEffect, useState } from 'react';
import { storageService } from '@/services/storage';
import { formatNameFromEmail } from '@/utils/formatters';

const AuthContext =
  globalThis.__ISD_AUTH_CONTEXT__ ||
  (globalThis.__ISD_AUTH_CONTEXT__ = createContext(undefined));

function buildSessionPayload(account) {
  const { name: fallbackName, initials } = formatNameFromEmail(account.email);
  const displayName = account.name || fallbackName;
  const nameParts = displayName.trim().split(/\s+/).filter(Boolean);
  const computedInitials =
    nameParts.length >= 2
      ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
      : displayName.slice(0, 2).toUpperCase() || initials;

  return {
    email: account.email,
    name: displayName,
    loggedInAt: new Date().toISOString(),
    avatarInitials: computedInitials,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function initAuth() {
      try {
        await storageService.cleanupLegacyGlobalStorage();
        const session = await storageService.getSession();
        if (session) {
          await storageService.seedInitialData(false);
          setUser(session);
        }
      } catch (err) {
        console.error('Error during auth initialization:', err);
      } finally {
        setIsLoading(false);
      }
    }

    initAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const authResult = await storageService.authenticateLocalAccount({
        email,
        password,
      });
      if (!authResult.success) {
        return authResult;
      }

      const session = buildSessionPayload(authResult.account);
      await storageService.setSession(session);
      await storageService.seedInitialData(false);
      setUser(session);
      return { success: true };
    } catch (err) {
      console.error('Failed to persist session:', err);
      return { success: false, error: 'Could not save session. Please try again.' };
    }
  };

  const register = async (name, email, password) => {
    try {
      const regResult = await storageService.registerLocalAccount({
        name,
        email,
        password,
      });
      if (!regResult.success) {
        return regResult;
      }

      const session = buildSessionPayload(regResult.account);
      await storageService.setSession(session);
      await storageService.seedInitialData(false);
      setUser(session);
      return { success: true };
    } catch (err) {
      console.error('Failed to create account:', err);
      return { success: false, error: 'Could not create account. Please try again.' };
    }
  };

  const logout = async () => {
    try {
      await storageService.clearSession();
      setUser(null);
    } catch (err) {
      console.error('Failed to log out:', err);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
