import { format } from "date-fns";
import type {
  TResumeContent,
  TResumeFormData,
  TSkillGroupDto,
} from "@/components/resume/job-profile/resume.helpers.ts";
import { objectToString } from "@/lib/ai/objectToString.ts";
import { formatDate } from "@/lib/date.ts";

export const formatToString = (
  value: unknown,
  numberSuffix = ""
): string | null => {
  if (value instanceof Date) {
    return formatDate(value);
  }
  if (value === undefined || value === null || value === "") {
    return null;
  }
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return null;
    }
    if (value.every((entry) => typeof entry === "number")) {
      return `${value.length} ${numberSuffix}`;
    }
    return value.filter((entry) => entry !== "").join(", ");
  }
  return String(value);
};

function toSafeDate(value?: Date | string | null): Date | undefined {
  if (!value) {
    return;
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function formatMonthYear(value?: Date | null): string {
  const date = toSafeDate(value);
  return date ? format(date, "MMMM, yyyy") : "";
}

export function formatYear(value?: Date | null): string {
  const date = toSafeDate(value);
  return date ? `${date.getFullYear()}` : "";
}

export function dateRange(
  start?: Date | null,
  end?: Date | null,
  isCurrent?: boolean,
  yearOnly = false
): string {
  const fmt = yearOnly ? formatYear : formatMonthYear;
  const s = fmt(start);
  const e = isCurrent ? "Present" : fmt(end);
  if (s && e) {
    return `${s} - ${e}`;
  }
  return s || e;
}

const PROTOCOL_REGEX = /^https?:\/\//u;
export function stripProtocol(url: string) {
  return url.replace(PROTOCOL_REGEX, "");
}

// biome-ignore lint/style/useNamedCaptureGroup: wrapper group only enforces the alternation; a name would be misleading
const OTHER_LABEL = /^(other|others)$/iu;

export const toSkillList = (value?: string | null): string[] =>
  (value ?? "")
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);

export const resolveSkillGroups = (data: TResumeFormData): TSkillGroupDto[] => {
  const { skillGroups } = data;
  if (!skillGroups) {
    return [];
  }

  const filled = skillGroups.filter(
    (group) => group.keywords.trim().length > 0
  );
  const isOther = (group: TSkillGroupDto) =>
    OTHER_LABEL.test(group.label.trim());
  const [only] = filled;
  if (filled.length === 0) {
    return [];
  }
  if (filled.length === 1) {
    return [{ ...only, label: isOther(only) ? "" : only.label.trim() }];
  }
  return [...filled.filter((g) => !isOther(g)), ...filled.filter(isOther)].map(
    (group) => ({
      ...group,
      label: group.label.trim(),
    })
  );
};

export const resumeToText = (content?: TResumeContent | null): string => {
  if (!content) {
    return "";
  }
  return objectToString(content, {
    omit: ["id"],
    omitPaths: ["references"],
    bulletKeys: ["responsibilities", "coursework"],
  });
};
