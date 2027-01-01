import type { ReactNode } from "react";
import { Link } from "react-router";
import type { IJob } from "@/api/jobs";
import { FitCircle } from "@/components/jobs/FitCircle.tsx";
import type { StatusVariant } from "@/components/ui/custom/GutterCard.tsx";
import { GutterCard } from "@/components/ui/custom/GutterCard.tsx";
import { capitalizeFirst } from "@/lib/utils.ts";

interface IProps {
  job: IJob;
  companyTo?: string;
  header?: ReactNode;
  footer?: ReactNode;
  onClick?: () => void;
  to?: string;
  variant?: StatusVariant;
  fit?: number;
}

const salaryText = ({
  currency,
  salaryLower,
  salaryUpper,
}: Pick<IJob, "currency" | "salaryLower" | "salaryUpper">): string => {
  const lower = salaryLower ?? null;
  const upper = salaryUpper ?? null;
  if (lower === null && upper === null) {
    return "";
  }
  const prefix = currency ? `${currency} ` : "";
  return lower !== null && upper !== null
    ? `${prefix}${lower} – ${upper}`
    : `${prefix}${lower ?? upper}`;
};

/** Shared card shell for tracked and discovered jobs. */
export const JobCard = ({
  companyTo,
  job,
  header,
  footer,
  onClick,
  to,
  fit,
  variant = "default",
}: Readonly<IProps>) => {
  const {
    title,
    companyName,
    location,
    workType,
    salaryLower,
    salaryUpper,
    currency,
  } = job;
  const monogram = companyName.trim().charAt(0).toUpperCase() || "?";
  const salaryInfo = salaryText({ currency, salaryLower, salaryUpper });

  return (
    <GutterCard
      className="flex flex-col justify-between gap-2 p-3 pl-4"
      onClick={onClick}
      variant={variant}
    >
      <div className="flex items-center gap-3">
        {fit ? (
          <FitCircle score={fit} />
        ) : (
          <div className="bg-muted text-foreground/80 font-heading flex size-9 shrink-0 items-center justify-center rounded-md text-sm font-semibold">
            {monogram}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            {to ? (
              <Link
                className="text-foreground text-md line-clamp-2 leading-tight font-semibold hover:underline"
                to={to}
              >
                {title}
              </Link>
            ) : (
              <p className="text-foreground text-md truncate leading-tight font-semibold">
                {title}
              </p>
            )}
            {header}
          </div>

          <div className="flex justify-between">
            <p className="text-muted-foreground truncate text-xs">
              {companyTo ? (
                <Link className="hover:underline" to={companyTo}>
                  {companyName}
                </Link>
              ) : (
                companyName
              )}
              {workType ? ` - ${capitalizeFirst(workType)}` : ""}
              {location ? ` - ${location}` : ""}
            </p>
            {salaryInfo ? (
              <p className="text-primary text-xxs truncate">{salaryInfo}</p>
            ) : null}
          </div>
        </div>
      </div>
      {footer ? (
        <div className="flex items-center justify-between gap-3">{footer}</div>
      ) : null}
    </GutterCard>
  );
};
