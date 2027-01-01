import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw/http";
import type { ReactNode } from "react";
import { Suspense, useMemo } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { useCompanies } from "@/api/lookups";
import { server } from "@/test/msw/server.ts";

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = useMemo(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
    []
  );
  return (
    <QueryClientProvider client={client}>
      <Suspense fallback={null}>{children}</Suspense>
    </QueryClientProvider>
  );
};

describe("useCompanies", () => {
  afterEach(() => {
    server.resetHandlers();
  });

  it("asks for enabled companies only", async () => {
    const seen: string[] = [];
    server.use(
      http.get("*/api/v1/company", ({ request }) => {
        seen.push(new URL(request.url).search);
        return HttpResponse.json({ data: [], message: "OK", statusCode: 200 });
      })
    );

    renderHook(() => useCompanies(), { wrapper });

    await waitFor(() => {
      expect(seen).toEqual(["?sort=name:asc&enabled=true"]);
    });
  });

  it("asks for every company when disabled ones are included", async () => {
    const seen: string[] = [];
    server.use(
      http.get("*/api/v1/company", ({ request }) => {
        seen.push(new URL(request.url).search);
        return HttpResponse.json({ data: [], message: "OK", statusCode: 200 });
      })
    );

    renderHook(() => useCompanies(true), { wrapper });

    await waitFor(() => {
      expect(seen).toEqual(["?sort=name:asc"]);
    });
  });
});
