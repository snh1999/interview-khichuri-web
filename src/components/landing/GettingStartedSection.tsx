import { GETTING_STARTED } from "@/components/landing/landing.copy.ts";
import { SectionHeader } from "@/components/landing/SectionHeader.tsx";

export const GettingStartedSection = () => (
  <section
    className="border-border/50 bg-muted/20 scroll-mt-14 border-y py-16 md:py-20"
    id="setup"
  >
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <SectionHeader
        sub={GETTING_STARTED.sub}
        title={GETTING_STARTED.heading}
      />

      <ol className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-3">
        {GETTING_STARTED.steps.map((step) => (
          <li className="border-border/70 border-t pt-4" key={step.title}>
            <h3 className="font-heading text-sm font-semibold text-balance">
              {step.title}
            </h3>
            <p className="text-muted-foreground mt-2 text-xs leading-relaxed text-pretty">
              {step.description}
            </p>
          </li>
        ))}
      </ol>
    </div>
  </section>
);
