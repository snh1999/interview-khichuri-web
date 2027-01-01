import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import type { ReactNode } from "react";
import { Suspense, useMemo } from "react";
import { describe, expect, it } from "vitest";
import {
  useCreatePrompt,
  useDeletePrompt,
  useGetPromptById,
  useLikedPrompts,
  usePromptDefaults,
  usePrompts,
  useSetPromptDefault,
  useToggleLike,
  useUpdatePrompt,
  useValidatePrompt,
} from "@/api/prompts/index.ts";
import { server } from "@/test/msw/server.ts";

const API = "*/api/v1";

const envelope = (data: unknown) =>
  HttpResponse.json({ data, message: "OK", statusCode: 200 });

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = useMemo(
    () =>
      new QueryClient({
        defaultOptions: {
          mutations: { retry: false },
          queries: { retry: false },
        },
      }),
    []
  );
  return (
    <QueryClientProvider client={client}>
      <Suspense fallback={null}>{children}</Suspense>
    </QueryClientProvider>
  );
};

describe("prompt queries", () => {
  it("serialises scope, type and search", async () => {
    let search = "";
    server.use(
      http.get(`${API}/prompts`, ({ request: { url } }) => {
        const { search: qs } = new URL(url);
        search = qs;
        return envelope([]);
      })
    );
    const { result } = renderHook(() => usePrompts("my", "resume", "go"), {
      wrapper,
    });
    await waitFor(() => expect(result.current.data).toEqual([]));
    expect(search).toBe("?scope=my&type=resume&search=go");
  });

  it("omits undefined params from the query string", async () => {
    let search = "unset";
    server.use(
      http.get(`${API}/prompts`, ({ request: { url } }) => {
        const { search: qs } = new URL(url);
        search = qs;
        return envelope([]);
      })
    );
    const { result } = renderHook(() => usePrompts("public"), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([]));
    expect(search).toBe("?scope=public");
  });

  it("fetches liked prompts", async () => {
    const seen: string[] = [];
    server.use(
      http.get(`${API}/prompts/likes`, ({ request }) => {
        seen.push(new URL(request.url).search);
        return envelope([]);
      })
    );
    const { result } = renderHook(() => useLikedPrompts("general"), {
      wrapper,
    });
    await waitFor(() => expect(result.current.data).toEqual([]));
    expect(seen).toEqual(["?type=general"]);
  });

  it("fetches default prompts", async () => {
    const seen: string[] = [];
    server.use(
      http.get(`${API}/prompts/defaults`, ({ request }) => {
        seen.push(new URL(request.url).pathname);
        return envelope([]);
      })
    );
    const { result } = renderHook(() => usePromptDefaults(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([]));
    expect(seen).toEqual(["/api/v1/prompts/defaults"]);
  });

  it("fetches a prompt by id", async () => {
    const seen: string[] = [];
    server.use(
      http.get(`${API}/prompts/123`, ({ request }) => {
        seen.push(new URL(request.url).pathname);
        return envelope({ id: 123, title: "P" });
      })
    );
    const { result } = renderHook(() => useGetPromptById(123), { wrapper });
    await waitFor(() => expect(result.current.data?.id).toBe(123));
    expect(seen).toEqual(["/api/v1/prompts/123"]);
  });
});

describe("prompt mutations", () => {
  const route = (
    endpoint: string,
    method: "post" | "put" | "patch" | "delete",
    seen: string[]
  ) => {
    server.use(
      http[method](`${API}${endpoint}`, ({ request }) => {
        seen.push(new URL(request.url).pathname);
        return envelope(null);
      })
    );
  };

  it("creates a prompt", async () => {
    const seen: string[] = [];
    route("/prompts", "post", seen);
    const { result } = renderHook(() => useCreatePrompt(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({} as never);
    });
    expect(seen).toEqual(["/api/v1/prompts"]);
  });

  it("updates a prompt", async () => {
    const seen: string[] = [];
    route("/prompts/7", "patch", seen);
    const { result } = renderHook(() => useUpdatePrompt(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ id: 7, title: "P" });
    });
    expect(seen).toEqual(["/api/v1/prompts/7"]);
  });

  it("deletes a prompt", async () => {
    const seen: string[] = [];
    route("/prompts/7", "delete", seen);
    const { result } = renderHook(() => useDeletePrompt(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(7);
    });
    expect(seen).toEqual(["/api/v1/prompts/7"]);
  });

  it("toggles a like", async () => {
    const seen: string[] = [];
    route("/prompts/7/like", "post", seen);
    const { result } = renderHook(() => useToggleLike(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(7);
    });
    expect(seen).toEqual(["/api/v1/prompts/7/like"]);
  });

  it("sets a prompt default", async () => {
    const seen: string[] = [];
    route("/prompts/defaults", "put", seen);
    const { result } = renderHook(() => useSetPromptDefault(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ promptId: 1, type: "general" });
    });
    expect(seen).toEqual(["/api/v1/prompts/defaults"]);
  });

  it("validates a prompt", async () => {
    const seen: string[] = [];
    route("/prompts/validate", "post", seen);
    const { result } = renderHook(() => useValidatePrompt(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ prompt: "P", type: "general" });
    });
    expect(seen).toEqual(["/api/v1/prompts/validate"]);
  });
});
