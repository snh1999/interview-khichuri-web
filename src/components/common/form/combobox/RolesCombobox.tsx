import type { FieldValues } from "react-hook-form";
import type { ILookupEntry } from "@/api/lookups";
import { useCreateLookup, useRoles } from "@/api/lookups";
import { AppErrorSuspense } from "@/components/common/boundary/AppErrorSuspense";
import type { TComboboxProps } from "@/components/common/form/combobox/FormCombobox.tsx";
import { FormCombobox } from "@/components/common/form/combobox/FormCombobox.tsx";
import { Skeleton } from "@/components/ui/skeleton";
import { capitalizeFirst } from "@/lib/utils";

const comboboxFallback = () => <Skeleton className="h-7 w-full rounded-md" />;

export const RolesCombobox = <T extends FieldValues>(
  props: Readonly<TComboboxProps<T>>
) => (
  <AppErrorSuspense fallback={comboboxFallback}>
    <RolesComboboxContent {...props} />
  </AppErrorSuspense>
);

const RolesComboboxContent = <T extends FieldValues>({
  name,
  form,
  label = "Role",
  placeholder = "Select a role",
  ...rest
}: Readonly<TComboboxProps<T>>) => {
  const roles = useRoles();
  const createRole = useCreateLookup("roles");

  const handleCreateRole = async (roleName: string) => {
    const created = await createRole.mutateAsync({ name: roleName });
    form.setValue(name as never, created.id as never);
  };

  const optionMapping = (item: ILookupEntry) => ({
    label: capitalizeFirst(item.name),
    value: item.id,
  });

  return (
    <FormCombobox
      creatable
      data={roles.data}
      form={form}
      label={label}
      name={name}
      onCreateItem={handleCreateRole}
      placeholder={placeholder}
      toOption={optionMapping}
      {...rest}
    />
  );
};
