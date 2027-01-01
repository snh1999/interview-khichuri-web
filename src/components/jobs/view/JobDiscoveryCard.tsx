import { ArrowSquareOutIcon, CheckIcon } from "@phosphor-icons/react";
import { generatePath } from "react-router";
import { toast } from "sonner";
import type { IJob } from "@/api/jobs";
import { useTrackedJobIds, useTrackJob } from "@/api/jobs";
import { COMPANY_DETAIL_PAGE, JOB_DETAIL_PAGE } from "@/app.constants.ts";
import { JobCard } from "@/components/jobs/view/JobCard.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useSession } from "@/lib/auth/auth-client.ts";
import { formatDate } from "@/lib/date";
import { isHttpUrl } from "@/lib/utils";

export const JobDiscoveryCard = ({
  job,
  fit,
}: Readonly<{ job: IJob; fit?: number }>) => {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";
  const trackJob = useTrackJob();
  const trackedJobIds = useTrackedJobIds();
  const isTracked = trackedJobIds.has(job.id) || trackJob.isSuccess;
  const companyPath = job.companyId
    ? generatePath(COMPANY_DETAIL_PAGE, { companyId: String(job.companyId) })
    : undefined;
  const jobPath = generatePath(JOB_DETAIL_PAGE, { jobId: job.id });

  const handleTrack = () =>
    trackJob.mutate(job.id, {
      onError: (error) =>
        toast.error(
          error instanceof Error ? error.message : "Failed to track job"
        ),
      onSuccess: () => toast.success("Started to track this job"),
    });

  return (
    <JobCard
      companyTo={companyPath}
      fit={fit}
      footer={
        <>
          <span className="text-muted-foreground shrink-0 text-xs">
            {formatDate(job.createdAt, "dd MMM, yyyy")}
          </span>
          {job.url && isHttpUrl(job.url) ? (
            <a
              className="text-muted-foreground inline-flex items-center gap-1 text-xs hover:underline"
              href={job.url}
              rel="noopener noreferrer"
              target="_blank"
            >
              View posting
              <ArrowSquareOutIcon className="size-3.5" />
            </a>
          ) : null}
        </>
      }
      header={
        isAdmin ? null : (
          <Button
            disabled={isTracked || trackJob.isPending}
            onClick={handleTrack}
            size="xs"
            variant="outline"
          >
            <CheckIcon className="size-3.5" weight="bold" />
            {isTracked ? "Tracked" : "Track"}
          </Button>
        )
      }
      job={job}
      to={jobPath}
    />
  );
};
