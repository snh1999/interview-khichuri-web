import { CAPABILITY_BAND } from "@/components/landing/landing.copy.ts";
import { ScreenshotFrame } from "@/components/landing/ScreenshotFrame.tsx";
import { SectionHeader } from "@/components/landing/SectionHeader.tsx";

export const CapabilityBand = () => (
  <section className="border-border/50 bg-muted/20 border-y py-16 md:py-20">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <SectionHeader
        sub={CAPABILITY_BAND.sub}
        title={CAPABILITY_BAND.heading}
      />

      <div className="grid gap-10 lg:grid-cols-2">
        {CAPABILITY_BAND.items.map((item) => (
          <div className="flex flex-col" key={item.title}>
            <ScreenshotFrame screenshot={item.image} />
            <div className="mt-4 text-center">
              <h3 className="font-heading flex items-center justify-center gap-2 text-sm font-semibold text-balance">
                <item.icon className="text-primary h-4 w-4" weight="duotone" />
                {item.title}
              </h3>
              <p className="text-muted-foreground mx-auto mt-1 text-sm leading-relaxed text-pretty">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);
