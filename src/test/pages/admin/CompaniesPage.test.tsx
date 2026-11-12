import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { useLocation } from "react-router";
import { describe, expect, it } from "vitest";
import type { IAdminCompany } from "@/api/admin/companies";
import { queryKeys } from "@/api/index.ts";
import { CompaniesPage } from "@/pages/admin/CompaniesPage.tsx";
import { server } from "@/test/msw/server.ts";
import { render } from "@/test/render.tsx";

const API = "*/api/v1";
const ACME_PATTERN = /Acme/u;
const ADDED_PATTERN = /Added/u;
const DOSSIER_PATTERN = /fast growth/u;
const DEVTOOLS_HINT_PATTERN = /Open DevTools → Network → Fetch\/XHR/u;
const AI_UNAVAILABLE_MESSAGE =
  "AI is unavailable; enter the API mapping by hand";
const SITE_BLOCKS_BOTS_PATTERN = /Site blocks bots/u;
const SAMPLE_JOBS_PATTERN = /Sample jobs/u;

const LocationProbe = () => {
  const location = useLocation();
  return <div>{`${location.pathname}${location.search}`}</div>;
};

const envelope = (data: unknown) =>
  HttpResponse.json({ data, message: "OK", statusCode: 200 });

const company: IAdminCompany = {
  aliases: ["Acme Corp"],
  atsBoardId: null,
  careerPageUrl: "https://acme.test/careers",
  createdAt: "2026-06-15T12:00:00.000Z",
  enabled: false,
  id: 7,
  name: "Acme",
  provider: "scrape",
  updatedAt: "2026-06-15T12:00:00.000Z",
};

const serveCompanies = () => {
  const requests: URL[] = [];
  const deleted: string[] = [];
  const created: unknown[] = [];
  const patched: unknown[] = [];
  const crawled: string[] = [];
  server.use(
    http.get(`${API}/jobs/admin/failed`, () => envelope([])),
    http.get(`${API}/jobs/admin/ai-status`, () =>
      envelope({ enabled: true, pausedUntil: null })
    ),
    http.post(`${API}/company/:id/crawl`, ({ params }) => {
      crawled.push(String(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
    http.get(`${API}/company`, ({ request }) => {
      requests.push(new URL(request.url));
      return envelope([company]);
    }),
    http.post(`${API}/company`, async ({ request }) => {
      created.push(await request.json());
      return envelope({ ...company, id: 8, name: "Globex" }, 201);
    }),
    http.patch(`${API}/company/:id`, async ({ params, request }) => {
      patched.push({
        id: String(params.id),
        ...(await request.json()),
      });
      return envelope({ ...company, name: "Acme Updated" });
    }),
    http.delete(`${API}/company/:id`, ({ params }) => {
      deleted.push(String(params.id));
      return new HttpResponse(null, { status: 204 });
    })
  );
  return {
    crawled,
    created,
    deleted,
    lastRequest: () => requests.at(-1),
    patched,
  };
};

describe("CompaniesPage", () => {
  it("renders companies with aliases, career page and created columns", async () => {
    serveCompanies();

    render(<CompaniesPage />, { route: "/admin/companies" });

    expect(await screen.findByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("Acme Corp")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: company.careerPageUrl })
    ).toHaveAttribute("href", company.careerPageUrl);
    expect(screen.getByText(ADDED_PATTERN)).toBeInTheDocument();
  });

  it("shows the API URL and enables crawling for a JSON source", async () => {
    const { crawled } = serveCompanies();
    server.use(
      http.get(`${API}/company`, () =>
        envelope([
          {
            ...company,
            apiMapping: { listPath: "jobs", titleField: "role" },
            apiUrl: "https://acme.test/api/jobs",
            provider: "json",
          },
        ])
      )
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });

    expect(
      await screen.findByRole("link", { name: "https://acme.test/api/jobs" })
    ).toHaveAttribute("href", "https://acme.test/api/jobs");

    await user.click(screen.getByRole("button", { name: "Actions for Acme" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Crawl now" })
    );

    await waitFor(() => {
      expect(crawled).toEqual(["7"]);
    });
  });

  it("shows the refreshed provider after saving an API source", async () => {
    serveCompanies();
    let current = company;
    server.use(
      http.get(`${API}/company`, () => envelope([current])),
      http.post(`${API}/company/:id/api-preview`, () =>
        envelope({
          mapping: { listPath: "jobs", titleField: "role" },
          problems: [],
          sampleJobs: [
            {
              description: null,
              externalId: "1",
              location: null,
              title: "Backend Engineer",
              url: "https://acme.test/jobs/1",
            },
          ],
        })
      ),
      http.put(`${API}/company/:id/api-source`, () => {
        current = {
          ...company,
          apiMapping: { listPath: "jobs", titleField: "role" },
          apiUrl: "https://acme.test/api/jobs",
          provider: "json",
        };
        return envelope(current);
      })
    );

    const { user, queryClient } = render(<CompaniesPage />, {
      route: "/admin/companies",
    });
    await user.click(await screen.findByText("Acme"));
    const sheet = await screen.findByRole("dialog");
    await user.click(within(sheet).getByRole("button", { name: "API source" }));

    await user.type(
      await screen.findByLabelText("API URL"),
      "https://acme.test/api/jobs"
    );
    await user.click(screen.getByRole("button", { name: "Preview" }));
    await user.click(
      await screen.findByRole("button", { name: "Save source" })
    );

    // The app's mutation cache invalidates the list on save; the test client
    // has no handlers, so invalidate here.
    await queryClient.invalidateQueries({
      queryKey: queryKeys.admin.companies(),
    });

    await waitFor(() => {
      expect(within(sheet).getByText("json")).toBeInTheDocument();
    });
  });

  it("invalidates the preview when the URL changes after it", async () => {
    serveCompanies();
    server.use(
      http.get(`${API}/company`, () =>
        envelope([
          {
            ...company,
            apiMapping: { listPath: "jobs", titleField: "role" },
            apiUrl: "https://acme.test/api/jobs",
            provider: "json",
          },
        ])
      ),
      http.post(`${API}/company/:id/api-preview`, () =>
        envelope({
          mapping: { listPath: "jobs", titleField: "role" },
          problems: [],
          sampleJobs: [
            {
              description: null,
              externalId: "1",
              location: null,
              title: "Backend Engineer",
              url: "https://acme.test/jobs/1",
            },
          ],
        })
      )
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await user.click(await screen.findByText("Acme"));
    const sheet = await screen.findByRole("dialog");
    await user.click(within(sheet).getByRole("button", { name: "API source" }));

    await user.click(screen.getByRole("button", { name: "Preview" }));
    expect(await screen.findByText(SAMPLE_JOBS_PATTERN)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save source" })).toBeEnabled();

    await user.clear(screen.getByLabelText("API URL"));
    await user.type(screen.getByLabelText("API URL"), "https://acme.test/v2");

    expect(screen.queryByText(SAMPLE_JOBS_PATTERN)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save source" })).toBeDisabled();
  });

  it("routes a JSON source problem to the API source dialog", async () => {
    const { crawled } = serveCompanies();
    server.use(
      http.get(`${API}/company`, () =>
        envelope([
          { ...company, apiMapping: null, apiUrl: null, provider: "json" },
        ])
      )
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await screen.findByText("Acme");

    await user.click(screen.getByRole("button", { name: "Actions for Acme" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Fix API source" })
    );

    const sheet = await screen.findByRole("dialog");
    expect(
      within(sheet).getByText("Set an API source before crawling")
    ).toBeInTheDocument();
    const crawlButton = within(sheet).getByRole("button", {
      name: "Crawl now",
    });
    expect(crawlButton).toBeDisabled();

    await user.click(crawlButton);
    expect(crawled).toEqual([]);
  });

  it("filters companies client-side as you type", async () => {
    serveCompanies();
    server.use(
      http.get(`${API}/company`, () =>
        envelope([
          company,
          { ...company, aliases: null, id: 8, name: "Globex" },
        ])
      )
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await screen.findByText("Acme");
    expect(screen.getByText("Globex")).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText("Search companies"), "acm");

    await waitFor(() => {
      expect(screen.queryByText("Globex")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Acme")).toBeInTheDocument();
  });

  it("creates a company from the dialog", async () => {
    const { created } = serveCompanies();

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await screen.findByText("Acme");

    await user.click(screen.getByRole("button", { name: "New company" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Name"), "Globex");
    await user.type(
      within(dialog).getByLabelText("Allowed external host"),
      "jobs.example.com"
    );
    await user.click(within(dialog).getByRole("button", { name: "Create" }));

    await waitFor(() => {
      expect(created).toHaveLength(1);
    });
    expect(created[0]).toMatchObject({
      aliases: [],
      allowedHost: "jobs.example.com",
      careerPageUrl: null,
      name: "Globex",
      provider: "scrape",
    });
  });

  it("edits a company from the row actions form", async () => {
    const { patched } = serveCompanies();

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await screen.findByText("Acme");

    await user.click(screen.getByRole("button", { name: "Actions for Acme" }));
    await user.click(await screen.findByRole("menuitem", { name: "Edit" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText("Name")).toHaveValue("Acme");

    await user.clear(within(dialog).getByLabelText("Name"));
    await user.type(within(dialog).getByLabelText("Name"), "Acme Updated");
    await user.click(
      within(dialog).getByRole("button", { name: "Save changes" })
    );

    await waitFor(() => {
      expect(patched).toHaveLength(1);
    });
    expect(patched[0]).toMatchObject({
      aliases: ["Acme Corp"],
      atsBoardId: null,
      careerPageUrl: company.careerPageUrl,
      enabled: false,
      id: "7",
      links: [],
      name: "Acme Updated",
      provider: "scrape",
    });
  });

  it("crawls a company manually even when it is disabled", async () => {
    const { crawled } = serveCompanies();

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await screen.findByText("Acme");

    await user.click(screen.getByRole("button", { name: "Actions for Acme" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Crawl now" })
    );

    await waitFor(() => {
      expect(crawled).toEqual(["7"]);
    });
  });

  it("disables Crawl now when the company has no source", async () => {
    const { crawled } = serveCompanies();
    server.use(
      http.get(`${API}/company`, () =>
        envelope([{ ...company, careerPageUrl: null, provider: null }])
      )
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await screen.findByText("Acme");

    await user.click(screen.getByRole("button", { name: "Actions for Acme" }));
    const item = await screen.findByRole("menuitem", { name: "Crawl now" });
    expect(item).toHaveAttribute("aria-disabled", "true");

    await user.click(item);
    expect(crawled).toEqual([]);
  });

  it("deletes a company only after confirmation", async () => {
    const { deleted } = serveCompanies();

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await screen.findByText("Acme");

    await user.click(screen.getByRole("button", { name: "Actions for Acme" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText(ACME_PATTERN)).toBeInTheDocument();
    expect(deleted).toHaveLength(0);

    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(deleted).toEqual(["7"]);
    });
  });
});

describe("CompaniesPage company sheet", () => {
  it("opens on row click and renders identity, dossier and source", async () => {
    serveCompanies();
    server.use(
      http.get(`${API}/company`, () =>
        envelope([
          {
            ...company,
            researchDossier: { summary: "fast growth" },
          },
        ])
      )
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await user.click(await screen.findByText("Acme"));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Acme Corp")).toBeInTheDocument();
    expect(within(dialog).getByText(DOSSIER_PATTERN)).toBeInTheDocument();
    expect(within(dialog).getByText("Unknown")).toBeInTheDocument();
    expect(
      within(dialog).getByText(company.careerPageUrl ?? "")
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Crawl now" })
    ).toBeInTheDocument();
  });

  it("shows the failure kind and the suggested next step", async () => {
    serveCompanies();
    server.use(
      http.get(`${API}/company`, () =>
        envelope([
          {
            ...company,
            crawlError: "Fetch failed with status 403",
            failureKind: "blocked",
            pageKind: "spa",
          },
        ])
      )
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await user.click(await screen.findByText("Acme"));

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText("Fetch failed with status 403")
    ).toBeInTheDocument();
    expect(within(dialog).getByText("blocked")).toBeInTheDocument();
    expect(
      within(dialog).getByText(SITE_BLOCKS_BOTS_PATTERN)
    ).toBeInTheDocument();
    expect(within(dialog).getByText("SPA (JS-rendered)")).toBeInTheDocument();
  });

  it("opens from the actions menu", async () => {
    serveCompanies();

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await screen.findByText("Acme");

    await user.click(screen.getByRole("button", { name: "Actions for Acme" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "View details" })
    );

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("crawls from the sheet", async () => {
    const { crawled } = serveCompanies();

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await user.click(await screen.findByText("Acme"));

    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Crawl now" }));

    await waitFor(() => {
      expect(crawled).toEqual(["7"]);
    });
  });

  it("previews and saves a JSON API source from the sheet", async () => {
    serveCompanies();
    const previews: unknown[] = [];
    const saved: unknown[] = [];
    server.use(
      http.post(`${API}/company/:id/api-preview`, async ({ request }) => {
        previews.push(await request.json());
        return envelope({
          mapping: { listPath: "jobs", titleField: "role", urlField: "link" },
          problems: [],
          sampleJobs: [
            {
              description: null,
              externalId: "1",
              location: null,
              title: "Backend Engineer",
              url: "https://acme.test/jobs/1",
            },
          ],
        });
      }),
      http.put(`${API}/company/:id/api-source`, async ({ params, request }) => {
        saved.push({ id: String(params.id), ...(await request.json()) });
        return envelope({ ...company, provider: "json" });
      })
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await user.click(await screen.findByText("Acme"));

    const sheet = await screen.findByRole("dialog");
    await user.click(within(sheet).getByRole("button", { name: "API source" }));

    const url = await screen.findByLabelText("API URL");
    expect(screen.getByText(DEVTOOLS_HINT_PATTERN)).toBeInTheDocument();
    await user.type(url, "https://acme.test/api/jobs");
    await user.click(screen.getByRole("button", { name: "Preview" }));

    expect(await screen.findByText("Backend Engineer")).toBeInTheDocument();
    expect(previews[0]).toEqual({ apiUrl: "https://acme.test/api/jobs" });

    await user.click(screen.getByRole("button", { name: "Save source" }));

    await waitFor(() => {
      expect(saved).toEqual([
        {
          apiUrl: "https://acme.test/api/jobs",
          apiMapping: {
            listPath: "jobs",
            titleField: "role",
            urlField: "link",
          },
          id: "7",
        },
      ]);
    });
  });

  it("re-previews with the edited mapping", async () => {
    serveCompanies();
    const previews: unknown[] = [];
    server.use(
      http.post(`${API}/company/:id/api-preview`, async ({ request }) => {
        previews.push(await request.json());
        return envelope({
          mapping: { listPath: "data.jobs", titleField: "role" },
          problems: [{ field: "data.jobs", reason: "Expected an array" }],
          sampleJobs: [],
        });
      })
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await user.click(await screen.findByText("Acme"));
    const sheet = await screen.findByRole("dialog");
    await user.click(within(sheet).getByRole("button", { name: "API source" }));

    await user.type(
      await screen.findByLabelText("API URL"),
      "https://acme.test/api/jobs"
    );
    await user.click(screen.getByRole("button", { name: "Preview" }));
    expect(await screen.findByText("Expected an array")).toBeInTheDocument();

    const listPath = screen.getByLabelText("List path");
    await user.clear(listPath);
    await user.type(listPath, "jobs");
    await user.click(screen.getByRole("button", { name: "Preview" }));

    await waitFor(() => {
      expect(previews[1]).toEqual({
        apiUrl: "https://acme.test/api/jobs",
        apiMapping: { listPath: "jobs", titleField: "role" },
      });
    });
  });

  it("locks the mapping while a preview is in flight", async () => {
    serveCompanies();
    let releasePreview!: () => void;
    const gate = new Promise<void>((resolve) => {
      releasePreview = resolve;
    });
    server.use(
      http.post(`${API}/company/:id/api-preview`, async () => {
        await gate;
        return envelope({
          mapping: { listPath: "data.jobs", titleField: "role" },
          problems: [],
          sampleJobs: [],
        });
      })
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await user.click(await screen.findByText("Acme"));
    const sheet = await screen.findByRole("dialog");
    await user.click(within(sheet).getByRole("button", { name: "API source" }));

    await user.type(
      await screen.findByLabelText("API URL"),
      "https://acme.test/api/jobs"
    );
    await user.click(screen.getByRole("button", { name: "Preview" }));

    const listPath = screen.getByLabelText("List path");
    expect(listPath).toBeDisabled();
    releasePreview();

    await waitFor(() => {
      expect(listPath).toBeEnabled();
    });
    expect(listPath).toHaveValue("data.jobs");
  });

  it("previews with the saved mapping instead of asking AI again", async () => {
    const previews: unknown[] = [];
    server.use(
      http.get(`${API}/company`, () =>
        envelope([
          {
            ...company,
            apiMapping: { listPath: "jobs", titleField: "role" },
            apiUrl: "https://acme.test/api/jobs",
            provider: "json",
          },
        ])
      ),
      http.post(`${API}/company/:id/api-preview`, async ({ request }) => {
        previews.push(await request.json());
        return envelope({
          mapping: { listPath: "jobs", titleField: "role" },
          problems: [],
          sampleJobs: [],
        });
      })
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await user.click(await screen.findByText("Acme"));
    const sheet = await screen.findByRole("dialog");
    await user.click(within(sheet).getByRole("button", { name: "API source" }));
    await user.click(await screen.findByRole("button", { name: "Preview" }));

    await waitFor(() => {
      expect(previews[0]).toEqual({
        apiUrl: "https://acme.test/api/jobs",
        apiMapping: { listPath: "jobs", titleField: "role" },
      });
    });
  });

  it("lets the admin fill the mapping when AI is unavailable", async () => {
    serveCompanies();
    const previews: unknown[] = [];
    server.use(
      http.post(`${API}/company/:id/api-preview`, async ({ request }) => {
        const body = (await request.json()) as { apiMapping?: unknown };
        previews.push(body);
        if (!body.apiMapping) {
          return HttpResponse.json(
            { message: "AI is unavailable; enter the API mapping by hand" },
            { status: 503 }
          );
        }
        return envelope({
          mapping: body.apiMapping,
          problems: [],
          sampleJobs: [
            {
              description: null,
              externalId: "1",
              location: null,
              title: "Backend Engineer",
              url: "https://acme.test/jobs/1",
            },
          ],
        });
      })
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await user.click(await screen.findByText("Acme"));
    const sheet = await screen.findByRole("dialog");
    await user.click(within(sheet).getByRole("button", { name: "API source" }));

    await user.type(
      await screen.findByLabelText("API URL"),
      "https://acme.test/api/jobs"
    );
    await user.click(screen.getByRole("button", { name: "Preview" }));
    expect(await screen.findByText(AI_UNAVAILABLE_MESSAGE)).toBeInTheDocument();

    await user.type(screen.getByLabelText("List path"), "jobs");
    await user.type(screen.getByLabelText("Title field"), "role");
    await user.click(screen.getByRole("button", { name: "Preview" }));

    expect(await screen.findByText("Backend Engineer")).toBeInTheDocument();
    expect(previews[1]).toEqual({
      apiUrl: "https://acme.test/api/jobs",
      apiMapping: { listPath: "jobs", titleField: "role" },
    });
  });

  it("shows the field and reason when a mapping is rejected", async () => {
    serveCompanies();
    server.use(
      http.post(`${API}/company/:id/api-preview`, () =>
        HttpResponse.json(
          {
            message: "The mapping matched no jobs",
            problems: [{ field: "data.jobs", reason: "Expected an array" }],
          },
          { status: 400 }
        )
      )
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await user.click(await screen.findByText("Acme"));
    const sheet = await screen.findByRole("dialog");
    await user.click(within(sheet).getByRole("button", { name: "API source" }));

    await user.type(
      await screen.findByLabelText("API URL"),
      "https://acme.test/api/jobs"
    );
    await user.click(screen.getByRole("button", { name: "Preview" }));

    expect(
      await screen.findByText("The mapping matched no jobs")
    ).toBeInTheDocument();
    expect(screen.getByText("data.jobs")).toBeInTheDocument();
    expect(screen.getByText("Expected an array")).toBeInTheDocument();
  });

  it("edits from the sheet through the company form", async () => {
    serveCompanies();

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await user.click(await screen.findByText("Acme"));

    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Edit" }));

    expect(await screen.findByLabelText("Name")).toHaveValue("Acme");
  });

  it("deletes from the sheet after confirmation", async () => {
    const { deleted } = serveCompanies();

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await user.click(await screen.findByText("Acme"));

    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    const confirm = await screen.findByRole("alertdialog");
    await user.click(within(confirm).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(deleted).toEqual(["7"]);
    });
  });

  it("views the company jobs from the sheet", async () => {
    serveCompanies();

    const { user } = render(
      <>
        <CompaniesPage />
        <LocationProbe />
      </>,
      { route: "/admin/companies" }
    );
    await user.click(await screen.findByText("Acme"));

    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "View jobs" }));

    await waitFor(() => {
      expect(
        screen.getByText("/jobs?companyId=7&tab=discover")
      ).toBeInTheDocument();
    });
  });
});

describe("CompaniesPage research dossier", () => {
  it("sends a parsed dossier when creating a company", async () => {
    const { created } = serveCompanies();

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await screen.findByText("Acme");

    await user.click(screen.getByRole("button", { name: "New company" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Name"), "Globex");
    await user.click(screen.getByText("Advanced: research dossier"));
    await user.type(
      within(dialog).getByLabelText("Research dossier (JSON)"),
      '{{"summary":"grew fast"}'
    );
    await user.click(within(dialog).getByRole("button", { name: "Create" }));

    await waitFor(() => {
      expect(created).toHaveLength(1);
    });
    expect(created[0]).toMatchObject({
      researchDossier: { summary: "grew fast" },
    });
  });

  it("rejects invalid dossier JSON without sending a request", async () => {
    const { created } = serveCompanies();

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await screen.findByText("Acme");

    await user.click(screen.getByRole("button", { name: "New company" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Name"), "Globex");
    await user.click(screen.getByText("Advanced: research dossier"));
    await user.type(
      within(dialog).getByLabelText("Research dossier (JSON)"),
      "{{not json"
    );
    await user.click(within(dialog).getByRole("button", { name: "Create" }));

    expect(
      await within(dialog).findByText("Research dossier must be valid JSON.")
    ).toBeInTheDocument();
    expect(created).toHaveLength(0);
  });

  it("clears an existing dossier when the field is emptied", async () => {
    const { patched } = serveCompanies();
    server.use(
      http.get(`${API}/company`, () =>
        envelope([{ ...company, researchDossier: { summary: "old" } }])
      )
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await screen.findByText("Acme");

    await user.click(screen.getByRole("button", { name: "Actions for Acme" }));
    await user.click(await screen.findByRole("menuitem", { name: "Edit" }));

    const dialog = await screen.findByRole("dialog");
    await user.click(screen.getByText("Advanced: research dossier"));
    await user.clear(within(dialog).getByLabelText("Research dossier (JSON)"));
    await user.click(
      within(dialog).getByRole("button", { name: "Save changes" })
    );

    await waitFor(() => {
      expect(patched).toHaveLength(1);
    });
    expect(patched[0]).toMatchObject({ researchDossier: null });
  });
});

describe("CompaniesPage source rendering", () => {
  it("renders each provider fallback and the empty search state", async () => {
    serveCompanies();
    server.use(
      http.get(`${API}/company`, () =>
        envelope([
          company,
          {
            ...company,
            aliases: null,
            crawledAt: "2026-06-20T12:00:00.000Z",
            enabled: true,
            id: 8,
            name: "NoSource",
            provider: null,
          },
          {
            ...company,
            aliases: null,
            atsBoardId: null,
            crawlError: "boom",
            crawledAt: null,
            id: 9,
            name: "AtsCo",
            provider: "greenhouse",
          },
          {
            ...company,
            aliases: null,
            careerPageUrl: "ftp://acme.test/jobs",
            id: 10,
            name: "BadUrl",
          },
        ])
      )
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await screen.findByText("NoSource");

    expect(screen.getByText("None")).toBeInTheDocument();
    expect(screen.getByText("No URL")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.getAllByText("Never").length).toBeGreaterThan(0);

    await user.type(screen.getByPlaceholderText("Search companies"), "zzz");
    expect(await screen.findByText("No companies found.")).toBeInTheDocument();
  });

  it("shows the failure hint when hovering the row warning", async () => {
    serveCompanies();
    server.use(
      http.get(`${API}/company`, () =>
        envelope([
          {
            ...company,
            crawlError: "Fetch failed with status 403",
            failureKind: "blocked",
          },
        ])
      )
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await user.hover(
      await screen.findByLabelText("Crawl error: Fetch failed with status 403")
    );

    await screen.findByText(SITE_BLOCKS_BOTS_PATTERN);
    expect(screen.getByText("blocked")).toBeInTheDocument();
  });

  it("shows tracked user counts when deleting a tracked company fails", async () => {
    serveCompanies();
    server.use(
      http.delete(`${API}/company/:id`, () =>
        HttpResponse.json(
          {
            message: "Conflict",
            statusCode: 409,
            trackedUserCount: 3,
          },
          { status: 409 }
        )
      )
    );

    const { user } = render(<CompaniesPage />, { route: "/admin/companies" });
    await screen.findByText("Acme");

    await user.click(screen.getByRole("button", { name: "Actions for Acme" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    expect(
      await screen.findByText("3 users track jobs from this company.")
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });
  });
});
