import { useCallback } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import type { TLookupSchema } from "@/api/lookups";
import { useBatchCreateLookups } from "@/api/lookups";

export const useResolveLookupField = <T extends FieldValues>(
  form: UseFormReturn<T>,
  schema: TLookupSchema
) => {
  const batchCreateLookup = useBatchCreateLookups(schema);

  return useCallback(
    async (
      idsName: Path<T>,
      namesName: Path<T>
    ): Promise<number[] | null | undefined> => {
      const existingIds = form.getValues(idsName) as
        | number[]
        | null
        | undefined;
      // biome-ignore lint/suspicious/noUnnecessaryConditions: getValues can return undefined at runtime
      const names: string[] = form.getValues(namesName) ?? [];

      if (names.length === 0) {
        return existingIds ?? undefined;
      }

      try {
        const ids = await batchCreateLookup.mutateAsync(names);
        const merged = [...new Set([...(existingIds ?? []), ...ids])];
        form.setValue(idsName, merged as never, { shouldDirty: true });
        form.setValue(namesName, [] as never);

        return merged;
      } catch {
        toast.error(
          `Failed to add ${names.join(", ")}. Please try editing later.`
        );
        // null tells the caller the names were not created; saving now would
        // drop them without saying so.
        return null;
      }
    },
    [form, batchCreateLookup]
  );
};
