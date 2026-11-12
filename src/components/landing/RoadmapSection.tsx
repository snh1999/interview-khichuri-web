import { ROADMAP } from "@/components/landing/landing.copy.ts";
import { SectionHeader } from "@/components/landing/SectionHeader.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.tsx";

// One monotonic ladder: solid (shipped) -> wash (usable) -> outline (queued) ->
// ghost (not started). Every label reads as a different rung.
const LABEL_VARIANTS: Record<
  string,
  "default" | "secondary" | "outline" | "ghost"
> = {
  alpha: "secondary",
  beta: "default",
  next: "outline",
  planned: "ghost",
};

export const RoadmapSection = () => (
  <section className="scroll-mt-14 py-16 md:py-20" id="roadmap">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <SectionHeader sub={ROADMAP.sub} title={ROADMAP.heading} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {ROADMAP.items.map((item) => (
          <Card className="h-full" key={item.title} size="sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-balance">
                <item.icon
                  className="text-muted-foreground h-4 w-4"
                  weight="duotone"
                />
                {item.title}
              </CardTitle>
              <CardAction>
                <Badge
                  className={
                    item.label.toLowerCase() === "planned"
                      ? "text-muted-foreground"
                      : undefined
                  }
                  variant={LABEL_VARIANTS[item.label.toLowerCase()]}
                >
                  {item.label}
                </Badge>
              </CardAction>
            </CardHeader>
            <CardContent>
              <CardDescription className="leading-relaxed">
                {item.description}
              </CardDescription>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  </section>
);
