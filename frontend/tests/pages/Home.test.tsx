import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { screen } from "@testing-library/react";
import { AuthProvider } from "react-oidc-context";
import { describe, expect, it, vi } from "vitest";

import { userManager } from "@/auth";
import { Home } from "@/pages/Home/Home";

import { render } from "../test-utils/render";

// The HTTP client is the boundary: every API Function sends its request through it.
vi.mock("@/api/api-client", () => ({
  apiClient: { get: vi.fn().mockResolvedValue({ data: [] }) },
}));

describe("Home", () => {
  it("doesn't show the Restore Demo Todos link", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        {/* The header's avatar reads the stored User, as under main.tsx's AuthProvider. */}
        <AuthProvider userManager={userManager}>
          <Home />
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText("Restore demo todos")).not.toBeVisible();
  });
});
