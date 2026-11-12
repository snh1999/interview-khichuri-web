import { useCallback, useState } from "react";
import type { IAdminJob } from "@/api/admin/companies";
import { AdminJobSheet } from "@/components/admin/AdminJobSheet.tsx";
import { DeleteJobButton } from "@/components/admin/DeleteJobButton.tsx";
import { Button } from "@/components/ui/button.tsx";

export const AdminJobRowActions = ({
  job,
}: Readonly<{ job: Pick<IAdminJob, "id"> }>) => {
  const [open, setOpen] = useState(false);
  const openSheet = useCallback(() => setOpen(true), []);

  return (
    <div className="flex items-center gap-2">
      <Button onClick={openSheet} size="sm" variant="outline">
        Inspect
      </Button>
      <DeleteJobButton job={job} />
      <AdminJobSheet jobId={job.id} onOpenChange={setOpen} open={open} />
    </div>
  );
};
