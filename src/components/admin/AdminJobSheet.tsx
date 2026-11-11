import { ArrowSquareOutIcon, PencilLineIcon } from "@phosphor-icons/react";
import { type ReactNode, useCallback, useState } from "react";
import type { IJobWithTopics } from "@/api/jobs";
import { useJobQuery } from "@/api/jobs";
import { DeleteJobButton } from "@/components/admin/DeleteJobButton.tsx";
import { MarkdownContent } from "@/components/common/MarkdownContent.tsx";
import { JobPostForm } from "@/components/jobs/JobPostForm.tsx";
import { useNavigateToJob } from "@/components/jobs/jobs.hooks.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useRolesMap, useTopicsMap } from "@/hooks/useLookupMap.ts";
import { formatDateTime } from "@/lib/date";

type TAdminJobDetail = IJobWithTopics & {
  crawlError?: string | null;
  missedCrawls?: number;
  provider?: string | null;
  stateChangedAt?: string | null;
};

interface IProps {
  jobId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-2">
    <h3 className="font-heading text-sm font-medium">{title}</h3>
    {children}
  </section>
);

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-start justify-between gap-4 text-xs">
    <span className="text-muted-foreground">{label}</span>
    <span className="max-w-[70%] text-right break-words">{children}</span>
  </div>
);

const salaryText = (job: TAdminJobDetail): string => {
  const { currency, salaryLower, salaryUpper } = job;
  const lower = salaryLower ?? null;
  const upper = salaryUpper ?? null;
  if (lower === null && upper === null) {
    return "—";
  }
  const prefix = currency ? `${currency} ` : "";
  if (lower !== null && upper !== null) {
    return `${prefix}${lower} – ${upper}`;
  }
  return `${prefix}${lower ?? upper}`;
};

const JobDetails = ({ job }: { job: TAdminJobDetail }) => {
  const rolesMap = useRolesMap();
  const topicsMap = useTopicsMap();
  const roleName = rolesMap.get(job.roleId ?? 0)?.name;

  return (
    <>
      <Section title="Details">
        <Field label="Company">{job.companyName}</Field>
        <Field label="Location">{job.location ?? "—"}</Field>
        <Field label="Role">{roleName ?? "—"}</Field>
        <Field label="Provider">{job.provider ?? "—"}</Field>
        <Field label="State">
          <Badge variant={job.state === "failed" ? "destructive" : "outline"}>
            {job.state ?? "—"}
          </Badge>
        </Field>
        <Field label="URL">
          {job.url ? (
            <a
              className="underline"
              href={job.url}
              rel="noopener noreferrer"
              target="_blank"
            >
              {job.url}
            </a>
          ) : (
            "—"
          )}
        </Field>
        <Field label="Work type">{job.workType ?? "—"}</Field>
        <Field label="Salary">{salaryText(job)}</Field>
        <Field label="Deadline">{formatDateTime(job.deadline) || "—"}</Field>
      </Section>

      <Section title="Topics">
        {job.topicIds.length ? (
          <div className="flex flex-wrap gap-1">
            {job.topicIds.map((id) => (
              <Badge key={id} variant="secondary">
                {topicsMap.get(id)?.name ?? id}
              </Badge>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-xs">No topics.</p>
        )}
      </Section>

      <Section title="Description">
        {job.description ? (
          <MarkdownContent content={job.description} />
        ) : (
          <p className="text-muted-foreground text-xs">No description.</p>
        )}
      </Section>

      <Section title="Crawl">
        <Field label="Missed crawls">{job.missedCrawls ?? 0}</Field>
        <Field label="Created">{formatDateTime(job.createdAt) || "—"}</Field>
        <Field label="Updated">{formatDateTime(job.updatedAt) || "—"}</Field>
        <Field label="State changed">
          {formatDateTime(job.stateChangedAt) || "—"}
        </Field>
      </Section>

      {job.track ? (
        <Section title="Tracking">
          <Field label="Status">{job.track.status}</Field>
          <Field label="Applied">
            {formatDateTime(job.track.appliedAt) || "—"}
          </Field>
          <Field label="Interview">
            {formatDateTime(job.track.interviewDate) || "—"}
          </Field>
          <Field label="Notes">{job.track.notes ?? "—"}</Field>
        </Section>
      ) : null}
    </>
  );
};

export const AdminJobSheet = ({ jobId, open, onOpenChange }: IProps) => {
  const { data, error, isPending } = useJobQuery(open ? jobId : null);
  const [editOpen, setEditOpen] = useState(false);
  const navigateToJob = useNavigateToJob(jobId ?? "");
  const job = data as TAdminJobDetail | undefined;
  const openEdit = useCallback(() => setEditOpen(true), []);
  const closeEdit = useCallback(() => setEditOpen(false), []);
  const closeSheet = useCallback(() => onOpenChange(false), [onOpenChange]);

  return (
    <>
      <Sheet onOpenChange={onOpenChange} open={open}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>{job?.title ?? "Job details"}</SheetTitle>
          </SheetHeader>

          <div className="flex flex-col gap-5 px-6 pb-6">
            {isPending ? <Spinner /> : null}
            {error ? (
              <p className="text-destructive text-xs">{error.message}</p>
            ) : null}
            {job ? <JobDetails job={job} /> : null}
          </div>

          {job ? (
            <div className="bg-background sticky bottom-0 flex flex-wrap gap-2 border-t px-6 py-4">
              <Button
                onClick={navigateToJob}
                size="sm"
                type="button"
                variant="outline"
              >
                <ArrowSquareOutIcon className="size-3" />
                View as
              </Button>
              <Button
                onClick={openEdit}
                size="sm"
                type="button"
                variant="outline"
              >
                <PencilLineIcon className="size-3" />
                Edit
              </Button>
              <DeleteJobButton job={job} onDeleted={closeSheet} />
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      {editOpen ? (
        <JobPostForm
          job={job}
          onOpenChange={setEditOpen}
          onSuccess={closeEdit}
          open={editOpen}
        />
      ) : null}
    </>
  );
};
