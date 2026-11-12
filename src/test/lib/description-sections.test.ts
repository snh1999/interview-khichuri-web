import { describe, expect, it } from "vitest";
import { parseDescriptionSections } from "@/lib/description-sections.ts";

describe("parseDescriptionSections", () => {
  it("splits Markdown headings and keeps the preamble as the overview", () => {
    const sections = parseDescriptionSections(`We build interview tools.

## Responsibilities
Ship features.

## Requirements
- 3 years of React`);

    expect(sections).toEqual([
      { title: "Overview", content: "We build interview tools." },
      { title: "Responsibilities", content: "Ship features." },
      { title: "Requirements", content: "- 3 years of React" },
    ]);
  });

  it("recognizes ALL CAPS and colon headings with aliases", () => {
    const sections = parseDescriptionSections(`Acme is hiring.

RESPONSIBILITIES:
Own the frontend.

Nice to have:
- GraphQL`);

    expect(sections).toEqual([
      { title: "Overview", content: "Acme is hiring." },
      { title: "Responsibilities", content: "Own the frontend." },
      { title: "Nice to have", content: "- GraphQL" },
    ]);
  });

  it("maps aliases to canonical titles", () => {
    const sections = parseDescriptionSections(`Intro.

About the role
Text.

What you'll do
Text.

Qualifications
Text.

Perks
Text.

How to apply
Text.`);

    expect(sections.map((section) => section.title)).toEqual([
      "Overview",
      "Responsibilities",
      "Requirements",
      "Benefits",
      "Interview process",
    ]);
  });

  it("merges duplicate headings into one section", () => {
    const sections = parseDescriptionSections(`## Benefits
One.

## Requirements
Two.

## Benefits
Three.`);

    expect(sections).toEqual([
      { title: "Benefits", content: "One.\n\nThree." },
      { title: "Requirements", content: "Two." },
    ]);
  });

  it("shares link reference definitions with every section", () => {
    const sections = parseDescriptionSections(`Read the [guide][g] first.

## Benefits
Great perks.

[g]: https://acme.test/guide`);

    expect(sections.map((section) => section.title)).toEqual([
      "Overview",
      "Benefits",
    ]);
    expect(sections[0]?.content).toBe(
      "Read the [guide][g] first.\n\n[g]: https://acme.test/guide"
    );
    expect(sections[1]?.content).toBe(
      "Great perks.\n\n[g]: https://acme.test/guide"
    );
  });

  it("leaves definition-like lines inside code fences alone", () => {
    const sections = parseDescriptionSections(`## Setup
\`\`\`
[g]: not-a-definition
\`\`\`

## Notes
Done.`);

    expect(sections[0]?.content).toContain("[g]: not-a-definition");
    expect(sections[1]?.content).toBe("Done.");
  });

  it("keeps heading-like lines inside code fences in one section", () => {
    const sections = parseDescriptionSections(`## Setup
\`\`\`shell
# Install dependencies
npm install
\`\`\`

## Notes
Done.`);

    expect(sections).toEqual([
      {
        title: "Setup",
        content: "```shell\n# Install dependencies\nnpm install\n```",
      },
      { title: "Notes", content: "Done." },
    ]);
  });

  it("falls back to one raw Description section when unsure", () => {
    const description = `We are a remote team.

A normal paragraph without headings.`;

    expect(parseDescriptionSections(description)).toEqual([
      { title: "Description", content: description },
    ]);
  });

  it("returns nothing for an empty description", () => {
    expect(parseDescriptionSections("")).toEqual([]);
    expect(parseDescriptionSections(null)).toEqual([]);
  });
});
