import { ArrowRightIcon } from "@phosphor-icons/react";
import { Link } from "react-router";
import { HERO } from "@/components/landing/landing.copy.ts";
import { ScreenshotFrame } from "@/components/landing/ScreenshotFrame.tsx";
import { Button } from "@/components/ui/button.tsx";

export const HeroSection = () => (
  <section className="relative overflow-hidden pt-14 pb-16 md:pt-20 md:pb-20">
    <div className="relative mx-auto flex max-w-7xl flex-col items-center px-4 text-center sm:px-6">
      <h1 className="font-heading max-w-4xl text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl md:text-6xl">
        {HERO.headline.join(" ")}
      </h1>

      <p className="text-muted-foreground mx-auto mt-6 max-w-xl text-sm leading-relaxed text-pretty sm:text-base">
        {HERO.sub}
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button
          nativeButton={false}
          render={
            <Link to={HERO.ctaPrimary.href}>
              {HERO.ctaPrimary.label}
              <ArrowRightIcon className="ml-1" weight="bold" />
            </Link>
          }
          size="lg"
        />
        <Button
          nativeButton={false}
          render={
            <a href={HERO.ctaSecondary.href}>{HERO.ctaSecondary.label}</a>
          }
          size="lg"
          variant="outline"
        />
      </div>

      <ul className="text-muted-foreground mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs">
        {HERO.trust.map((item) => (
          <li className="border-border/70 border-l pl-3" key={item}>
            {item}
          </li>
        ))}
      </ul>
    </div>

    <div className="relative mx-auto mt-14 w-full max-w-6xl px-4 sm:px-6">
      <ScreenshotFrame priority screenshot={HERO.image} />
    </div>
  </section>
);
