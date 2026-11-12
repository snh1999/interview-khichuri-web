import type { ReactNode } from "react";

interface IProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export const PageHeader = ({ title, description, actions }: IProps) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
    <div className="min-w-0">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">
        {title}
      </h1>
      {description ? (
        <p className="text-muted-foreground mt-1 text-sm">{description}</p>
      ) : null}
    </div>
    {actions ? (
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    ) : null}
  </div>
);
