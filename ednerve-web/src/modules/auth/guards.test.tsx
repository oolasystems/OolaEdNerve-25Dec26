import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from "@/contexts/AuthContext";
import InstitutionGuard from "./InstitutionGuard";
import PlatformAdminGuard from "./PlatformAdminGuard";
import { makeAuthUser, makeInstitutionAdmin, makePlatformUser } from "@/test/factories";

const mockedUseAuth = vi.mocked(useAuth);

function setAuth(overrides: Partial<ReturnType<typeof useAuth>> = {}) {
  mockedUseAuth.mockReturnValue({
    user: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    completeMfa: vi.fn(),
    logout: vi.fn(),
    ...overrides,
    updateUser: overrides.updateUser ?? vi.fn(),
  });
}

describe("InstitutionGuard", () => {
  beforeEach(() => setAuth());

  function renderGuard(initialPath = "/institution/dashboard") {
    return render(
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/login" element={<div>Login screen</div>} />
          <Route path="/platform/dashboard" element={<div>Platform dashboard</div>} />
          <Route path="/institution/*" element={<InstitutionGuard />}>
            <Route path="dashboard" element={<div>Institution dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
  }

  it("shows a session restoration message while loading", () => {
    setAuth({ isLoading: true });
    renderGuard();
    expect(screen.getByText("Restoring your session...")).toBeInTheDocument();
  });

  it("redirects unauthenticated users to login", () => {
    renderGuard();
    expect(screen.getByText("Login screen")).toBeInTheDocument();
  });

  it("redirects platform accounts to the platform workspace", () => {
    const user = makePlatformUser();
    setAuth({ user, isAuthenticated: true });
    renderGuard();
    expect(screen.getByText("Platform dashboard")).toBeInTheDocument();
  });

  it("renders the outlet for institution accounts", () => {
    const user = makeInstitutionAdmin();
    setAuth({ user, isAuthenticated: true });
    renderGuard();
    expect(screen.getByText("Institution dashboard")).toBeInTheDocument();
  });

  it("shows access denied for unsupported account shapes", () => {
    setAuth({ user: makeAuthUser({ institution_id: null }), isAuthenticated: true });
    renderGuard();
    expect(screen.getByText("Access Denied")).toBeInTheDocument();
  });
});

describe("PlatformAdminGuard", () => {
  beforeEach(() => setAuth());

  function renderGuard() {
    return render(
      <MemoryRouter initialEntries={["/platform/dashboard"]}>
        <Routes>
          <Route path="/login" element={<div>Login screen</div>} />
          <Route path="/institution/dashboard" element={<div>Institution dashboard</div>} />
          <Route path="/platform/*" element={<PlatformAdminGuard />}>
            <Route path="dashboard" element={<div>Platform dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
  }

  it("shows loading while restoring the session", () => {
    setAuth({ isLoading: true });
    renderGuard();
    expect(screen.getByText("Restoring your session...")).toBeInTheDocument();
  });

  it("redirects unauthenticated users to login", () => {
    renderGuard();
    expect(screen.getByText("Login screen")).toBeInTheDocument();
  });

  it("redirects institution accounts to the institution workspace", () => {
    setAuth({ user: makeInstitutionAdmin(), isAuthenticated: true });
    renderGuard();
    expect(screen.getByText("Institution dashboard")).toBeInTheDocument();
  });

  it("renders the outlet for platform accounts", () => {
    setAuth({ user: makePlatformUser(), isAuthenticated: true });
    renderGuard();
    expect(screen.getByText("Platform dashboard")).toBeInTheDocument();
  });

  it("denies malformed platform accounts", () => {
    setAuth({
      user: makePlatformUser({ institution_id: 10 }),
      isAuthenticated: true,
    });
    renderGuard();
    expect(screen.getByText("Access Denied")).toBeInTheDocument();
  });
});
