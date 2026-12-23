
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

import { applicantService } from "@/services/applicant-service";
import type { ApplicantUser, ApplicantLoginResponse } from "@/types/applicant";

/* ======================================================
   STORAGE (separate keys from institution auth)
   ====================================================== */

const STORAGE_KEY_USER = "oolaednerve_applicant_user";
const STORAGE_KEY_TOKEN = "oolaednerve_applicant_token";

async function getStoredToken(): Promise<string | null> {
  if (Platform.OS === "web") {
    return AsyncStorage.getItem(STORAGE_KEY_TOKEN);
  }
  return SecureStore.getItemAsync(STORAGE_KEY_TOKEN);
}

async function saveStoredToken(token: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.setItem(STORAGE_KEY_TOKEN, token);
    return;
  }
  await SecureStore.setItemAsync(STORAGE_KEY_TOKEN, token);
}

async function removeStoredToken(): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.removeItem(STORAGE_KEY_TOKEN);
    return;
  }
  await SecureStore.deleteItemAsync(STORAGE_KEY_TOKEN);
}

async function clearStoredSession(): Promise<void> {
  await Promise.all([
    AsyncStorage.removeItem(STORAGE_KEY_USER),
    removeStoredToken(),
  ]);
}

/* ======================================================
   CONTEXT TYPES
   ====================================================== */

type ApplicantAuthState = {
  user: ApplicantUser | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
};

type ApplicantAuthContextValue = ApplicantAuthState & {
  login: (
    institution_code: string,
    email: string,
    password: string,
  ) => Promise<ApplicantLoginResponse>;

  applyLogin: (payload: ApplicantLoginResponse) => Promise<void>;

  logout: () => Promise<void>;
};

/* ======================================================
   CONTEXT
   ====================================================== */

const ApplicantAuthContext = createContext<ApplicantAuthContextValue | undefined>(undefined);

type ApplicantAuthProviderProps = {
  children: ReactNode;
};

export const ApplicantAuthProvider = ({ children }: ApplicantAuthProviderProps) => {
  const [user, setUser] = useState<ApplicantUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  /* ----------------------------------------------------
     PERSIST SESSION
  ---------------------------------------------------- */

  const persistSession = useCallback(
    async (nextUser: ApplicantUser, nextToken: string) => {
      await saveStoredToken(nextToken);

      try {
        await AsyncStorage.setItem(
          STORAGE_KEY_USER,
          JSON.stringify(nextUser),
        );
    } catch (_error) {
        await removeStoredToken();
        throw _error;
      }

      setUser(nextUser);
      setToken(nextToken);
    },
    [],
  );

  /* ----------------------------------------------------
     RESTORE AND VALIDATE SESSION
  ---------------------------------------------------- */

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        const storedToken = await getStoredToken();

        if (!storedToken) {
          await AsyncStorage.removeItem(STORAGE_KEY_USER);
          if (!cancelled) setIsLoading(false);
          return;
        }

        const currentUser = await applicantService.me(storedToken);

        if (cancelled) return;

        await AsyncStorage.setItem(
          STORAGE_KEY_USER,
          JSON.stringify(currentUser),
        );

        setUser(currentUser);
        setToken(storedToken);
      } catch {
        if (!cancelled) {
          setUser(null);
          setToken(null);
          try {
            await clearStoredSession();
          } catch {
            // ignore storage errors during cleanup
          }
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, []);

  /* ----------------------------------------------------
     APPLY LOGIN RESPONSE
  ---------------------------------------------------- */

  const applyLogin = useCallback(
    async (payload: ApplicantLoginResponse) => {
      if (!payload.access_token || !payload.applicant) {
        throw new Error("Invalid login response from the server.");
      }

      await persistSession(payload.applicant, payload.access_token);
    },
    [persistSession],
  );

  /* ----------------------------------------------------
     LOGIN
  ---------------------------------------------------- */

  const login = useCallback(
    async (
      institution_code: string,
      email: string,
      password: string,
    ): Promise<ApplicantLoginResponse> => {
      const response = await applicantService.login({
        institution_code,
        email,
        password,
      });
      return response;
    },
    [],
  );

  /* ----------------------------------------------------
     LOGOUT
  ---------------------------------------------------- */

  const logout = useCallback(async () => {
    const currentToken = token;

    try {
      if (currentToken) {
        await applicantService.logout(currentToken);
      }
    } catch {
      // ignore server logout errors; clear local anyway
    } finally {
      setUser(null);
      setToken(null);
      await clearStoredSession();
    }
  }, [token]);

  /* ----------------------------------------------------
     CONTEXT VALUE
  ---------------------------------------------------- */

  const value = useMemo<ApplicantAuthContextValue>(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(user && token),
      login,
      applyLogin,
      logout,
    }),
    [user, token, isLoading, login, applyLogin, logout],
  );

  return (
    <ApplicantAuthContext.Provider value={value}>
      {children}
    </ApplicantAuthContext.Provider>
  );
};

/* ======================================================
   HOOK
   ====================================================== */

export const useApplicantAuth = (): ApplicantAuthContextValue => {
  const context = useContext(ApplicantAuthContext);

  if (!context) {
    throw new Error("useApplicantAuth must be used within ApplicantAuthProvider.");
  }

  return context;
};
