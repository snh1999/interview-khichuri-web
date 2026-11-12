import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import type { IAdminFeedback } from "@/api/admin/feedback";
import { FeedbackPage } from "@/pages/admin/FeedbackPage.tsx";
import { server } from "@/test/msw/server.ts";
import { render } from "@/test/render.tsx";

const API = "*/api/v1";
const FEEDBACK_URL = `${API}/admin/feedback`;
const YEAR_PATTERN = /2026/u;
const BUG_MESSAGE = "Checkout fails on retry";

const envelope = (data: unknown) =>
  HttpResponse.json({ data, message: "OK", statusCode: 200 });

const bug: IAdminFeedback = {
  createdAt: "2026-06-15T12:00:00.000Z",
  id: "bug-1",
  message: BUG_MESSAGE,
  route: "/jobs/42",
  status: null,
  updatedAt: "2026-06-15T12:00:00.000Z",
  userAgent: "test-agent",
  userId: "user-1",
  type: "bug",
};

const visit: IAdminFeedback = {
  createdAt: "2026-06-16T12:00:00.000Z",
  id: "visit-1",
  message: "linkedin-post",
  route: "/",
  status: null,
  updatedAt: "2026-06-16T12:00:00.000Z",
  userAgent: null,
  userId: null,
  type: "visit",
};

const serveFeedback = (items: IAdminFeedback[] = [bug, visit]) => {
  const requests: URL[] = [];
  const patches: { id: string; body: unknown }[] = [];
  const deletes: string[] = [];
  server.use(
    http.get(FEEDBACK_URL, ({ request }) => {
      requests.push(new URL(request.url));
      return envelope({ items, total: items.length });
    }),
    http.patch(`${FEEDBACK_URL}/:id`, async ({ params, request }) => {
      const body = (await request.json()) as { status: string | null };
      patches.push({ body, id: String(params.id) });
      return envelope({
        ...bug,
        id: String(params.id),
        status: body.status,
      });
    }),
    http.delete(`${FEEDBACK_URL}/:id`, ({ params }) => {
      deletes.push(String(params.id));
      return new HttpResponse(null, { status: 204 });
    })
  );
  return {
    deletes,
    lastRequest: () => requests.at(-1),
    patches,
  };
};

describe("FeedbackPage", () => {
  it("renders bug and visit rows with their metadata", async () => {
    serveFeedback();

    render(<FeedbackPage />, { route: "/admin/feedback" });

    expect(await screen.findByText(BUG_MESSAGE)).toBeInTheDocument();
    expect(screen.getByText("Bug")).toBeInTheDocument();
    expect(screen.getByText("Visit")).toBeInTheDocument();
    expect(screen.getByText("/jobs/42")).toBeInTheDocument();
    expect(screen.getByText("user-1")).toBeInTheDocument();
    expect(screen.getByText("Anonymous")).toBeInTheDocument();
    expect(screen.getAllByText(YEAR_PATTERN).length).toBeGreaterThan(0);
    expect(
      screen.getByLabelText("Status for feedback bug-1")
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Status for feedback visit-1")
    ).not.toBeInTheDocument();
  });

  it("turns type, status and search filters into query params", async () => {
    const { lastRequest } = serveFeedback();

    const { user } = render(<FeedbackPage />, { route: "/admin/feedback" });
    await screen.findByText(BUG_MESSAGE);

    await user.click(screen.getByLabelText("Type"));
    await user.click(await screen.findByRole("option", { name: "Bug" }));
    await waitFor(() => {
      expect(lastRequest()?.searchParams.get("type")).toBe("bug");
    });

    await user.click(screen.getByLabelText("Status"));
    await user.click(await screen.findByRole("option", { name: "Unset" }));
    await waitFor(() => {
      expect(lastRequest()?.searchParams.get("status")).toBe("unset");
    });

    await user.type(
      screen.getByPlaceholderText("Search message or route"),
      "checkout"
    );
    await waitFor(() => {
      expect(lastRequest()?.searchParams.get("q")).toBe("checkout");
    });
    expect(lastRequest()?.searchParams.get("page")).toBe("1");
  });

  it("updates the status of a bug from the row dropdown", async () => {
    const { patches } = serveFeedback();

    const { user } = render(<FeedbackPage />, { route: "/admin/feedback" });
    await screen.findByText(BUG_MESSAGE);

    await user.click(screen.getByLabelText("Status for feedback bug-1"));
    await user.click(await screen.findByRole("option", { name: "Triaged" }));

    await waitFor(() => {
      expect(patches).toEqual([{ body: { status: "triaged" }, id: "bug-1" }]);
    });
  });

  it("deletes feedback only after confirmation", async () => {
    const { deletes } = serveFeedback();

    const { user } = render(<FeedbackPage />, { route: "/admin/feedback" });
    await screen.findByText(BUG_MESSAGE);

    await user.click(screen.getAllByLabelText("Delete feedback")[0]);
    const dialog = await screen.findByRole("alertdialog");
    expect(
      within(dialog).getByText("Delete this feedback?")
    ).toBeInTheDocument();
    expect(deletes).toHaveLength(0);

    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(deletes).toEqual(["bug-1"]);
    });
  });

  it("shows an empty state when there is no feedback", async () => {
    serveFeedback([]);

    render(<FeedbackPage />, { route: "/admin/feedback" });

    expect(await screen.findByText("No feedback yet.")).toBeInTheDocument();
  });
});
