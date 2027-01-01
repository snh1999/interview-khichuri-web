import {
  ArrowSquareOutIcon,
  PencilLineIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useCallback, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import type { IAdminCompany } from "@/api/admin/companies";
import {
  crawlFailureHint,
  sourceProblem,
  useCrawlCompany,
} from "@/api/admin/companies";
import { JOBS_PAGE } from "@/app.constants.ts";
import { ApiSourceDialog } from "@/components/admin/ApiSourceDialog.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet.tsx";
import { formatDateTime } from "@/lib/date";

interface IProps {
  company: IAdminCompany | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (company: IAdminCompany) => void;
  onDelete: (company: IAdminCompany) => void;
}

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-2">
    <h3 className="font-heading text-sm font-medium">{title}</h3>
    {children}
  </section>
);

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-start justify-between gap-4 text-xs">
    <span className="text-muted-foreground">{label}</span>
    <span className="max-w-[70%] text-right break-words">{children}</span>
  </div>
);

const ExternalLink = ({ href }: { href: string }) => (
  <a
    className="inline-flex items-center gap-1 underline"
    href={href}
    rel="noopener noreferrer"
    target="_blank"
  >
    <span className="truncate">{href}</span>
    <ArrowSquareOutIcon className="size-3 shrink-0" />
  </a>
);

const pageKindLabel = (pageKind: IAdminCompany["pageKind"]): string => {
  if (pageKind === "spa") {
    return "SPA (JS-rendered)";
  }
  if (pageKind === "static") {
    return "Static";
  }
  return "Unknown";
};

const CompanySource = ({ company }: { company: IAdminCompany }) => (
  <Section title="Source">
    <Field label="Provider">
      {company.provider ? (
        <Badge className="capitalize" variant="secondary">
          {company.provider}
        </Badge>
      ) : (
        "—"
      )}
    </Field>
    <Field label="Enabled">{company.enabled ? "Yes" : "No"}</Field>
    <Field label="ATS board id">{company.atsBoardId || "—"}</Field>
    <Field label="API URL">
      {company.apiUrl ? <ExternalLink href={company.apiUrl} /> : "—"}
    </Field>
    <Field label="Page type">{pageKindLabel(company.pageKind)}</Field>
    <Field label="Career page">
      {company.careerPageUrl ? (
        <ExternalLink href={company.careerPageUrl} />
      ) : (
        "—"
      )}
    </Field>
  </Section>
);

const CompanyIdentity = ({ company }: { company: IAdminCompany }) => (
  <Section title="Identity">
    <Field label="Aliases">
      {company.aliases?.length ? company.aliases.join(", ") : "—"}
    </Field>
    <Field label="Links">
      {company.links?.length ? (
        <span className="flex flex-col items-end gap-1">
          {company.links.map((link) => (
            <ExternalLink href={link.url} key={`${link.type}:${link.url}`} />
          ))}
        </span>
      ) : (
        "—"
      )}
    </Field>
  </Section>
);

const CompanyCrawl = ({ company }: { company: IAdminCompany }) => {
  const hint = crawlFailureHint(company.failureKind);

  return (
    <Section title="Crawl">
      <Field label="Crawl error">
        {company.crawlError ? (
          <span className="flex flex-col items-end gap-1">
            <span>{company.crawlError}</span>
            {company.failureKind ? (
              <Badge className="capitalize" variant="outline">
                {company.failureKind.replaceAll("_", " ")}
              </Badge>
            ) : null}
            {hint ? (
              <span className="text-muted-foreground">{hint}</span>
            ) : null}
          </span>
        ) : (
          "—"
        )}
      </Field>
      <Field label="Crawled">{formatDateTime(company.crawledAt) || "—"}</Field>
      <Field label="Created">{formatDateTime(company.createdAt) || "—"}</Field>
      <Field label="Updated">{formatDateTime(company.updatedAt) || "—"}</Field>
    </Section>
  );
};

const CompanyDossier = ({ dossier }: { dossier: unknown }) => {
  if (!(dossier && typeof dossier === "object")) {
    return null;
  }

  return (
    <Section title="Research dossier">
      <pre className="bg-muted overflow-x-auto rounded-md p-3 text-xs">
        {JSON.stringify(dossier, null, 2)}
      </pre>
    </Section>
  );
};

export const AdminCompanySheet = ({
  company,
  open,
  onOpenChange,
  onEdit,
  onDelete,
}: IProps) => {
  const navigate = useNavigate();
  const { mutate: crawlCompany, isPending: isCrawling } = useCrawlCompany();
  const [apiSourceOpen, setApiSourceOpen] = useState(false);
  const problem = company ? sourceProblem(company) : null;

  const crawl = useCallback(() => {
    if (!company) {
      return;
    }
    const id = toast.loading(`Crawling ${company.name}…`);
    crawlCompany(company.id, {
      onSuccess: () =>
        toast.success(`Crawl finished for ${company.name}`, { id }),
      onError: () => toast.dismiss(id),
    });
  }, [company, crawlCompany]);

  const viewJobs = useCallback(() => {
    if (company) {
      navigate(`${JOBS_PAGE}?companyId=${company.id}&tab=discover`);
    }
  }, [company, navigate]);

  const edit = useCallback(() => {
    if (company) {
      onEdit(company);
    }
  }, [company, onEdit]);

  const remove = useCallback(() => {
    if (company) {
      onDelete(company);
    }
  }, [company, onDelete]);

  const openApiSource = useCallback(() => setApiSourceOpen(true), []);

  return (
    <Sheet onOpenChange={onOpenChange} open={open}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{company?.name ?? "Company details"}</SheetTitle>
        </SheetHeader>
        {company ? (
          <div className="flex flex-col gap-5 px-6 pb-6">
            <CompanySource company={company} />
            <CompanyIdentity company={company} />
            <CompanyCrawl company={company} />
            <CompanyDossier dossier={company.researchDossier} />
          </div>
        ) : null}
        {company ? (
          <div className="bg-background sticky bottom-0 flex flex-wrap items-center gap-2 border-t px-6 py-4">
            {problem ? (
              <p className="text-muted-foreground w-full text-xs">{problem}</p>
            ) : null}
            <Button onClick={edit} size="sm" type="button" variant="outline">
              <PencilLineIcon className="size-3" />
              Edit
            </Button>
            <Button
              disabled={isCrawling || Boolean(problem)}
              onClick={crawl}
              size="sm"
              type="button"
              variant="outline"
            >
              Crawl now
            </Button>
            <Button
              onClick={openApiSource}
              size="sm"
              type="button"
              variant="outline"
            >
              API source
            </Button>
            <Button
              onClick={viewJobs}
              size="sm"
              type="button"
              variant="outline"
            >
              View jobs
            </Button>
            <Button onClick={remove} size="sm" type="button" variant="outline">
              <TrashIcon className="size-3" />
              Delete
            </Button>
          </div>
        ) : null}
      </SheetContent>
      {company ? (
        <ApiSourceDialog
          company={company}
          onOpenChange={setApiSourceOpen}
          open={apiSourceOpen}
        />
      ) : null}
    </Sheet>
  );
};
