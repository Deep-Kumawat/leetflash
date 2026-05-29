import { useCallback, useState } from "react";
import { ExternalLink, RotateCcw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type Flashcard,
  difficultyColors,
  difficultyLabels,
} from "@/lib/api";
import { cn } from "@/lib/utils";

interface FlashcardFlipProps {
  card: Flashcard;
  className?: string;
}

export function FlashcardFlip({ card, className }: FlashcardFlipProps) {
  const [showAnswer, setShowAnswer] = useState(false);

  const toggle = useCallback(() => {
    setShowAnswer((prev) => !prev);
  }, []);

  return (
    <Card
      className={cn(
        "flex min-h-[min(70dvh,520px)] flex-col overflow-hidden touch-manipulation",
        className
      )}
      onClick={toggle}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      }}
      aria-label={showAnswer ? "Showing answer, tap to flip" : "Showing question, tap to flip"}
    >
      <CardHeader className="shrink-0 space-y-3 border-b bg-muted/30 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <CardTitle className="text-left text-xl leading-tight sm:text-2xl">
            {card.title}
          </CardTitle>
          <Badge className={cn("shrink-0", difficultyColors[card.difficulty])}>
            {difficultyLabels[card.difficulty]}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {card.leetcode_url && (
            <Button
              variant="outline"
              size="sm"
              className="h-8"
              asChild
              onClick={(e) => e.stopPropagation()}
            >
              <a
                href={card.leetcode_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="mr-1 h-3.5 w-3.5" />
                LeetCode
              </a>
            </Button>
          )}
          {card.tags && (
            <span className="text-xs text-muted-foreground">{card.tags}</span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Tap card to {showAnswer ? "see question" : "reveal your answer"}
        </p>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col p-0">
        <div
          key={showAnswer ? "answer" : "question"}
          className="animate-flip-in flex flex-1 flex-col p-4 sm:p-6"
        >
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-primary">
            {showAnswer ? "Your answer" : "Question"}
          </p>
          <div className="flex-1 overflow-y-auto whitespace-pre-wrap text-base leading-relaxed sm:text-lg">
            {showAnswer ? card.answer : card.question}
          </div>
        </div>
      </CardContent>

      <div className="flex shrink-0 justify-center border-t p-3 safe-bottom">
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            setShowAnswer(false);
          }}
          className="text-muted-foreground"
        >
          <RotateCcw className="mr-2 h-4 w-4" />
          Reset to question
        </Button>
      </div>
    </Card>
  );
}
