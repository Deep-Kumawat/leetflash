import { ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type Flashcard,
  difficultyColors,
  difficultyLabels,
} from "@/lib/api";
import { cn } from "@/lib/utils";

interface FlashcardListItemProps {
  card: Flashcard;
  onDelete: (id: number) => Promise<void>;
}

export function FlashcardListItem({ card, onDelete }: FlashcardListItemProps) {
  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="line-clamp-2 text-base font-semibold leading-snug">
            {card.title}
          </CardTitle>
          <Badge className={cn(difficultyColors[card.difficulty])}>
            {difficultyLabels[card.difficulty]}
          </Badge>
        </div>
        {card.tags && (
          <p className="line-clamp-1 text-xs text-muted-foreground">{card.tags}</p>
        )}
      </CardHeader>
      <CardContent className="space-y-3 pb-4">
        <p className="line-clamp-3 text-sm text-muted-foreground">
          {card.question}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" className="flex-1 sm:flex-none">
            <Link to={`/study/${card.id}`}>
              Study
              <ChevronRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to={`/edit/${card.id}`}>
              <Pencil className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only sm:ml-1">Edit</span>
            </Link>
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="text-destructive">
                <Trash2 className="h-4 w-4" />
                <span className="sr-only">Delete</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this card?</AlertDialogTitle>
                <AlertDialogDescription>
                  &quot;{card.title}&quot; will be removed permanently.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => onDelete(card.id)}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}

export function EmptyState() {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center gap-4 py-12 text-center">
        <p className="text-muted-foreground">
          No flashcards yet. Add your first LeetCode problem to start studying.
        </p>
        <Button asChild>
          <Link to="/new">
            <Plus className="mr-2 h-4 w-4" />
            Add flashcard
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
