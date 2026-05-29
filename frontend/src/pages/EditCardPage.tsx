import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";

import { FlashcardForm } from "@/components/FlashcardForm";
import { PageTitle } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import {
  getFlashcard,
  updateFlashcard,
  type Flashcard,
  type FlashcardInput,
} from "@/lib/api";

export function EditCardPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [card, setCard] = useState<Flashcard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const cardId = Number(id);
    if (!Number.isFinite(cardId)) {
      setError("Invalid card id");
      setLoading(false);
      return;
    }
    getFlashcard(cardId)
      .then(setCard)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load card")
      )
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (data: FlashcardInput) => {
    if (!card) return;
    await updateFlashcard(card.id, data);
    navigate(`/study/${card.id}`);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !card) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-destructive">{error ?? "Card not found"}</p>
        <Button asChild variant="outline">
          <Link to="/">Back to deck</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <Button variant="ghost" size="sm" className="mb-4 -ml-2" asChild>
        <Link to="/">
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back
        </Link>
      </Button>
      <PageTitle title="Edit flashcard" description={card.title} />
      <FlashcardForm
        initial={card}
        onSubmit={handleSubmit}
        onCancel={() => navigate("/")}
        submitLabel="Save changes"
      />
    </>
  );
}
