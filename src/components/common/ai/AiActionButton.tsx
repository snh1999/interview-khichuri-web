import { CheckIcon, CopySimpleIcon } from "@phosphor-icons/react";
import type { ComponentProps, ReactNode } from "react";
import { useState } from "react";
import type { To } from "react-router";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { SETTINGS_PAGE } from "@/app.constants.ts";
import { AiDialog } from "@/components/common/ai/AiDialog.tsx";
import { useAIProvider } from "@/components/common/ai/ai.hook.ts";
import { AppErrorSuspense } from "@/components/common/boundary/AppErrorSuspense";
import { SplitButton } from "@/components/ui/button/SplitButton";
import { ApiError } from "@/lib/api-client.ts";
import { copyText } from "@/lib/clipboard.ts";
import { useAppStore } from "@/store/appStore.ts";

interface IProps
  extends Omit<ComponentProps<typeof SplitButton>, "primary" | "items">,
    Omit<
      ComponentProps<typeof AiDialog>,
      "open" | "onOpenChange" | "onExecute" | "useSavedDefaults"
    > {
  execute: (
    provider: string,
    model?: string,
    instruction?: string
  ) => Promise<void> | void;
  executeLabel: string;
  copyPrompt?: string;
  icon?: ReactNode;
  disabled?: boolean;
  toastDescription?: string;
  toastSuccessMessage?: string;
  toastErrorMessage?: string;
  viewTarget?: To;
  hideTarget?: boolean;
}

const isActionableApiError = (error: unknown): error is ApiError => {
  if (!(error instanceof ApiError) || error.statusCode === 401) {
    return false;
  }
  return (
    (error.statusCode >= 400 && error.statusCode < 500) ||
    error.statusCode === 503 ||
    error.statusCode === 504
  );
};

const getErrorMessage = (error: unknown, fallback?: string): string => {
  if (isActionableApiError(error) && error.message.trim()) {
    return error.message;
  }
  return fallback ?? "Something went wrong. Please try again.";
};

export const AiActionButton = (props: Readonly<IProps>) => (
  <AppErrorSuspense>
    <AiActionButtonContent {...props} />
  </AppErrorSuspense>
);

const AiActionButtonContent = ({
  execute,
  title,
  description,
  executeLabel,
  isLoading = false,
  executeDisabled = false,
  disabled = false,
  showInstruction = false,
  copyPrompt,
  children,
  icon,
  toastDescription,
  toastSuccessMessage,
  toastErrorMessage,
  viewTarget,
  hideTarget,
  ...splitButtonProps
}: Readonly<IProps>) => {
  const { providers, initialProvider, initialModel } = useAIProvider();

  const skipAiDialog = useAppStore((state) => state.skipAiDialog);

  const [dialogOpen, setDialogOpen] = useState<"default" | boolean>(false);

  const location = useLocation();
  const navigate = useNavigate();

  const run = async (
    provider: string,
    model?: string,
    instruction?: string
  ) => {
    const id = toast.loading(toastDescription ?? `${executeLabel} with AI…`, {
      description: title,
    });
    try {
      await execute(provider, model, instruction);
      toast.success(toastSuccessMessage ?? "Done", {
        id,
        action: hideTarget
          ? null
          : {
              label: "View",
              onClick: () =>
                navigate(
                  viewTarget ?? `${location.pathname}${location.search}`
                ),
            },
      });
    } catch (error) {
      toast.error(getErrorMessage(error, toastErrorMessage), { id });
    }
  };

  const openDialog = () => setDialogOpen(true);

  const runDefault = () => {
    if (children) {
      setDialogOpen("default");
      return;
    }
    if (initialProvider) {
      run(initialProvider, initialModel.trim() || undefined);
    }
  };

  const handlePrimary = () => {
    if (skipAiDialog && initialProvider && !executeDisabled) {
      runDefault();
      return;
    }
    openDialog();
  };

  const handleDialogExecute = (
    provider: string,
    model?: string,
    instruction?: string
  ) => {
    setDialogOpen(false);
    run(provider, model, instruction);
  };

  const canRunDefault = Boolean(initialProvider) && !executeDisabled;

  return (
    <>
      <SplitButton
        {...splitButtonProps}
        dropdownProps={{
          className: "w-50",
          align: "end",
        }}
        items={[
          {
            label: "Open dialog",
            onClick: openDialog,
            disabled: isLoading || disabled,
            className: skipAiDialog ? "" : "bg-muted border",
            icon: skipAiDialog ? null : <CheckIcon />,
          },
          {
            label: children ? "Open with defaults" : "Continue with default",
            onClick: runDefault,
            disabled: isLoading || disabled || !canRunDefault,
            className: skipAiDialog ? "bg-muted border" : "",
            icon: skipAiDialog ? <CheckIcon /> : null,
          },
          ...(copyPrompt
            ? [
                {
                  label: "Copy prompt",
                  onClick: () => copyText(copyPrompt),
                  icon: <CopySimpleIcon />,
                },
              ]
            : []),
          ...(providers.length === 0
            ? [
                {
                  label: "Add API key in Settings",
                  onClick: () => navigate(SETTINGS_PAGE),
                },
              ]
            : []),
        ]}
        primary={{
          label: executeLabel,
          onClick: handlePrimary,
          disabled: isLoading || disabled,
          icon,
        }}
      />

      <AiDialog
        copyPrompt={copyPrompt}
        description={description}
        executeDisabled={executeDisabled}
        executeLabel={executeLabel}
        isLoading={isLoading}
        onExecute={handleDialogExecute}
        onOpenChange={setDialogOpen}
        open={Boolean(dialogOpen)}
        showInstruction={showInstruction}
        title={title}
        useSavedDefaults={dialogOpen === "default"}
      >
        {children}
      </AiDialog>
    </>
  );
};
