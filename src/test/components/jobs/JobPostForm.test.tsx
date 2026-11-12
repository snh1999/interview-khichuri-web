import { screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw/http";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IJob } from "@/api/jobs";
import { JobPostForm } from "@/components/jobs/JobPostForm.tsx";
import { Toaster } from "@/components/ui/sonner.tsx";
import { server } from "@/test/msw/server.ts";
import { render } from "@/test/render.tsx";

const authState = vi.hoisted(() => ({ role: null as string | null }));

vi.mock("@/lib/auth/auth-client.ts", () => ({
  useSession: () => ({
    data: authState.role ? { user: { role: authState.role } } : null,
  }),
}));

const CREATED_AT = "2026-01-01T00:00:00.000Z";

const DESCRIPTION = "Senior frontend engineer at a fintech scaleup.";

const DUPLICATE_BANNER = /already exists in Discover/iu;
const DUPLICATE_JOB_TEXT = /Duplicate Role at Globex/u;
const CREATE_RUST_RE = /Create "Rust"/u;

const editJob: IJob = {
  companyId: 11,
  companyName: "Acme Corp",
  createdAt: CREATED_AT,
  description: DESCRIPTION,
  id: "job-1",
  title: "Senior Frontend",
  updatedAt: CREATED_AT,
  track: {
    id: "track-1",
    jobId: "job-1",
    status: "saved",
    isFavorite: false,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
  },
};

const duplicateJob: IJob = {
  ...editJob,
  companyName: "Globex",
  id: "job-duplicate",
  title: "Duplicate Role",
};

const matchJobHandler = (onRequest?: (url: string) => void) =>
  http.get("*/api/v1/jobs/from-url", ({ request }) => {
    onRequest?.(new URL(request.url).searchParams.get("url") ?? "");
    return HttpResponse.json({
      data: [duplicateJob],
      message: "OK",
      statusCode: 200,
    });
  });

const baseHandlers = () => [
  http.patch("*/api/v1/jobs/:id/track", () =>
    HttpResponse.json({ data: editJob, message: "OK", statusCode: 200 })
  ),
  http.get("*/api/v1/company", () =>
    HttpResponse.json({
      data: [{ id: 11, name: "Acme Corp" }],
      message: "OK",
      statusCode: 200,
    })
  ),
  http.get("*/api/v1/lookups/roles", () =>
    HttpResponse.json({ data: [], message: "OK", statusCode: 200 })
  ),
  http.get("*/api/v1/lookups/topics", () =>
    HttpResponse.json({ data: [], message: "OK", statusCode: 200 })
  ),
];

const pickCompany = async (user: ReturnType<typeof render>["user"]) => {
  const input = screen.getByPlaceholderText("e.g. Acme Corp");
  await user.type(input, "Acme Corp");
  await user.keyboard("{Enter}");
};

describe("JobPostForm", () => {
  beforeEach(() => {
    authState.role = "user";
    server.use(...baseHandlers());
  });

  afterEach(() => {
    server.resetHandlers();
  });

  const renderForm = (job?: IJob) => {
    const view = render(
      <>
        <JobPostForm
          job={job}
          onOpenChange={vi.fn()}
          onSuccess={vi.fn()}
          open
        />
        <Toaster />
      </>
    );
    return view;
  };

  it("shows validation errors when the required fields are missing", async () => {
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Description"), "short");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Title too short")).toBeInTheDocument();
    expect(screen.getByText("Description too short")).toBeInTheDocument();
  });

  it("creates a job with the entered company attached to the payload", async () => {
    let posted: unknown = null;
    server.use(
      http.post("*/api/v1/jobs", async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        posted = body;
        return HttpResponse.json(
          {
            data: {
              ...(editJob as object),
              ...body,
              createdAt: CREATED_AT,
              updatedAt: CREATED_AT,
            },
            message: "Created",
            statusCode: 201,
          },
          { status: 201 }
        );
      })
    );
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Description"), DESCRIPTION);
    await user.type(screen.getByLabelText("Title"), "Senior Frontend");
    await pickCompany(user);
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Job created")).toBeInTheDocument();
    expect(posted).toMatchObject({
      companyId: 11,
      companyName: "Acme Corp",
      description: DESCRIPTION,
      status: "saved",
      title: "Senior Frontend",
    });
  });

  it("creates a job with a new company name confirmed by Enter", async () => {
    let posted: Record<string, unknown> | null = null;
    server.use(
      http.post("*/api/v1/jobs", async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        posted = body;
        return HttpResponse.json(
          {
            data: {
              ...(editJob as object),
              ...body,
              createdAt: CREATED_AT,
              updatedAt: CREATED_AT,
            },
            message: "Created",
            statusCode: 201,
          },
          { status: 201 }
        );
      })
    );
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Description"), DESCRIPTION);
    await user.type(screen.getByLabelText("Title"), "Senior Frontend");
    await user.type(screen.getByPlaceholderText("e.g. Acme Corp"), "Globex");
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Job created")).toBeInTheDocument();
    expect(
      screen.queryByText("Company name is required")
    ).not.toBeInTheDocument();
    expect(posted).toMatchObject({
      companyName: "Globex",
      description: DESCRIPTION,
      title: "Senior Frontend",
    });
  });

  it("auto-sets the applied date when the status becomes Applied", async () => {
    let posted: Record<string, unknown> | null = null;
    server.use(
      http.post("*/api/v1/jobs", async ({ request }) => {
        posted = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            data: { ...editJob, createdAt: CREATED_AT, updatedAt: CREATED_AT },
            message: "Created",
            statusCode: 201,
          },
          { status: 201 }
        );
      })
    );
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Description"), DESCRIPTION);
    await user.type(screen.getByLabelText("Title"), "Senior Frontend");
    await pickCompany(user);
    await user.click(screen.getByRole("combobox", { name: "Status" }));
    await user.click(await screen.findByRole("option", { name: "Applied" }));
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Job created")).toBeInTheDocument();
    expect(posted).toMatchObject({
      status: "applied",
      appliedAt: expect.any(String),
    });
  });

  it("auto-sets the status to Applied when the applied date is set", async () => {
    let posted: Record<string, unknown> | null = null;
    server.use(
      http.post("*/api/v1/jobs", async ({ request }) => {
        posted = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            data: { ...editJob, createdAt: CREATED_AT, updatedAt: CREATED_AT },
            message: "Created",
            statusCode: 201,
          },
          { status: 201 }
        );
      })
    );
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Description"), DESCRIPTION);
    await user.type(screen.getByLabelText("Title"), "Senior Frontend");
    await pickCompany(user);
    await user.type(screen.getByLabelText("Applied At"), "15 January 2026");
    await user.tab();
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Job created")).toBeInTheDocument();
    expect(posted).toMatchObject({
      status: "applied",
      appliedAt: expect.any(String),
    });
  });

  it("auto-sets the status to Scheduled when the interview date is set", async () => {
    let posted: Record<string, unknown> | null = null;
    server.use(
      http.post("*/api/v1/jobs", async ({ request }) => {
        posted = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            data: { ...editJob, createdAt: CREATED_AT, updatedAt: CREATED_AT },
            message: "Created",
            statusCode: 201,
          },
          { status: 201 }
        );
      })
    );
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Description"), DESCRIPTION);
    await user.type(screen.getByLabelText("Title"), "Senior Frontend");
    await pickCompany(user);
    await user.type(screen.getByLabelText("Applied At"), "15 January 2026");
    await user.tab();
    await user.type(screen.getByLabelText("Interview Date"), "20 January 2026");
    await user.tab();
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Job created")).toBeInTheDocument();
    expect(posted).toMatchObject({
      status: "scheduled",
      appliedAt: expect.any(String),
      interviewDate: expect.any(String),
    });
  });

  it("updates an existing job through PATCH", async () => {
    let patched: Record<string, unknown> | null = null;
    let tracked: Record<string, unknown> | null = null;
    server.use(
      http.patch("*/api/v1/jobs/:id", async ({ request, params }) => {
        const body = (await request.json()) as Record<string, unknown>;
        patched = { ...body, id: params.id };
        return HttpResponse.json({
          data: {
            ...(patched as object),
            createdAt: CREATED_AT,
            updatedAt: CREATED_AT,
            userId: "user-1",
          },
          message: "OK",
          statusCode: 200,
        });
      }),
      http.patch("*/api/v1/jobs/:id/track", async ({ request, params }) => {
        const body = (await request.json()) as Record<string, unknown>;
        tracked = { ...body, id: params.id };
        return HttpResponse.json({
          data: editJob,
          message: "OK",
          statusCode: 200,
        });
      })
    );
    const { user } = renderForm({ ...editJob, userId: "user-1" });

    await user.clear(screen.getByLabelText("Title"));
    await user.type(screen.getByLabelText("Title"), "Staff Frontend");
    await user.click(screen.getByRole("button", { name: "Update" }));

    expect(await screen.findByText("Job updated")).toBeInTheDocument();
    expect(patched).toMatchObject({
      id: "job-1",
      title: "Staff Frontend",
    });
    expect(patched).not.toHaveProperty("status");
    expect(patched).not.toHaveProperty("notes");
    expect(tracked).toMatchObject({
      id: "job-1",
      status: "saved",
    });
  });

  it("lets an admin edit a system job through the admin endpoint", async () => {
    authState.role = "admin";
    let patched: Record<string, unknown> | null = null;
    server.use(
      http.patch("*/api/v1/jobs/admin/:id", async ({ request, params }) => {
        const body = (await request.json()) as Record<string, unknown>;
        patched = { ...body, id: params.id };
        return HttpResponse.json({
          data: editJob,
          message: "OK",
          statusCode: 200,
        });
      })
    );
    const { user } = renderForm({
      ...editJob,
      roleId: 3,
      track: null,
      userId: null,
    });

    expect(screen.getByText("System job — admin edit")).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toBeInTheDocument();
    expect(screen.queryByLabelText("Notes")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Status" })).toBeNull();

    await user.clear(screen.getByLabelText("Title"));
    await user.type(screen.getByLabelText("Title"), "Staff Frontend");
    await user.click(screen.getByRole("button", { name: "Update" }));

    expect(await screen.findByText("Job updated")).toBeInTheDocument();
    expect(patched).toMatchObject({
      id: "job-1",
      roleId: 3,
      title: "Staff Frontend",
    });
    expect(patched).not.toHaveProperty("status");
  });

  it("shows field errors when an admin submits an invalid system job edit", async () => {
    authState.role = "admin";
    let patched = false;
    server.use(
      http.patch("*/api/v1/jobs/admin/:id", () => {
        patched = true;
        return HttpResponse.json({
          data: editJob,
          message: "OK",
          statusCode: 200,
        });
      })
    );
    const { user } = renderForm({
      ...editJob,
      roleId: 3,
      track: null,
      userId: null,
    });

    await user.clear(screen.getByLabelText("Title"));
    await user.click(screen.getByRole("button", { name: "Update" }));

    expect(await screen.findByText("Title too short")).toBeInTheDocument();
    expect(patched).toBe(false);
  });

  it("shows an error when the admin update fails", async () => {
    authState.role = "admin";
    server.use(
      http.patch("*/api/v1/jobs/admin/:id", () =>
        HttpResponse.json(
          { data: null, message: "boom", statusCode: 500 },
          { status: 500 }
        )
      )
    );
    const { user } = renderForm({
      ...editJob,
      roleId: 3,
      track: null,
      userId: null,
    });

    await user.clear(screen.getByLabelText("Title"));
    await user.type(screen.getByLabelText("Title"), "Staff Frontend");
    await user.click(screen.getByRole("button", { name: "Update" }));

    expect(await screen.findByText("Failed to update job")).toBeInTheDocument();
    expect(screen.queryByText("Job updated")).toBeNull();
  });

  it("does not save the job when a new topic cannot be created", async () => {
    authState.role = "admin";
    let patched = false;
    server.use(
      http.post("*/api/v1/lookups/topics/batch", () =>
        HttpResponse.json(
          { data: null, message: "boom", statusCode: 500 },
          { status: 500 }
        )
      ),
      http.patch("*/api/v1/jobs/admin/:id", () => {
        patched = true;
        return HttpResponse.json({
          data: editJob,
          message: "OK",
          statusCode: 200,
        });
      })
    );
    const { user } = renderForm({
      ...editJob,
      roleId: 3,
      track: null,
      userId: null,
    });

    await user.type(await screen.findByLabelText("Topics / Skills"), "Rust");
    await user.click(await screen.findByText(CREATE_RUST_RE));
    await user.click(screen.getByRole("button", { name: "Update" }));

    expect(
      await screen.findByText("Failed to add Rust. Please try editing later.")
    ).toBeInTheDocument();
    expect(patched).toBe(false);
    expect(screen.queryByText("Job updated")).toBeNull();
  });

  it("keeps system jobs read-only for normal users", () => {
    renderForm({ ...editJob, track: null, userId: null });

    expect(screen.queryByText("System job — admin edit")).toBeNull();
    expect(screen.queryByLabelText("Title")).toBeNull();
    expect(
      screen.getByRole("combobox", { name: "Status" })
    ).toBeInTheDocument();
  });

  it("shows a placeholder for work type", () => {
    renderForm();

    expect(screen.getByText("Select work type")).toBeInTheDocument();
  });

  it("rejects unsafe link URLs", async () => {
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Description"), DESCRIPTION);
    await user.type(screen.getByLabelText("Title"), "Senior Frontend");
    await pickCompany(user);
    await user.click(screen.getByRole("button", { name: "Add link" }));
    await user.type(
      screen.getByPlaceholderText("https://example.com/job"),
      "javascript:alert(1)"
    );
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Enter a valid URL")).toBeInTheDocument();
  });

  it("submits number fields as numbers", async () => {
    let posted: Record<string, unknown> | null = null;
    server.use(
      http.post("*/api/v1/jobs", async ({ request }) => {
        posted = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            data: { ...editJob, createdAt: CREATED_AT, updatedAt: CREATED_AT },
            message: "Created",
            statusCode: 201,
          },
          { status: 201 }
        );
      })
    );
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Description"), DESCRIPTION);
    await user.type(screen.getByLabelText("Title"), "Senior Frontend");
    await pickCompany(user);
    await user.type(screen.getByLabelText("Minimum Salary"), "120000");
    await user.type(screen.getByLabelText("Experience Requirement"), "5");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Job created")).toBeInTheDocument();
    expect(posted).toMatchObject({
      experienceRequired: 5,
      salaryLower: 120_000,
    });
  });

  it("sends null when a number field is cleared on update", async () => {
    let patched: Record<string, unknown> | null = null;
    server.use(
      http.patch("*/api/v1/jobs/:id", async ({ request }) => {
        patched = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          data: {
            ...editJob,
            createdAt: CREATED_AT,
            updatedAt: CREATED_AT,
            userId: "user-1",
          },
          message: "OK",
          statusCode: 200,
        });
      })
    );
    const { user } = renderForm({
      ...editJob,
      salaryLower: 90_000,
      userId: "user-1",
    });

    await user.clear(screen.getByLabelText("Minimum Salary"));
    await user.click(screen.getByRole("button", { name: "Update" }));

    expect(await screen.findByText("Job updated")).toBeInTheDocument();
    expect(patched).toMatchObject({ salaryLower: null });
  });

  it("looks up the source URL once after typing settles", async () => {
    const requested: string[] = [];
    server.use(matchJobHandler((url) => requested.push(url)));
    const { user } = renderForm();

    await user.type(
      screen.getByLabelText("Source URL"),
      "https://example.com/jobs/1"
    );

    expect(
      await screen.findByText(DUPLICATE_BANNER, {}, { timeout: 3000 })
    ).toBeInTheDocument();
    expect(screen.getByText(DUPLICATE_JOB_TEXT)).toBeInTheDocument();
    expect(requested).toEqual(["https://example.com/jobs/1"]);
  }, 10_000);

  it("hides the duplicate banner when the source URL is cleared", async () => {
    server.use(matchJobHandler());
    const { user } = renderForm();

    const urlInput = screen.getByLabelText("Source URL");
    await user.type(urlInput, "https://example.com/jobs/1");
    await screen.findByText(DUPLICATE_BANNER, {}, { timeout: 3000 });

    await user.clear(urlInput);

    await waitFor(
      () => expect(screen.queryByText(DUPLICATE_BANNER)).toBeNull(),
      { timeout: 3000 }
    );
  }, 10_000);

  it("normalizes a scheme-less URL before matching", async () => {
    const requested: string[] = [];
    server.use(matchJobHandler((url) => requested.push(url)));
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Source URL"), "example.com/jobs/1");

    await screen.findByText(DUPLICATE_BANNER, {}, { timeout: 3000 });
    expect(requested).toEqual(["https://example.com/jobs/1"]);
  }, 10_000);

  it("rejects a minimum salary above the maximum", async () => {
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Description"), DESCRIPTION);
    await user.type(screen.getByLabelText("Title"), "Senior Frontend");
    await pickCompany(user);
    await user.type(screen.getByLabelText("Minimum Salary"), "150000");
    await user.type(screen.getByLabelText("Maximum Salary"), "120000");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(
      await screen.findByText("Minimum salary can't exceed maximum salary")
    ).toBeInTheDocument();
  });

  it("allows a minimum salary equal to the maximum", async () => {
    let posted: Record<string, unknown> | null = null;
    server.use(
      http.post("*/api/v1/jobs", async ({ request }) => {
        posted = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          { data: editJob, message: "Created", statusCode: 201 },
          { status: 201 }
        );
      })
    );
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Description"), DESCRIPTION);
    await user.type(screen.getByLabelText("Title"), "Senior Frontend");
    await pickCompany(user);
    await user.type(screen.getByLabelText("Minimum Salary"), "120000");
    await user.type(screen.getByLabelText("Maximum Salary"), "120000");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Job created")).toBeInTheDocument();
    expect(posted).toMatchObject({
      salaryLower: 120_000,
      salaryUpper: 120_000,
    });
  });
});
