import { FEATURES } from "@/components/landing/landing.copy.ts";
import { SectionHeader } from "@/components/landing/SectionHeader.tsx";
import { Card } from "@/components/ui/card.tsx";

export const FeaturesGrid = () => (
  <section
    className="border-border/50 scroll-mt-14 border-y py-16 md:py-20"
    id="features"
  >
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <SectionHeader sub={FEATURES.sub} title={FEATURES.heading} />

      <div className="grid gap-4 md:grid-cols-3">
        {FEATURES.items.map((feature) => (
          <Card className="gap-4 p-6" key={feature.title}>
            <feature.icon className="text-primary h-5 w-5" weight="duotone" />
            <div>
              <h3 className="font-heading text-sm font-semibold text-balance">
                {feature.title}
              </h3>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed text-pretty">
                {feature.description}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  </section>
);
