import { FormProvider } from "react-hook-form";
import { useGetResumes } from "@/api/resumes";
import { AppErrorSuspense } from "@/components/common/boundary/AppErrorSuspense";
import { SkeletonCard } from "@/components/common/boundary/SkeletonCard";
import { PageHeader } from "@/components/common/PageHeader.tsx";
import { getUseJobProfileForm } from "@/components/job-profile/profile.hooks.ts";
import { SaveBar } from "@/components/job-profile/SaveBar.tsx";
import { PortfolioListView } from "@/components/portfolio/PortfolioListView.tsx";
import { ATSReview } from "@/components/resume/ats/ATSReview.tsx";
import { ResumeCard } from "@/components/resume/job-profile/ResumeCard.tsx";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs.tsx";
import { useTabs } from "@/hooks/useTabs.ts";

export const ResumesPage = () => (
  <AppErrorSuspense errorPage fallback={ResumePageSkeleton}>
    <ResumePageContent />
  </AppErrorSuspense>
);

const ResumePageContent = () => {
  const { form, isSaving, onSubmit } = getUseJobProfileForm();
  const { data: resumes } = useGetResumes();
  const { currentTab, handleTabChange } = useTabs("resume");

  return (
    <Tabs className="w-full" onValueChange={handleTabChange} value={currentTab}>
      <PageHeader
        actions={
          <TabsList>
            <TabsTrigger value="resume">Resumes</TabsTrigger>
            <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
          </TabsList>
        }
        description="Manage your resumes and portfolio in one place."
        title="Resumes & Portfolio"
      />
      <TabsContent value="resume">
        <div className="space-y-6">
          <FormProvider {...form}>
            <form onSubmit={onSubmit}>
              <SaveBar isSaving={isSaving} />
              <ResumeCard />
            </form>
          </FormProvider>

          {resumes.length > 0 ? (
            <ATSReview />
          ) : (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>Add your first resume</EmptyTitle>
                <EmptyDescription>
                  An ATS review compares a resume with a job. Add a resume to
                  run one.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </div>
      </TabsContent>

      <TabsContent className="" value="portfolio">
        <PortfolioListView />
      </TabsContent>
    </Tabs>
  );
};

const ResumePageSkeleton = () => (
  <div className="w-full">
    <div className="mb-6 space-y-2">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-72" />
    </div>
    <div className="flex h-9 items-center gap-6 border-b px-4">
      <Skeleton className="h-3 w-14" />
      <Skeleton className="h-3 w-16" />
    </div>
    <div className="flex flex-col gap-6 pt-6">
      <SkeletonCard>
        <Skeleton className="h-40 w-full" />
      </SkeletonCard>
      <SkeletonCard>
        <Skeleton className="h-40 w-full" />
      </SkeletonCard>
    </div>
  </div>
);
