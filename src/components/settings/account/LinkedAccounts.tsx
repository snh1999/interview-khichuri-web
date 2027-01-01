import { useListAccounts } from "@/api/auth";
import { AppErrorSuspense } from "@/components/common/boundary/AppErrorSuspense.tsx";
import { SkeletonCard } from "@/components/common/boundary/SkeletonCard.tsx";
import { AccountCard } from "@/components/settings/account/AccountCard.tsx";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.tsx";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import type { TOauthProviders } from "@/lib/auth/auth.helpers.tsx";
import { SUPPORTED_OAUTH_PROVIDERS } from "@/lib/auth/auth.helpers.tsx";

export const AccountsTab = () => (
  <AppErrorSuspense fallback={AccountSkeleton}>
    <LinkedAccounts />
  </AppErrorSuspense>
);
const LinkedAccounts = () => {
  const { data: accounts, isPending } = useListAccounts();

  if (isPending || !accounts) {
    return <Spinner />;
  }

  const disableUnlink = accounts.length === 1;
  const nonCredentialAccounts = accounts.filter(
    (account) => account.providerId !== "credential"
  );
  const hideOtherAccounts =
    SUPPORTED_OAUTH_PROVIDERS.length === nonCredentialAccounts.length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Linked Accounts</CardTitle>
      </CardHeader>
      <CardContent>
        {nonCredentialAccounts.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No linked accounts</EmptyTitle>
              <EmptyDescription>
                Link an account to sign in without a password.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="space-y-3">
            {nonCredentialAccounts.map((account) => (
              <AccountCard
                account={account}
                disableUnlink={disableUnlink}
                key={account.id}
                provider={account.providerId as TOauthProviders}
              />
            ))}
          </div>
        )}
      </CardContent>

      <CardHeader>
        <CardTitle>Link Other Accounts</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {hideOtherAccounts ? null : (
          <div className="grid gap-3">
            {SUPPORTED_OAUTH_PROVIDERS.filter(
              (provider) =>
                !nonCredentialAccounts.some(
                  (acc) => acc.providerId === provider
                )
            ).map((provider) => (
              <AccountCard key={provider} provider={provider} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const AccountSkeleton = () => (
  <SkeletonCard noFooter>
    <Skeleton className="h-20 w-full" />
    <Skeleton className="h-20 w-full" />
    <Skeleton className="h-20 w-full" />
  </SkeletonCard>
);
