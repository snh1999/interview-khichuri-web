import type { ReactNode } from "react";

interface ISectionHeaderProps {
  readonly children?: ReactNode;
  readonly sub?: string;
  readonly title: string;
}

/**
 * The one section-header shape used across the landing page. Centered, no
 * kicker above the heading — the heading carries its own weight.
 */
export const SectionHeader = ({
  children,
  sub,
  title,
}: Readonly<ISectionHeaderProps>) => (
  <div className="mx-auto mb-10 text-center">
    <h2 className="font-heading text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
      {title}
    </h2>
    {sub ? (
      <p className="text-muted-foreground mt-3 text-sm leading-relaxed text-pretty">
        {sub}
      </p>
    ) : null}
    {children}
  </div>
);
