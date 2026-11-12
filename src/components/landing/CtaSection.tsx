import { ArrowRightIcon } from "@phosphor-icons/react";
import { Link } from "react-router";
import { CTA } from "@/components/landing/landing.copy.ts";
import { SectionHeader } from "@/components/landing/SectionHeader.tsx";
import { Button } from "@/components/ui/button.tsx";

export const CtaSection = () => (
  <section className="py-16 md:py-24">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <SectionHeader sub={CTA.sub} title={CTA.heading}>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button
            nativeButton={false}
            render={
              <Link to={CTA.primary.href}>
                {CTA.primary.label}
                <ArrowRightIcon className="ml-1" weight="bold" />
              </Link>
            }
            size="lg"
          />
          <Button
            nativeButton={false}
            render={<Link to={CTA.secondary.href}>{CTA.secondary.label}</Link>}
            size="lg"
            variant="outline"
          />
        </div>
      </SectionHeader>
    </div>
  </section>
);
