import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LandingPage } from "@/pages/LandingPage.tsx";
import { render } from "@/test/render.tsx";

describe("LandingPage", () => {
  it("renders the hero, the section headings and the footer", async () => {
    render(<LandingPage />, { route: "/" });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Your whole job search, in one workspace",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Why open this tab" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Skip to content" })
    ).toHaveAttribute("href", "#main");
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });
});
