import {
  ArrowsInLineVerticalIcon,
  ArrowsOutLineVerticalIcon,
  DotsThreeVerticalIcon,
  EyeIcon,
  EyeSlashIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import type { ChangeEvent } from "react";
import { useCallback, useMemo, useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { z } from "zod";
import { useJobQuery } from "@/api/jobs";
import type { IPrepSession } from "@/api/sessions";
import { useGenerateQuestions, useQuestions } from "@/api/sessions";
import { AiActionButton } from "@/components/common/ai/AiActionButton.tsx";
import { QuestionCard } from "@/components/prep-session/question/QuestionCard.tsx";
import { QuestionForm } from "@/components/prep-session/question/QuestionForm.tsx";
import { getSessionTopicIds } from "@/components/prep-session/session.helpers.ts";
import { Button } from "@/components/ui/button.tsx";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";
import { useTopicsMap } from "@/hooks/useLookupMap";
import { useStrictSafeAutoAnimate } from "@/hooks/useStrictSafeAutoAnimate";
import { generateQuestionsCopyPrompt } from "@/lib/ai/prompts.ts";

const questionCountSchema = z.coerce.number().int().min(1).max(50);

type QuestionFilter = "all" | "pinned" | "unanswered";

interface IProps {
  session: IPrepSession;
  sectionId: string;
}

export const QuestionsSection = ({ session, sectionId }: IProps) => {
  const sessionId = session.id;
  const { data: questions } = useQuestions(sessionId);
  const { mutateAsync: generateQuestions, isPending: isQuestionPending } =
    useGenerateQuestions();
  const { data: job } = useJobQuery(session.jobId);
  const topicsMap = useTopicsMap();

  const [showAddForm, setShowAddForm] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<QuestionFilter>("all");
  const [questionListParent] = useStrictSafeAutoAnimate();

  const [count, setCount] = useState(5);
  const [avoidRepeat, setAvoidRepeat] = useState<boolean>(true);
  const [includeJobDescription, setIncludeJobDescription] =
    useState<boolean>(false);

  const questionCount = questionCountSchema.catch(5).parse(count);
  const visibleQuestions = useMemo(
    () =>
      questions.filter((question) => {
        if (filter === "pinned" && !question.isFavorite) {
          return false;
        }
        if (filter === "unanswered" && question.answer) {
          return false;
        }
        return (
          search.trim().length === 0 ||
          question.questionText
            .toLowerCase()
            .includes(search.trim().toLowerCase())
        );
      }),
    [questions, search, filter]
  );

  const handleGenerateQuestions = async (
    provider: string,
    model?: string,
    instruction?: string
  ) => {
    await generateQuestions({
      id: sessionId,
      provider,
      model,
      count: questionCount,
      avoidRepeat,
      includeJobDescription,
      instruction,
    });
  };

  const allExpanded =
    visibleQuestions.length > 0 &&
    visibleQuestions.every((q) => expandedIds.has(q.id));

  const toggleAllExpanded = () => {
    if (allExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(visibleQuestions.map((q) => q.id)));
    }
  };

  const toggleExpanded = useCallback((questionId: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) {
        next.delete(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
  }, []);

  const viewAddForm = () => setShowAddForm(true);
  const hideAddForm = () => setShowAddForm(false);
  const toggleNoteView = () => setShowNotes((state) => !state);

  useHotkeys(
    "escape",
    () => setShowAddForm(false),
    { enableOnFormTags: true, enabled: showAddForm },
    [showAddForm]
  );

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) =>
    setSearch(e.target.value);

  const clearFilters = () => {
    setSearch("");
    setFilter("all");
  };

  const handleCountChange = (e: ChangeEvent<HTMLInputElement>) =>
    setCount(Number(e.target.value));

  const handleFilterChange = (value: string[]) => {
    if (value[0]) {
      setFilter(value[0] as QuestionFilter);
    }
  };

  const dialogAdditionalFields = (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="question-count">Number of questions</Label>
        <Input
          disabled={isQuestionPending}
          id="question-count"
          max={50}
          min={1}
          onChange={handleCountChange}
          type="number"
          value={count}
        />
        {count < 1 || count > 50 || Number.isNaN(count) ? (
          <p className="text-destructive text-xs">
            Enter a number between 1 and 50.
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          checked={avoidRepeat}
          disabled={isQuestionPending}
          id="avoid-repeat"
          onCheckedChange={setAvoidRepeat}
        />
        <Label htmlFor="avoid-repeat">Avoid repeating previous questions</Label>
      </div>

      {session.jobId ? (
        <div className="flex items-center gap-2">
          <Checkbox
            checked={includeJobDescription}
            disabled={isQuestionPending}
            id="include-job-description"
            onCheckedChange={setIncludeJobDescription}
          />
          <Label htmlFor="include-job-description">
            Include job description
          </Label>
        </div>
      ) : null}
    </>
  );

  const copyPrompt = useMemo(
    () =>
      generateQuestionsCopyPrompt({
        count: questionCount,
        description: session.description,
        experience: session.experience,
        includeJobDescription,
        jobDescription: job?.description,
        title: session.title,
        topics: getSessionTopicIds(session)
          .map((id) => topicsMap.get(id)?.name)
          .filter((name): name is string => Boolean(name)),
      }),
    [includeJobDescription, job?.description, questionCount, session, topicsMap]
  );

  const dialogProps = {
    copyPrompt,
    execute: handleGenerateQuestions,
    title: "Generate Questions",
    description:
      "Choose an AI provider to generate questions for this session.",
    executeLabel: "Generate",
    isLoading: isQuestionPending,
    showInstruction: true,
    toastSuccessMessage: "Questions generated",
    toastErrorMessage: "Failed to generate questions",
  } as const;

  return (
    <div>
      <Card className="px-1" id={sectionId}>
        <CardHeader>
          <CardTitle>Questions</CardTitle>
          <CardAction className="flex gap-1">
            <Button onClick={viewAddForm} variant="outline">
              <PlusIcon className="size-4" weight="bold" />
              Add question
            </Button>
            <AiActionButton {...dialogProps}>
              {dialogAdditionalFields}
            </AiActionButton>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    aria-label="Question options"
                    size="icon"
                    variant="outline"
                  />
                }
              >
                <DotsThreeVerticalIcon className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem closeOnClick={false} onClick={toggleNoteView}>
                  {showNotes ? (
                    <EyeSlashIcon className="size-3" />
                  ) : (
                    <EyeIcon className="size-3" />
                  )}
                  {showNotes ? "Hide Notes" : "Show Notes"}
                </DropdownMenuItem>
                <DropdownMenuItem
                  closeOnClick={false}
                  onClick={toggleAllExpanded}
                >
                  {allExpanded ? (
                    <ArrowsInLineVerticalIcon className="size-3" />
                  ) : (
                    <ArrowsOutLineVerticalIcon className="size-3" />
                  )}
                  {allExpanded ? "Collapse All" : "Expand All"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-4">
          {showAddForm ? (
            <QuestionForm
              onCancel={hideAddForm}
              onSuccess={hideAddForm}
              sessionId={sessionId}
            />
          ) : null}

          {questions.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <Input
                className="text-md min-w-35 flex-1"
                onChange={handleSearchChange}
                placeholder="Search question text..."
                value={search}
              />
              <ToggleGroup
                className="*:aria-pressed:border-primary *:aria-pressed:bg-primary! *:aria-pressed:text-primary-foreground *:rounded-full"
                onValueChange={handleFilterChange}
                value={[filter]}
                variant="outline"
              >
                <ToggleGroupItem value="all">All</ToggleGroupItem>
                <ToggleGroupItem value="pinned">Pinned</ToggleGroupItem>
                <ToggleGroupItem value="unanswered">Unanswered</ToggleGroupItem>
              </ToggleGroup>
            </div>
          ) : null}

          {visibleQuestions.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>
                  {questions.length === 0
                    ? "No questions yet"
                    : "No questions match your filters."}
                </EmptyTitle>
                <EmptyDescription>
                  {questions.length === 0
                    ? "Generate questions with AI or add one manually."
                    : "Adjust your search or filters to see more."}
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                {questions.length === 0 ? (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <AiActionButton
                      {...dialogProps}
                      executeLabel="Generate Questions"
                    >
                      {dialogAdditionalFields}
                    </AiActionButton>
                    <Button onClick={viewAddForm} variant="outline">
                      <PlusIcon className="size-4" weight="bold" />
                      Add question manually
                    </Button>
                  </div>
                ) : (
                  <Button onClick={clearFilters} variant="outline">
                    Clear search and filters
                  </Button>
                )}
              </EmptyContent>
            </Empty>
          ) : (
            <div className="flex flex-col gap-3" ref={questionListParent}>
              {visibleQuestions.map((question) => (
                <QuestionCard
                  expanded={expandedIds.has(question.id)}
                  key={question.id}
                  onToggleExpanded={toggleExpanded}
                  question={question}
                  showNotes={showNotes}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
