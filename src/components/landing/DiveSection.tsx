import type { IScreenshot } from "@/components/landing/ScreenshotFrame.tsx";
import { ScreenshotFrame } from "@/components/landing/ScreenshotFrame.tsx";

interface IDive {
  readonly features: readonly string[];
  readonly image: IScreenshot;
  readonly subtitle: string;
  readonly title: string;
}

interface IDiveSectionProps {
  readonly dive: IDive;
  readonly index: number;
  readonly last?: boolean;
}

export const DiveSection = ({
  dive,
  index,
  last = false,
}: Readonly<IDiveSectionProps>) => (
  <section
    className={`border-border/50 scroll-mt-14 py-16 md:py-20 ${last ? "" : "border-b"}`}
    id={index === 0 ? "dives" : undefined}
  >
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="mx-auto max-w-3xl text-center">
        <h2 className="font-heading text-lg font-semibold tracking-tight text-balance sm:text-2xl lg:text-3xl">
          {dive.title}
        </h2>
        <p className="text-primary mt-2 text-center font-bold">
          {dive.subtitle}
        </p>
      </div>

      <ul className="mx-auto mt-8 grid max-w-3xl gap-x-8 gap-y-4 sm:grid-cols-2">
        {dive.features.map((feature) => (
          <li
            className="border-border/70 border-t pt-2 text-left text-sm leading-relaxed text-pretty"
            key={feature}
          >
            {feature}
          </li>
        ))}
      </ul>

      <div className="mx-auto mt-10 max-w-5xl">
        <ScreenshotFrame screenshot={dive.image} />
      </div>
    </div>
  </section>
);
