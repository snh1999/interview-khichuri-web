import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { IJobWithTrack } from "@/api/jobs";
import { JobCardGrid } from "@/components/jobs/view/JobCardGrid.tsx";
import { render } from "@/test/render.tsx";

const APPLIED_PATTERN = /Applied /u;
const FIT_PATTERN = /Profile fit/u;
const TRACK_PATTERN = /^Track/u;

const job: IJobWithTrack = {
  companyName: "Acme",
  createdAt: "2026-01-01T00:00:00.000Z",
  deadline: "2026-12-01T00:00:00.000Z",
  description: "Build things",
  id: "job-1",
  location: "Berlin",
  title: "Senior Engineer",
  track: {
    appliedAt: "2026-02-01T00:00:00.000Z",
    createdAt: "2026-01-01T00:00:00.000Z",
    id: "track-1",
    isFavorite: true,
    jobId: "job-1",
    status: "applied",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("JobCardGrid", () => {
  it("renders the tracked side: status, date info and favorite", async () => {
    render(<JobCardGrid job={job} />);

    expect(await screen.findByText("Senior Engineer")).toBeInTheDocument();
    expect(screen.getByText("Applied")).toBeInTheDocument();
    expect(screen.getByText(APPLIED_PATTERN)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove from favorites" })
    ).toBeInTheDocument();
    // The discover-only Track affordance never shows on a tracked card.
    expect(screen.queryByRole("button", { name: TRACK_PATTERN })).toBeNull();
  });

  it("shows the stored fit score when one is passed", async () => {
    render(<JobCardGrid fit={87} job={job} />);

    expect(await screen.findByTitle(FIT_PATTERN)).toBeInTheDocument();
  });
});
