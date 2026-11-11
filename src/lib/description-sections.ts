export interface IDescriptionSection {
  title: string;
  content: string;
}

/** Canonical section for each heading spelling we accept. */
const SECTION_ALIASES: Record<string, string> = {
  "about the role": "Overview",
  "about us": "Overview",
  overview: "Overview",
  summary: "Overview",
  "what you'll do": "Responsibilities",
  "what you will do": "Responsibilities",
  responsibilities: "Responsibilities",
  "job responsibilities": "Responsibilities",
  introduction: "Introduction",
  qualifications: "Requirements",
  requirements: "Requirements",
  "who you are": "Requirements",
  "nice to have": "Nice to have",
  "nice-to-have": "Nice to have",
  preferred: "Nice to have",
  "preferred qualifications": "Nice to have",
  benefits: "Benefits",
  perks: "Benefits",
  "what we offer": "Benefits",
  "why join": "Benefits",
  "why join us": "Benefits",
  "how to apply": "Interview process",
  "interview process": "Interview process",
};

const MAX_HEADING_LENGTH = 80;
const MARKDOWN_HEADING = /^#{1,6}\s+(?<title>.+?)\s*#*$/u;
const LINE_BREAK = /\r?\n/u;
const HEADING_DECORATION = /\*+/gu;
const TRAILING_COLON = /:$/u;

const cleanHeading = (value: string): string =>
  value
    .replace(HEADING_DECORATION, "")
    .trim()
    .replace(TRAILING_COLON, "")
    .trim();

/**
 * A heading is either a Markdown ATX heading (any title) or a short plain line
 * whose text is a known section alias, with or without a trailing colon.
 */
const headingOf = (line: string): string | null => {
  const markdown = MARKDOWN_HEADING.exec(line);
  const text = cleanHeading(markdown?.groups?.title ?? line);
  if (!text || text.length > MAX_HEADING_LENGTH) {
    return null;
  }

  if (markdown) {
    return text;
  }

  return SECTION_ALIASES[text.toLowerCase()] ?? null;
};

/**
 * Splits one stored description into display sections. Display only: the job
 * keeps a single description field everywhere else.
 */
export const parseDescriptionSections = (
  description: string | null | undefined
): IDescriptionSection[] => {
  const raw = description ?? "";
  if (!raw.trim()) {
    return [];
  }

  const sections: IDescriptionSection[] = [];
  let current = "";
  // Text before the first heading is the overview.
  let currentTitle: string | null = "Overview";

  const flush = () => {
    const content = current.trim();
    if (currentTitle && content) {
      const existing = sections.find((entry) => entry.title === currentTitle);
      if (existing) {
        existing.content = `${existing.content}\n\n${content}`;
      } else {
        sections.push({ title: currentTitle, content });
      }
    }
    current = "";
  };

  for (const line of raw.split(LINE_BREAK)) {
    const heading = headingOf(line.trim());
    if (heading) {
      flush();
      currentTitle = heading;
      continue;
    }
    current = current ? `${current}\n${line}` : line;
  }
  flush();

  if (sections.length < 2) {
    return [{ title: "Description", content: raw }];
  }

  return sections;
};
