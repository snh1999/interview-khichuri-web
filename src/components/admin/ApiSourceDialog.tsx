/** biome-ignore-all lint/performance/noJsxPropsBind: mapping fields need their row key */
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import type {
  IAdminCompany,
  IApiMapping,
  IApiPreview,
} from "@/api/admin/companies";
import { usePreviewApiSource, useSaveApiSource } from "@/api/admin/companies";
import { Badge } from "@/components/ui/badge.tsx";
import { AsyncButton } from "@/components/ui/button/AsyncButton.tsx";
import { Button } from "@/components/ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { ApiError } from "@/lib/api-client";

type TMappingDraft = Record<string, string>;

const MAPPING_FIELDS: { key: string; label: string; placeholder?: string }[] = [
  { key: "listPath", label: "List path", placeholder: "data.jobs" },
  { key: "titleField", label: "Title field", placeholder: "role" },
  { key: "urlField", label: "URL field", placeholder: "link" },
  { key: "urlTemplate", label: "URL template", placeholder: "https://…/{id}" },
  { key: "idField", label: "Id field", placeholder: "id" },
  { key: "locationField", label: "Location field" },
  { key: "descriptionField", label: "Description field" },
  {
    key: "descriptionTemplate",
    label: "Description template",
    placeholder: "Apply at {url}",
  },
  { key: "skipFirst", label: "Skip first rows" },
  { key: "pageParam", label: "Page parameter" },
  { key: "maxPages", label: "Max pages" },
];

const NUMBER_FIELDS: Record<
  string,
  { label: string; max: number; min: number }
> = {
  skipFirst: { label: "Skip first rows", max: 1000, min: 0 },
  maxPages: { label: "Max pages", max: 50, min: 1 },
};

/** Identifies the inputs a preview belongs to; Save is only valid while it matches. */
const signatureOf = (apiUrl: string, draft: TMappingDraft): string =>
  JSON.stringify([apiUrl.trim(), draft]);

const toDraft = (mapping?: IApiMapping | null): TMappingDraft =>
  Object.fromEntries(
    MAPPING_FIELDS.map(({ key }) => [
      key,
      mapping?.[key as keyof IApiMapping] === undefined
        ? ""
        : String(mapping[key as keyof IApiMapping]),
    ])
  );

const toMapping = (draft: TMappingDraft): IApiMapping => {
  const mapping: Record<string, string | number> = {};
  for (const { key } of MAPPING_FIELDS) {
    const value = draft[key]?.trim();
    if (!value) {
      continue;
    }
    const bound = NUMBER_FIELDS[key];
    if (bound) {
      // Mirror the API bounds so a bad number fails here, not as a zod dump.
      const parsed = Number(value);
      if (
        !Number.isInteger(parsed) ||
        parsed < bound.min ||
        parsed > bound.max
      ) {
        throw new Error(
          `${bound.label} must be a whole number from ${bound.min} to ${bound.max}`
        );
      }
      mapping[key] = parsed;
    } else {
      mapping[key] = value;
    }
  }
  if (!mapping.titleField) {
    throw new Error("Title field is required");
  }
  return mapping as unknown as IApiMapping;
};

interface IProps {
  company: IAdminCompany;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ApiSourceDialog = ({ company, open, onOpenChange }: IProps) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogContent className="sm:max-w-2xl">
      <ApiSourceForm
        company={company}
        key={company.id}
        onOpenChange={onOpenChange}
      />
    </DialogContent>
  </Dialog>
);

const ApiSourceForm = ({
  company,
  onOpenChange,
}: Readonly<{
  company: IAdminCompany;
  onOpenChange: (open: boolean) => void;
}>) => {
  const [apiUrl, setApiUrl] = useState(company.apiUrl ?? "");
  const [draft, setDraft] = useState<TMappingDraft>(() =>
    toDraft(company.apiMapping)
  );
  const [preview, setPreview] = useState<IApiPreview | null>(null);
  const [previewedFor, setPreviewedFor] = useState<string | null>(null);
  const [problems, setProblems] = useState<IApiPreview["problems"]>([]);
  const [error, setError] = useState<string | null>(null);
  const previewRequest = useRef(0);
  const { mutate: previewSource, isPending: isPreviewing } =
    usePreviewApiSource();
  const { mutate: saveSource, isPending: isSaving } = useSaveApiSource();
  const hasDraft = Object.values(draft).some((value) => value.trim() !== "");
  // Editing the URL or mapping after a preview makes its sample jobs stale.
  const shownPreview =
    preview && previewedFor === signatureOf(apiUrl, draft) ? preview : null;

  const runPreview = useCallback(() => {
    const request = previewRequest.current + 1;
    previewRequest.current = request;
    setError(null);
    setPreview(null);
    setPreviewedFor(null);
    setProblems([]);

    // A saved or hand-typed mapping is used as-is: asking AI again would
    // replace a working mapping with a proposal.
    let mapping: IApiMapping | undefined;
    if (hasDraft) {
      try {
        mapping = toMapping(draft);
      } catch (mappingError) {
        setError((mappingError as Error).message);
        return;
      }
    }

    previewSource(
      {
        id: company.id,
        apiUrl: apiUrl.trim(),
        ...(mapping && { apiMapping: mapping }),
      },
      {
        onSuccess: (result) => {
          if (previewRequest.current !== request) {
            return;
          }
          const nextDraft = toDraft(result.mapping);
          setPreview(result);
          setProblems(result.problems);
          setDraft(nextDraft);
          setPreviewedFor(signatureOf(apiUrl, nextDraft));
        },
        onError: (previewError) => {
          if (previewRequest.current !== request) {
            return;
          }
          setError(previewError.message);
          // A rejected mapping still carries the per-field reasons.
          if (previewError instanceof ApiError) {
            const details = previewError.details as {
              problems?: IApiPreview["problems"];
            } | null;
            setProblems(details?.problems ?? []);
          }
        },
      }
    );
  }, [apiUrl, company.id, draft, hasDraft, previewSource]);

  const save = useCallback(() => {
    setError(null);
    let mapping: IApiMapping;
    try {
      mapping = toMapping(draft);
    } catch (mappingError) {
      setError((mappingError as Error).message);
      return;
    }

    saveSource(
      { apiUrl: apiUrl.trim(), apiMapping: mapping, id: company.id },
      {
        onError: (saveError) => setError(saveError.message),
        onSuccess: () => {
          onOpenChange(false);
          toast.success(
            "API source saved. Jobs that moved to a new URL close after two missed crawls."
          );
        },
      }
    );
  }, [apiUrl, company.id, draft, onOpenChange, saveSource]);

  const setField = (key: string, value: string) =>
    setDraft((current) => ({ ...current, [key]: value }));

  return (
    <div className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>API source — {company.name}</DialogTitle>
      </DialogHeader>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="api-url">API URL</Label>
        <Input
          disabled={isPreviewing}
          id="api-url"
          onChange={(event) => setApiUrl(event.target.value)}
          placeholder="https://acme.test/api/jobs"
          value={apiUrl}
        />
        <p className="text-muted-foreground text-xs">
          Open DevTools → Network → Fetch/XHR, reload the career page and pick
          the request that returns the jobs.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {MAPPING_FIELDS.map(({ key, label, placeholder }) => (
          <div className="flex flex-col gap-1" key={key}>
            <Label htmlFor={`mapping-${key}`}>{label}</Label>
            <Input
              disabled={isPreviewing}
              id={`mapping-${key}`}
              onChange={(event) => setField(key, event.target.value)}
              placeholder={placeholder}
              value={draft[key] ?? ""}
            />
          </div>
        ))}
      </div>

      <p className="text-muted-foreground text-xs">
        Leave the mapping empty to have AI propose one. If AI is unavailable,
        fill it in by hand and preview again.
      </p>

      <div className="flex gap-2">
        <AsyncButton
          disabled={!apiUrl.trim()}
          isLoading={isPreviewing}
          onClick={runPreview}
          type="button"
          variant="outline"
        >
          Preview
        </AsyncButton>
        <Button disabled={!shownPreview} onClick={save} size="sm" type="button">
          {isSaving ? "Saving…" : "Save source"}
        </Button>
      </div>

      {error ? <p className="text-destructive text-xs">{error}</p> : null}

      {problems.length ? (
        <div className="flex flex-col gap-1">
          <h3 className="font-heading text-sm font-medium">Problems</h3>
          {problems.map((problem) => (
            <p className="text-xs" key={`${problem.field}:${problem.reason}`}>
              <Badge variant="outline">{problem.field}</Badge> {problem.reason}
            </p>
          ))}
        </div>
      ) : null}

      {shownPreview ? (
        <div className="flex flex-col gap-2">
          <h3 className="font-heading text-sm font-medium">
            Sample jobs ({shownPreview.sampleJobs.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 pr-3 font-medium">Title</th>
                  <th className="py-1 pr-3 font-medium">Location</th>
                  <th className="py-1 font-medium">URL</th>
                </tr>
              </thead>
              <tbody>
                {shownPreview.sampleJobs.map((job) => (
                  <tr className="border-t" key={job.url}>
                    <td className="py-1 pr-3">{job.title}</td>
                    <td className="py-1 pr-3">{job.location ?? "—"}</td>
                    <td className="max-w-56 truncate py-1">
                      <a
                        className="underline"
                        href={job.url}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {job.url}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <DialogFooter>
        <Button
          onClick={() => onOpenChange(false)}
          type="button"
          variant="ghost"
        >
          Close
        </Button>
      </DialogFooter>
    </div>
  );
};
