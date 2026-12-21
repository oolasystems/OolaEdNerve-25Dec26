
import api from "@/config/api";

import type {
  AuthUser,
  LoginRequest,
  LoginResponse,
  MfaChallengeRequest,
  MfaChallengeResponse,
  CurrentUserResponse,
} from "@/types/auth";

/* ======================================================
   RESPONSE HELPERS
====================================================== */

/**
 * Optional bearer-token configuration.
 */
function getAuthConfig(token?: string) {
  return token
    ? {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
    : undefined;
}

/* ======================================================
   AUTHENTICATION SERVICE
====================================================== */

class AuthService {

  /* ====================================================
     LOGIN

     POST /api/auth/login
  ==================================================== */

  async login(
    email: string,
    password: string,
  ): Promise<LoginResponse> {
    const payload: LoginRequest = {
      email: email.trim(),
      password,
      device_name: "OolaEdNerve Mobile",
    };

    const { data } = await api.post<LoginResponse>(
      "/auth/login",
      payload,
    );

    return data;
  }

  /* ====================================================
     MFA CHALLENGE

     POST /api/auth/mfa/challenge
  ==================================================== */

  async completeMfa(
    mfaToken: string,
    code: string,
  ): Promise<MfaChallengeResponse> {
    const payload: MfaChallengeRequest = {
      mfa_token: mfaToken,
      code: code.trim(),
    };

    const { data } = await api.post<MfaChallengeResponse>(
      "/auth/mfa/challenge",
      payload,
    );

    return data;
  }

  /* ====================================================
     CURRENT AUTHENTICATED USER

     GET /api/auth/me
  ==================================================== */

  async me(token?: string): Promise<AuthUser> {
    const config = getAuthConfig(token);

    const { data } = await api.get<CurrentUserResponse>(
      "/auth/me",
      config,
    );

    return data.user;
  }

  /**
   * Alias for retrieving the current authenticated user.
   */
  async getCurrentUser(): Promise<AuthUser> {
    return this.me();
  }

  /* ====================================================
     LOGOUT

     POST /api/auth/logout
  ==================================================== */

  async logout(token?: string): Promise<void> {
    await api.post(
      "/auth/logout",
      {},
      getAuthConfig(token),
    );
  }
}

/* ======================================================
   EXPORT
====================================================== */

export const authService = new AuthService();
