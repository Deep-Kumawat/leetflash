import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  Loader2,
  Shuffle,
} from "lucide-react";

import { FlashcardFlip } from "@/components/FlashcardFlip";
import { PageTitle } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { type Flashcard, getFlashcard, listFlashcards } from "@/lib/api";

export function StudyPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [deck, setDeck] = useState<Flashcard[]>([]);
  const [current, setCurrent] = useState<Flashcard | null>(null);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDeck = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const all = await listFlashcards();
      if (all.length === 0) {
        setDeck([]);
        setCurrent(null);
        return;
      }
      setDeck(all);

      let startIndex = 0;
      if (id) {
        const cardId = Number(id);
        const found = all.findIndex((c) => c.id === cardId);
        if (found >= 0) {
          startIndex = found;
        } else {
          const single = await getFlashcard(cardId);
          setDeck([single]);
          setCurrent(single);
          setIndex(0);
          return;
        }
      }

      setIndex(startIndex);
      setCurrent(all[startIndex]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load deck");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDeck();
  }, [loadDeck]);

  const goTo = (nextIndex: number) => {
    if (deck.length === 0) return;
    const wrapped =
      ((nextIndex % deck.length) + deck.length) % deck.length;
    setIndex(wrapped);
    setCurrent(deck[wrapped]);
    navigate(`/study/${deck[wrapped].id}`, { replace: true });
  };

  const shuffle = () => {
    if (deck.length <= 1) return;
    const shuffled = [...deck].sort(() => Math.random() - 0.5);
    setDeck(shuffled);
    setIndex(0);
    setCurrent(shuffled[0]);
    navigate(`/study/${shuffled[0].id}`, { replace: true });
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-destructive">{error}</p>
        <Button onClick={loadDeck} variant="outline">
          Retry
        </Button>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="space-y-4 text-center">
        <PageTitle
          title="Nothing to study"
          description="Add flashcards to your deck first."
        />
        <Button asChild>
          <Link to="/new">Add flashcard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link to="/">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Deck
          </Link>
        </Button>
        <span className="text-sm text-muted-foreground">
          {index + 1} / {deck.length}
        </span>
        <Button variant="ghost" size="sm" onClick={shuffle} disabled={deck.length <= 1}>
          <Shuffle className="h-4 w-4" />
          <span className="sr-only">Shuffle</span>
        </Button>
      </div>

      <FlashcardFlip card={current} />

      <div className="grid grid-cols-2 gap-3 safe-bottom">
        <Button
          variant="outline"
          size="lg"
          className="h-12"
          onClick={() => goTo(index - 1)}
          disabled={deck.length <= 1}
        >
          <ChevronLeft className="mr-1 h-5 w-5" />
          Previous
        </Button>
        <Button
          size="lg"
          className="h-12"
          onClick={() => goTo(index + 1)}
          disabled={deck.length <= 1}
        >
          Next
          <ArrowRight className="ml-1 h-5 w-5" />
        </Button>
      </div>

      <Button variant="secondary" asChild className="w-full">
        <Link to={`/edit/${current.id}`}>Edit this card</Link>
      </Button>
    </div>
  );
}
