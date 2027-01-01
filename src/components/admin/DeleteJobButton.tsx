import { useCallback } from "react";
import type { IAdminJob } from "@/api/admin/companies";
import { useDeleteAdminJob } from "@/api/admin/companies";
import { MutationButton } from "@/components/ui/button/MutationButton.tsx";

export const DeleteJobButton = ({
  job,
  onDeleted,
}: Readonly<{ job: Pick<IAdminJob, "id">; onDeleted?: () => void }>) => {
  const { mutateAsync } = useDeleteAdminJob();
  const remove = useCallback(async () => {
    await mutateAsync(job.id);
    onDeleted?.();
  }, [job.id, mutateAsync, onDeleted]);

  return (
    <MutationButton
      actionLabel="Delete job"
      dialogDescription="Deleting a job is permanent. It may reappear on the next crawl if the company still lists it and the description still fails."
      dialogTitle="Delete job?"
      mutationFn={remove}
      requireConfirmation
      size="sm"
      variant="outline"
    >
      Delete
    </MutationButton>
  );
};
