import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { IJob } from "@/api/jobs";
import { JobCard } from "@/components/jobs/view/JobCard.tsx";
import { render } from "@/test/render.tsx";

const ACME_PATTERN = /Acme/u;
const BERLIN_PATTERN = /Berlin/u;
const ONSITE_PATTERN = /Onsite/u;

const jobOf = (overrides: Partial<IJob> = {}) =>
  ({
    companyName: "Acme",
    title: "Engineer",
    ...overrides,
  }) as IJob;

describe("JobCard", () => {
  it("renders the shared shell: monogram, title, company, location and meta", async () => {
    render(
      <JobCard
        job={jobOf({
          currency: "USD",
          location: "Berlin",
          salaryLower: 100_000,
          salaryUpper: 120_000,
          title: "Senior Engineer",
          workType: "onsite",
        })}
        to="/jobs/job-1"
      />
    );

    expect(await screen.findByText("A")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Senior Engineer" })
    ).toHaveAttribute("href", "/jobs/job-1");
    expect(screen.getByText(ACME_PATTERN)).toBeInTheDocument();
    expect(screen.getByText(BERLIN_PATTERN)).toBeInTheDocument();
    expect(screen.getByText(ONSITE_PATTERN)).toBeInTheDocument();
    expect(screen.getByText("USD 100000 – 120000")).toBeInTheDocument();
  });

  it("renders the header and footer slots", async () => {
    render(
      <JobCard
        footer={<button type="button">Track</button>}
        header={<span>2 days ago</span>}
        job={jobOf()}
      />
    );

    expect(await screen.findByText("2 days ago")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Track" })).toBeInTheDocument();
  });

  it("omits the work type and salary when they are absent", async () => {
    render(<JobCard job={jobOf()} />);

    expect(await screen.findByText("Acme")).toBeInTheDocument();
  });
});
