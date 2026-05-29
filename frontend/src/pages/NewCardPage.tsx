import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { difficultyFromParam } from "@/components/KanbanBoard";
import { FlashcardForm } from "@/components/FlashcardForm";
import { PageTitle } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { createFlashcard, type FlashcardInput } from "@/lib/api";

export function NewCardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const prefilled: Partial<FlashcardInput> | undefined = searchParams.get("title")
    ? {
        title: searchParams.get("title") ?? "",
        difficulty: difficultyFromParam(searchParams.get("difficulty")),
        leetcode_url: searchParams.get("url") ?? "",
        leetcode_slug: searchParams.get("slug") ?? "",
        tags: searchParams.get("tags") ?? "",
        question: "",
        answer: "",
      }
    : undefined;

  const handleSubmit = async (data: FlashcardInput) => {
    const card = await createFlashcard(data);
    navigate(`/study/${card.id}`);
  };

  return (
    <>
      <Button variant="ghost" size="sm" className="mb-4 -ml-2" asChild>
        <Link to="/">
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back
        </Link>
      </Button>
      <PageTitle
        title="New flashcard"
        description={
          prefilled?.title
            ? `Creating a card for ${prefilled.title}.`
            : "Add a LeetCode problem and write your answer approach."
        }
      />
      <FlashcardForm
        initial={prefilled}
        onSubmit={handleSubmit}
        onCancel={() => navigate("/")}
        submitLabel="Create & study"
      />
    </>
  );
}
