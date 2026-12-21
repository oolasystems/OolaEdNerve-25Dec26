import type { ReactElement, ReactNode } from "react";
import { render, type RenderOptions } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, type InitialEntry } from "react-router-dom";

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

interface ProviderOptions {
  route?: InitialEntry;
  queryClient?: QueryClient;
  withRouter?: boolean;
}

export function createTestWrapper({
  route = "/",
  queryClient = createTestQueryClient(),
  withRouter = true,
}: ProviderOptions = {}) {
  return function TestProviders({ children }: { children: ReactNode }) {
    const content = (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    return withRouter ? (
      <MemoryRouter initialEntries={[route]}>{content}</MemoryRouter>
    ) : (
      content
    );
  };
}

interface RenderWithProvidersOptions
  extends Omit<RenderOptions, "wrapper">,
    ProviderOptions {}

export function renderWithProviders(
  ui: ReactElement,
  options: RenderWithProvidersOptions = {}
) {
  const { route, queryClient, withRouter, ...renderOptions } = options;
  const Wrapper = createTestWrapper({ route, queryClient, withRouter });
  return Object.assign(render(ui, { wrapper: Wrapper, ...renderOptions }), {
    user: userEvent.setup(),
  });
}

/** Convenience wrapper for components that do not use React Query. */
export function renderWithRouter(
  ui: ReactElement,
  { route = "/" }: { route?: InitialEntry } = {}
) {
  return Object.assign(render(ui, { wrapper: createTestWrapper({ route }) }), {
    user: userEvent.setup(),
  });
}

/** Builds an axios-like `{ data }` response for mocked API clients. */
export function apiResponse<T>(data: T, headers: Record<string, string> = {}) {
  return { data, status: 200, statusText: "OK", headers };
}
