import { BowlFoodIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { OauthSection } from "@/components/auth/OauthSection.tsx";
import { Background } from "@/components/common/Background.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.tsx";
import { Separator } from "@/components/ui/separator.tsx";

interface IProps {
  cardTitle: string;
  cardDescription: string;
  hideOauth?: boolean;
  hideFooter?: boolean;
  children?: ReactNode;
  footer?: ReactNode;
}

export const AuthLayout = ({
  cardTitle,
  cardDescription,
  hideOauth,
  hideFooter,
  children,
  footer,
}: Readonly<IProps>) => (
  <Background>
    <div className="mb-8 text-center">
      <div className="bg-primary/10 ring-primary/20 mb-4 inline-flex h-14 w-14 items-center justify-center rounded-xl ring-1">
        <BowlFoodIcon className="text-primary h-7 w-7" weight="fill" />
      </div>
      <h1 className="font-mono text-2xl font-semibold tracking-tight">
        Interview Khichuri
      </h1>
      <p className="text-muted-foreground mt-1 text-sm">
        Many in one interview preparation
      </p>
    </div>

    <Card className="px-3 py-6">
      {cardTitle || cardDescription ? (
        <CardHeader>
          <CardTitle className="text-lg">{cardTitle}</CardTitle>
          <CardDescription>{cardDescription}</CardDescription>
        </CardHeader>
      ) : null}

      {children ? <CardContent className="mt-2">{children}</CardContent> : null}

      {!hideOauth || footer ? (
        <CardFooter className="text-muted-foreground flex w-full flex-col gap-4 border-none text-center">
          {!hideOauth && (
            <>
              <div className="relative mb-6 w-full">
                <div className="absolute inset-0 flex items-center">
                  <Separator className="w-full" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card text-muted-foreground px-2">
                    Or continue with
                  </span>
                </div>
              </div>
              <OauthSection />
            </>
          )}
          {footer ? (
            <p className="text-muted-foreground text-center text-sm">
              {footer}
            </p>
          ) : null}
        </CardFooter>
      ) : null}
    </Card>

    {!hideFooter && (
      <p className="text-muted-foreground mt-6 text-center text-xs">
        By continuing, you agree to our Terms of Service and Privacy Policy.
      </p>
    )}
  </Background>
);
