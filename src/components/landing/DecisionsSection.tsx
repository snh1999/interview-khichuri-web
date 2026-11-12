import { CaretDownIcon } from "@phosphor-icons/react";
import { DECISIONS } from "@/components/landing/landing.copy.ts";
import { SectionHeader } from "@/components/landing/SectionHeader.tsx";

export const DecisionsSection = () => (
  <section
    className="border-border/50 bg-muted/20 scroll-mt-14 border-y py-16 md:py-20"
    id="decisions"
  >
    <div className="mx-auto max-w-4xl px-4 sm:px-6">
      <SectionHeader sub={DECISIONS.sub} title={DECISIONS.heading} />

      <div className="border-border/60 border-t">
        {DECISIONS.items.map((decision) => (
          <details
            className="group border-border/60 border-b"
            key={decision.question}
          >
            <summary className="hover:bg-accent/40 focus-visible:outline-ring flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-5 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden">
              <h3 className="font-heading text-md font-semibold text-balance">
                {decision.question}
              </h3>
              <CaretDownIcon
                aria-hidden="true"
                className="text-muted-foreground h-4 w-4 shrink-0 transition-transform group-open:rotate-180"
                weight="bold"
              />
            </summary>
            <p className="text-muted-foreground text-md px-4 pb-6 leading-relaxed text-pretty">
              {decision.answer}
            </p>
          </details>
        ))}
      </div>
    </div>
  </section>
);
