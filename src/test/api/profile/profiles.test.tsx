import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw/http";
import type { ReactNode } from "react";
import { Suspense, useMemo } from "react";
import { describe, expect, it, it as test } from "vitest";
import {
  useProfile,
  useUpdateActivities,
  useUpdateEducation,
  useUpdateLinks,
  useUpdatePreferences,
  useUpdateProfile,
  useUpdateProjects,
  useUpdatePublications,
  useUpdateReferences,
  useUpdateWorkExperience,
  useUpdateWorkOverview,
} from "@/api/profile/profiles.ts";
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

const MUTATIONS = [
  { dto: {}, hook: useUpdateProfile, path: "/profile" },
  { dto: {}, hook: useUpdateWorkOverview, path: "/profile/work-overview" },
  { dto: {}, hook: useUpdateWorkExperience, path: "/profile/work-experience" },
  { dto: {}, hook: useUpdateEducation, path: "/profile/education" },
  { dto: {}, hook: useUpdatePreferences, path: "/profile/preferences" },
  { dto: {}, hook: useUpdateLinks, path: "/profile/links" },
  { dto: {}, hook: useUpdatePublications, path: "/profile/publications" },
  { dto: {}, hook: useUpdateProjects, path: "/profile/projects" },
  { dto: {}, hook: useUpdateReferences, path: "/profile/references" },
  { dto: {}, hook: useUpdateActivities, path: "/profile/activities" },
];

describe("useProfile", () => {
  it("loads the profile", async () => {
    server.use(
      http.get(`${API}/profile`, () =>
        envelope({ firstName: "Ada", id: "p-1" })
      )
    );

    const { result } = renderHook(() => useProfile(), { wrapper });

    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(result.current.data?.firstName).toBe("Ada");
  });
});

describe.each(MUTATIONS)("$path", ({ dto, hook, path }) => {
  test("sends the mutation to the expected endpoint", async () => {
    const seen: string[] = [];
    server.use(
      http.put(`${API}${path}`, ({ request }) => {
        seen.push(new URL(request.url).pathname);
        return envelope(null);
      })
    );

    const { result } = renderHook(() => hook(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(dto as never);
    });

    expect(seen).toEqual([`/api/v1${path}`]);
  });
});

describe("useUpdateWorkOverview", () => {
  it("carries the professional summary in the PUT body", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.put(`${API}/profile/work-overview`, async ({ request }) => {
        bodies.push(await request.json());
        return envelope(null);
      })
    );

    const { result } = renderHook(() => useUpdateWorkOverview(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        summary: "Backend engineer",
        title: "Engineer",
      } as never);
    });

    expect(bodies).toEqual([
      { summary: "Backend engineer", title: "Engineer" },
    ]);
  });
});
