import { BowlFoodIcon } from "@phosphor-icons/react";
import { Link } from "react-router";
import { FOOTER } from "@/components/landing/landing.copy.ts";

export const FooterSection = () => (
  <footer className="border-border/50 bg-muted/20 border-t py-12">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="flex flex-col gap-10 md:flex-row md:justify-between">
        <div className="max-w-xs">
          <Link className="flex items-center gap-2" to="/">
            <span className="bg-primary/10 text-primary inline-flex h-7 w-7 items-center justify-center rounded-md">
              <BowlFoodIcon className="h-3.5 w-3.5" weight="fill" />
            </span>
            <span className="font-heading text-sm font-semibold tracking-tight">
              Interview Khichuri
            </span>
          </Link>
          <p className="text-muted-foreground mt-3 text-xs leading-relaxed">
            {FOOTER.tagline}
          </p>
        </div>

        <div className="flex flex-wrap gap-10 sm:gap-16">
          {FOOTER.columns.map((column) => (
            <div key={column.heading}>
              <h3 className="text-xxs font-mono tracking-widest uppercase">
                {column.heading}
              </h3>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <a
                      className="text-muted-foreground hover:text-foreground text-xs transition-colors"
                      href={link.href}
                      rel={link.external ? "noreferrer" : undefined}
                      target={link.external ? "_blank" : undefined}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-border/50 mt-10 border-t pt-6">
        <p className="text-muted-foreground text-xs">
          Built by{" "}
          <a
            className="text-foreground underline-offset-4 hover:underline"
            href="https://github.com/snh1999"
            rel="noreferrer"
            target="_blank"
          >
            snh1999
          </a>
          . Open source, MIT licensed.
        </p>
      </div>
    </div>
  </footer>
);
