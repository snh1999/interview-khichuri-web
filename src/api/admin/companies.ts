/** biome-ignore-all lint/style/useNamingConvention: API field names are snake_case */
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/api";
import { api } from "@/lib/api-client";

export const COMPANY_PROVIDERS = [
  "greenhouse",
  "lever",
  "ashby",
  "scrape",
  "json",
] as const;

export type TCompanyProvider = (typeof COMPANY_PROVIDERS)[number];

export type TCrawlFailureKind =
  | "js_rendered"
  | "no_candidates"
  | "ai_unavailable"
  | "blocked"
  | "close_guard"
  | "fetch_failed";

/** What the admin can do about each crawl failure, shown beside the error. */
export const CRAWL_FAILURE_HINTS: Record<TCrawlFailureKind, string> = {
  js_rendered: "Set an API URL.",
  no_candidates:
    "Check the career page URL, or set an allowed host if jobs live elsewhere.",
  ai_unavailable: "Add or unpause the owner admin's AI key.",
  blocked: "Site blocks bots; retry later or use an ATS/API source.",
  close_guard:
    "Too many jobs would close; review, then force a crawl to confirm.",
  fetch_failed:
    "Read the error message. Retried every 6h; deterministic errors (for example more than 500 new jobs) repeat until the source changes.",
};

export const crawlFailureHint = (
  kind?: TCrawlFailureKind | null
): string | null => (kind ? (CRAWL_FAILURE_HINTS[kind] ?? null) : null);

export const COMPANY_PROVIDER_OPTIONS = [
  { value: "none", label: "Unconfigured" },
  ...COMPANY_PROVIDERS.map((value) => ({ value, label: value })),
] as const;

/** Dotted paths into one JSON row; mirrors the API's mapping schema. */
export interface IApiMapping {
  listPath?: string;
  idField?: string;
  urlField?: string;
  urlTemplate?: string;
  titleField: string;
  locationField?: string;
  descriptionField?: string;
  descriptionTemplate?: string;
  skipFirst?: number;
  pageParam?: string;
  maxPages?: number;
}

export interface IApiPreviewJob {
  externalId: string | null;
  url: string;
  title: string;
  location: string | null;
  description: string | null;
}

export interface IApiPreview {
  mapping: IApiMapping;
  sampleJobs: IApiPreviewJob[];
  problems: { field: string; reason: string }[];
}

export interface IAdminCompany {
  id: number;
  name: string;
  aliases?: string[] | null;
  links?: { type: string; url: string }[] | null;
  careerPageUrl?: string | null;
  researchDossier?: unknown;
  provider?: TCompanyProvider | null;
  enabled?: boolean;
  atsBoardId?: string | null;
  allowedHost?: string | null;
  apiUrl?: string | null;
  apiMapping?: IApiMapping | null;
  feed?: unknown;
  hash?: string | null;
  crawledAt?: string | null;
  crawlError?: string | null;
  failureKind?: TCrawlFailureKind | null;
  pageKind?: "spa" | "static" | null;
  createdAt?: string;
  updatedAt?: string;
}

const ATS_BOARD_ID_PATTERN = /^[a-zA-Z0-9_-]+$/u;

/** Why a manual crawl cannot start, or null when the source is configured. */
export const sourceProblem = (company: IAdminCompany): string | null => {
  if (!company.provider) {
    return "Set a provider before crawling";
  }
  if (company.provider === "scrape") {
    return company.careerPageUrl?.trim()
      ? null
      : "Add a career page URL before crawling";
  }
  if (company.provider === "json") {
    return company.apiUrl && company.apiMapping
      ? null
      : "Set an API source before crawling";
  }
  return ATS_BOARD_ID_PATTERN.test(company.atsBoardId ?? "")
    ? null
    : "Add a valid ATS board id before crawling";
};

export interface IAdminCompanyQuery {
  name?: string;
  page?: number;
  limit?: number;
}

export interface ICompanyInput {
  name: string;
  aliases?: string[];
  links?: { type: string; url: string }[];
  careerPageUrl?: string | null;
  researchDossier?: unknown;
  provider?: TCompanyProvider | null;
  enabled?: boolean;
  atsBoardId?: string | null;
  allowedHost?: string | null;
}

export interface IUpdateCompanyInput extends Partial<ICompanyInput> {
  id: number;
}

export interface IAdminJob {
  id: string;
  title: string;
  companyName: string;
  location: string | null;
  url: string | null;
  state: string;
  provider?: string | null;
  missedCrawls?: number;
  stateChangedAt?: string | null;
  crawlError?: string | null;
  createdAt?: string;
}

export interface IAdminJobsQuery {
  q?: string;
  page?: number;
  limit?: number;
  sort?: string;
  state?: string;
  provider?: string;
  companyId?: number;
}

export interface IAdminJobsResponse {
  items: IAdminJob[];
  total: number;
}

export interface IAiStatus {
  enabled: boolean;
  pausedUntil: string | null;
}

const companyPath = (query: IAdminCompanyQuery = {}) => {
  const params = new URLSearchParams();
  if (query.name) {
    params.set("name", query.name);
  }
  if (query.page !== undefined) {
    params.set("page", String(query.page));
  }
  if (query.limit !== undefined) {
    params.set("limit", String(query.limit));
  }
  const search = params.toString();
  return search ? `/company?${search}` : "/company";
};

export const useAdminCompanies = (query: IAdminCompanyQuery = {}) =>
  useQuery({
    queryKey: queryKeys.admin.companies(query as Record<string, unknown>),
    queryFn: async () => await api.get<IAdminCompany[]>(companyPath(query)),
    placeholderData: keepPreviousData,
    throwOnError: true,
  });

export const useCreateCompany = () =>
  useMutation({
    mutationFn: async (data: ICompanyInput) =>
      await api.post<IAdminCompany>("/company", data),
    meta: {
      invalidates: [queryKeys.admin.companies(), queryKeys.lookups.companies],
    },
  });

export const useUpdateCompany = () =>
  useMutation({
    mutationFn: async ({ id, ...data }: IUpdateCompanyInput) =>
      await api.patch<IAdminCompany>(`/company/${id}`, data),
    meta: {
      invalidates: ({ id }: IUpdateCompanyInput) => [
        queryKeys.admin.companies(),
        queryKeys.lookups.companies,
        queryKeys.lookups.company(id),
      ],
    },
  });

export const useDeleteCompany = () =>
  useMutation({
    mutationFn: async (id: number) => await api.delete<void>(`/company/${id}`),
    meta: {
      invalidates: (id: number) => [
        queryKeys.admin.companies(),
        queryKeys.lookups.companies,
        queryKeys.lookups.company(id),
      ],
    },
  });

export const useCrawlCompany = () =>
  useMutation({
    mutationFn: async (id: number) =>
      await api.post<void>(`/company/${id}/crawl?force=1`),
    meta: {
      invalidates: [
        queryKeys.admin.companies(),
        queryKeys.admin.failedJobs,
        queryKeys.admin.jobs(),
        queryKeys.jobs.all,
      ],
    },
  });

export const usePreviewApiSource = () =>
  useMutation({
    mutationFn: async ({
      id,
      ...data
    }: {
      id: number;
      apiUrl: string;
      apiMapping?: IApiMapping;
    }) => await api.post<IApiPreview>(`/company/${id}/api-preview`, data),
  });

export const useSaveApiSource = () =>
  useMutation({
    mutationFn: async ({
      id,
      ...data
    }: {
      id: number;
      apiUrl: string;
      apiMapping: IApiMapping;
    }) => await api.put<IAdminCompany>(`/company/${id}/api-source`, data),
    meta: {
      invalidates: ({ id }: { id: number }) => [
        queryKeys.admin.companies(),
        queryKeys.lookups.companies,
        queryKeys.lookups.company(id),
      ],
    },
  });

export const useAdminJobs = (query: IAdminJobsQuery = {}) =>
  useQuery({
    queryKey: queryKeys.admin.jobs(query as Record<string, unknown>),
    queryFn: async () => {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== "") {
          params.set(key, String(value));
        }
      }
      const search = params.toString();
      return await api.get<IAdminJobsResponse>(
        search ? `/jobs/admin?${search}` : "/jobs/admin"
      );
    },
    placeholderData: keepPreviousData,
    throwOnError: true,
  });

export const useFailedJobs = () =>
  useQuery({
    queryKey: queryKeys.admin.failedJobs,
    queryFn: async () => await api.get<IAdminJob[]>("/jobs/admin/failed"),
    throwOnError: true,
  });

export const useAdminUpdateJob = () =>
  useMutation({
    mutationFn: async ({
      id,
      ...data
    }: { id: string } & Record<string, unknown>) =>
      await api.patch<IAdminJob>(`/jobs/admin/${id}`, data),
    meta: {
      invalidates: ({ id }: { id: string }) => [
        queryKeys.admin.failedJobs,
        queryKeys.admin.jobs(),
        queryKeys.jobs.all,
        queryKeys.jobs.detail(id),
      ],
    },
  });

export const useDeleteAdminJob = () =>
  useMutation({
    mutationFn: async (id: string) =>
      await api.delete<void>(`/jobs/admin/${id}`),
    meta: {
      invalidates: [
        queryKeys.admin.failedJobs,
        queryKeys.admin.jobs(),
        queryKeys.jobs.all,
      ],
    },
  });

export const useRetryFailedJob = () =>
  useMutation({
    mutationFn: async (id: string) =>
      await api.post<IAdminJob>(`/jobs/admin/${id}/retry`),
    meta: {
      invalidates: [
        queryKeys.admin.failedJobs,
        queryKeys.admin.jobs(),
        queryKeys.jobs.all,
      ],
    },
  });

export const useRetryFailedJobs = () =>
  useMutation({
    mutationFn: async () =>
      await api.post<{ count: number }>("/jobs/admin/retry-failed"),
    meta: {
      invalidates: [
        queryKeys.admin.failedJobs,
        queryKeys.admin.jobs(),
        queryKeys.jobs.all,
      ],
    },
  });

export const useSetJobDescription = () =>
  useMutation({
    mutationFn: async ({
      id,
      description,
    }: {
      id: string;
      description: string;
    }) =>
      await api.post<IAdminJob>(`/jobs/admin/${id}/description`, {
        description,
      }),
    meta: {
      invalidates: [
        queryKeys.admin.failedJobs,
        queryKeys.admin.jobs(),
        queryKeys.jobs.all,
      ],
    },
  });

export const useAdminAiStatus = () =>
  useQuery({
    queryKey: queryKeys.admin.aiStatus,
    queryFn: async () => await api.get<IAiStatus>("/jobs/admin/ai-status"),
    throwOnError: true,
  });
