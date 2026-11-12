import { BowlFoodIcon, BugDroidIcon, ListIcon } from "@phosphor-icons/react";
import { useCallback, useState } from "react";
import { Link } from "react-router";
import { LOGIN_PAGE, REGISTER_PAGE } from "@/app.constants.ts";
import { FeedbackDialog } from "@/components/feedback/FeedbackDialog.tsx";
import { NAV_ITEMS } from "@/components/landing/landing.copy.ts";
import { Button } from "@/components/ui/button.tsx";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible.tsx";
import { ThemePicker } from "../theme/ThemePicker";

const MobileNav = () => {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <Collapsible className="lg:hidden" onOpenChange={setOpen} open={open}>
      <CollapsibleTrigger
        render={
          <Button aria-label="Open navigation" size="icon-lg" variant="ghost">
            <ListIcon />
          </Button>
        }
      />
      <CollapsibleContent className="border-border/50 bg-background absolute inset-x-0 top-14 border-b">
        <nav className="mx-auto flex max-w-7xl flex-col px-4 py-2 sm:px-6">
          {NAV_ITEMS.map((item) => (
            <a
              className="text-muted-foreground hover:text-foreground border-border/50 border-b py-3 text-sm transition-colors"
              href={item.href}
              key={item.href}
              onClick={close}
            >
              {item.label}
            </a>
          ))}
          <Link
            className="text-muted-foreground hover:text-foreground border-border/50 border-b py-3 text-sm transition-colors"
            onClick={close}
            to={LOGIN_PAGE}
          >
            Log in
          </Link>
          <FeedbackDialog
            trigger={
              <Button
                className="text-muted-foreground hover:text-foreground mt-1 w-full justify-start"
                variant="ghost"
              >
                <BugDroidIcon />
                Send feedback
              </Button>
            }
          />
          <ThemePicker />
        </nav>
      </CollapsibleContent>
    </Collapsible>
  );
};

export const Navbar = () => (
  <header className="border-border/50 bg-background/80 sticky top-0 z-50 flex h-14 w-full items-center border-b backdrop-blur-md">
    <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
      <Link className="flex min-w-0 items-center gap-2" to="/">
        <span className="bg-primary/10 text-primary inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md">
          <BowlFoodIcon className="h-4 w-4" weight="fill" />
        </span>
        <span className="font-heading text-xs font-semibold tracking-tight whitespace-nowrap sm:text-sm">
          Interview Khichuri
        </span>
      </Link>

      <nav className="hidden items-center gap-6 lg:flex">
        {NAV_ITEMS.map((item) => (
          <a
            className="text-muted-foreground hover:text-foreground text-xs whitespace-nowrap transition-colors"
            href={item.href}
            key={item.href}
          >
            {item.label}
          </a>
        ))}
      </nav>

      <div className="flex shrink-0 items-center gap-2">
        <div className="hidden sm:inline-flex">
          <FeedbackDialog />
        </div>
        <ThemePicker />
        <Button
          className="hidden sm:inline-flex"
          nativeButton={false}
          render={<Link to={LOGIN_PAGE} />}
          size="lg"
          variant="ghost"
        >
          Log in
        </Button>
        <Button
          className="h-8 px-2.5 text-xs sm:h-9 sm:px-3.5 sm:text-sm"
          nativeButton={false}
          render={<Link to={REGISTER_PAGE} />}
          size="lg"
        >
          Start prepping
        </Button>
        <MobileNav />
      </div>
    </div>
  </header>
);
