import { cn } from "cn";
import type { IJobWithTrack } from "@/api/jobs";
import { useFavoriteToggle } from "@/api/jobs";
import { FavoriteButton } from "@/components/common/FavoriteButton.tsx";
import {
  getDateInfo,
  JOB_STATUS_VARIANT,
  STATUS_LABEL,
} from "@/components/jobs/jobs.helpers";
import { useNavigateToJob } from "@/components/jobs/jobs.hooks";
import { JobCard } from "@/components/jobs/view/JobCard.tsx";
import { StatusBadge } from "@/components/ui/custom/StatusBadge.tsx";
import { isUrgent } from "@/lib/utils";

interface IProps {
  job: IJobWithTrack;
  fit?: number;
}
export const JobCardGrid = ({ job, fit }: Readonly<IProps>) => {
  const { track } = job;
  const urgent = track.interviewDate
    ? isUrgent(track.interviewDate)
    : !track.appliedAt && isUrgent(job.deadline);

  const variant = urgent ? "danger" : JOB_STATUS_VARIANT[track.status];

  const handleClick = useNavigateToJob(job.id);
  const handleToggleFavorite = useFavoriteToggle(job.id, !track.isFavorite);

  return (
    <JobCard
      fit={fit}
      footer={
        <>
          <p
            className={cn(
              "truncate text-xs",
              urgent ? "text-destructive" : "text-muted-foreground"
            )}
          >
            {getDateInfo(job)}
          </p>

          <StatusBadge
            label={STATUS_LABEL[track.status]}
            status={track.status}
          />
        </>
      }
      header={
        <FavoriteButton
          isFavorite={track.isFavorite}
          onToggle={handleToggleFavorite}
          size="icon-sm"
        />
      }
      job={job}
      onClick={handleClick}
      variant={variant}
    />
  );
};
