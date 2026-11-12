import { screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw/http";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IJob } from "@/api/jobs";
import { JobDiscoveryCard } from "@/components/jobs/view/JobDiscoveryCard.tsx";
import { server } from "@/test/msw/server.ts";
import { render } from "@/test/render.tsx";

const authState = vi.hoisted(() => ({ role: null as string | null }));

vi.mock("@/lib/auth/auth-client.ts", () => ({
  useSession: () => ({
    data: authState.role ? { user: { role: authState.role } } : null,
  }),
}));

const job: IJob = {
  companyId: 11,
  companyName: "Acme",
  createdAt: "2026-01-01T00:00:00.000Z",
  description: "Build things",
  id: "job-1",
  location: "Remote",
  state: "ok",
  title: "Senior Engineer",
  updatedAt: "2026-01-01T00:00:00.000Z",
  url: "https://acme.test/jobs/1",
};

const envelope = (data: unknown) =>
  HttpResponse.json({ data, message: "OK", statusCode: 200 });

const TRACK_BUTTON = /Track/u;
const FIT_PATTERN = /Profile fit/u;

describe("JobDiscoveryCard", () => {
  beforeEach(() => {
    authState.role = null;
  });

  it("hides the Track action for admins", async () => {
    authState.role = "admin";
    server.use(http.get("*/api/v1/jobs", () => envelope([job])));

    render(<JobDiscoveryCard job={job} />);

    expect(
      await screen.findByRole("link", { name: "View posting" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: TRACK_BUTTON })).toBeNull();
  });

  it("shows a job from the tracked list as already tracked", async () => {
    server.use(http.get("*/api/v1/jobs", () => envelope([job])));

    render(<JobDiscoveryCard job={job} />);

    expect(
      await screen.findByRole("button", { name: "Tracked" })
    ).toBeDisabled();
  });

  it("shows the fit circle when a score is passed", async () => {
    server.use(http.get("*/api/v1/jobs", () => envelope([])));

    render(<JobDiscoveryCard fit={72} job={job} />);

    expect(await screen.findByTitle(FIT_PATTERN)).toBeInTheDocument();
  });

  it("links the company and tracks the job", async () => {
    const tracked: string[] = [];
    server.use(
      http.get("*/api/v1/jobs", () => envelope([])),
      http.post("*/api/v1/jobs/:id/track", ({ params }) => {
        tracked.push(String(params.id));
        return HttpResponse.json({
          data: job,
          message: "OK",
          statusCode: 201,
        });
      })
    );

    const { user } = render(<JobDiscoveryCard job={job} />);

    expect(await screen.findByRole("link", { name: "Acme" })).toHaveAttribute(
      "href",
      "/companies/11"
    );
    expect(
      await screen.findByRole("link", { name: "View posting" })
    ).toHaveAttribute("href", job.url);

    await user.click(await screen.findByRole("button", { name: "Track" }));

    await waitFor(() => {
      expect(tracked).toEqual(["job-1"]);
    });
    expect(
      await screen.findByRole("button", { name: "Tracked" })
    ).toBeDisabled();
  });
});
