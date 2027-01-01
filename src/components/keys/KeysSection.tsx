import { ShieldCheckIcon } from "@phosphor-icons/react";
import type { IApiKey, TApiKeyProvider } from "@/api/keys";
import { PROVIDER_LABELS, useApiKeys } from "@/api/keys";
import { AppErrorSuspense } from "@/components/common/boundary/AppErrorSuspense.tsx";
import { ApiKeyCard } from "@/components/keys/ApiKeyCard.tsx";
import { KeysFormDialog } from "@/components/keys/KeysFormDialog.tsx";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.tsx";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty.tsx";
import { useAppStore } from "@/store/appStore.ts";

const groupKeysByProvider = (
  keys: IApiKey[]
): Map<TApiKeyProvider, IApiKey[]> => {
  const grouped = new Map<TApiKeyProvider, IApiKey[]>();
  for (const key of keys) {
    const existing = grouped.get(key.provider) ?? [];
    existing.push(key);
    grouped.set(key.provider, existing);
  }
  return grouped;
};

const KeysSection = () => (
  <AppErrorSuspense>
    <KeysCard />
  </AppErrorSuspense>
);

const KeysCard = () => {
  const { data: apiKeys } = useApiKeys();

  const grouped = apiKeys ? groupKeysByProvider(apiKeys) : new Map();
  const getIsActive = (type: TApiKeyProvider) => !grouped.get(type);

  const defaultAiProvider = useAppStore((state) => state.defaultAiProvider);

  return (
    <Card>
      <CardHeader>
        <CardTitle>API Keys</CardTitle>
        <CardDescription>
          Manage the AI provider API keys used across the app. Keys are
          encrypted with AES-256 and used only with your selected provider.
        </CardDescription>
        <CardAction>
          <KeysFormDialog getIsActive={getIsActive} />
        </CardAction>
      </CardHeader>
      <CardContent>
        {apiKeys && apiKeys.length > 0 ? (
          <div className="space-y-6">
            {Array.from(grouped.entries()).map(([provider, keys]) => (
              <div className="space-y-3" key={provider}>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-md flex gap-2 pt-3">
                    {PROVIDER_LABELS[provider as TApiKeyProvider]}
                    {defaultAiProvider?.provider === provider ? (
                      <>
                        <ShieldCheckIcon
                          aria-hidden="true"
                          className="text-signal-success"
                          weight="fill"
                        />
                        <span className="text-muted-foreground text-xs font-normal">
                          Default on this device
                        </span>
                      </>
                    ) : null}
                  </CardTitle>
                </div>

                {keys.map((key: IApiKey) => (
                  <ApiKeyCard
                    apiKey={key}
                    isPrimary={defaultAiProvider?.provider === provider}
                    key={key.id}
                  />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No API keys</EmptyTitle>
              <EmptyDescription>
                Add an API key to start using AI-powered features.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </CardContent>
    </Card>
  );
};

export default KeysSection;
