import { screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it, vi } from "vitest";
import type { IAdminCompany } from "@/api/admin/companies";
import { ApiSourceDialog } from "@/components/admin/ApiSourceDialog.tsx";
import { server } from "@/test/msw/server.ts";
import { render } from "@/test/render.tsx";

const API = "*/api/v1";

const PREVIEW_BUTTON_RE = /^Preview/u;

const company: IAdminCompany = {
  id: 7,
  name: "Acme",
  provider: "json",
};

const previewOk = (sampleJobs: unknown[] = []) =>
  http.post(`${API}/company/:id/api-preview`, () =>
    HttpResponse.json({
      data: {
        mapping: { listPath: "jobs", titleField: "role" },
        problems: [],
        sampleJobs,
      },
      message: "OK",
      statusCode: 200,
    })
  );

const sampleJob = {
  description: null,
  externalId: "1",
  location: null,
  title: "Backend Engineer",
  url: "https://acme.test/jobs/1",
};

const renderDialog = (onOpenChange = vi.fn()) =>
  render(
    <ApiSourceDialog company={company} onOpenChange={onOpenChange} open />
  );

const preview = async (user: ReturnType<typeof render>["user"]) => {
  await user.type(
    await screen.findByLabelText("API URL"),
    "https://acme.test/api/jobs"
  );
  await user.click(screen.getByRole("button", { name: "Preview" }));
};

describe("ApiSourceDialog", () => {
  it("keeps the preview button busy while the request runs", async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.post(`${API}/company/:id/api-preview`, async () => {
        await gate;
        return HttpResponse.json({
          data: {
            mapping: { listPath: "jobs", titleField: "role" },
            problems: [],
            sampleJobs: [sampleJob],
          },
          message: "OK",
          statusCode: 200,
        });
      })
    );
    const { user } = renderDialog();

    await preview(user);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: PREVIEW_BUTTON_RE })
      ).toBeDisabled();
    });

    release();

    expect(await screen.findByText("Backend Engineer")).toBeInTheDocument();
  });

  it("shows the previewed jobs and enables saving", async () => {
    server.use(previewOk([sampleJob]));
    const { user } = renderDialog();

    await preview(user);

    expect(await screen.findByText("Backend Engineer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save source" })).toBeEnabled();
  });

  it("shows an empty preview without sample jobs", async () => {
    server.use(previewOk());
    const { user } = renderDialog();

    await preview(user);

    expect(await screen.findByText("Sample jobs (0)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save source" })).toBeEnabled();
  });

  it("shows the save error and keeps the dialog open", async () => {
    server.use(
      previewOk([sampleJob]),
      http.put(`${API}/company/:id/api-source`, () =>
        HttpResponse.json(
          { message: "Could not save the source" },
          { status: 500 }
        )
      )
    );
    const onOpenChange = vi.fn();
    const { user } = renderDialog(onOpenChange);

    await preview(user);
    await user.click(
      await screen.findByRole("button", { name: "Save source" })
    );

    expect(
      await screen.findByText("Could not save the source")
    ).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("rejects a mapping without a title field before previewing", async () => {
    server.use(previewOk());
    const { user } = renderDialog();

    await user.type(
      await screen.findByLabelText("API URL"),
      "https://acme.test/api/jobs"
    );
    await user.type(screen.getByLabelText("List path"), "jobs");
    await user.click(screen.getByRole("button", { name: "Preview" }));

    expect(
      await screen.findByText("Title field is required")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save source" })).toBeDisabled();
  });

  it("rejects a mapping number outside the allowed range", async () => {
    server.use(previewOk());
    const { user } = renderDialog();

    await user.type(
      await screen.findByLabelText("API URL"),
      "https://acme.test/api/jobs"
    );
    await user.type(screen.getByLabelText("Skip first rows"), "5000");
    await user.click(screen.getByRole("button", { name: "Preview" }));

    expect(
      await screen.findByText(
        "Skip first rows must be a whole number from 0 to 1000"
      )
    ).toBeInTheDocument();
  });
});
