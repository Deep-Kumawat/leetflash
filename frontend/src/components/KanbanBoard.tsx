import { ExternalLink, Plus } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type Difficulty,
  type SolvedProblem,
  difficultyColors,
  difficultyLabels,
} from "@/lib/api";
import { cn } from "@/lib/utils";

interface SolvedProblemCardProps {
  problem: SolvedProblem;
}

export function SolvedProblemCard({ problem }: SolvedProblemCardProps) {
  const params = new URLSearchParams({
    title: problem.title,
    slug: problem.title_slug,
    difficulty: problem.difficulty,
    url: problem.leetcode_url,
  });
  if (problem.tags) {
    params.set("tags", problem.tags);
  }

  return (
    <Card className="overflow-hidden border-dashed">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="line-clamp-2 text-base font-semibold leading-snug">
            {problem.title}
          </CardTitle>
          <Badge className={cn(difficultyColors[problem.difficulty])}>
            {difficultyLabels[problem.difficulty]}
          </Badge>
        </div>
        {problem.tags && (
          <p className="line-clamp-1 text-xs text-muted-foreground">{problem.tags}</p>
        )}
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2 pb-4">
        <Button asChild size="sm" className="flex-1">
          <Link to={`/new?${params.toString()}`}>
            <Plus className="mr-1 h-4 w-4" />
            Create flashcard
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <a href={problem.leetcode_url} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4" />
            <span className="sr-only">Open on LeetCode</span>
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}

interface KanbanColumnProps {
  title: string;
  count: number;
  description: string;
  emptyMessage: string;
  children: React.ReactNode;
}

export function KanbanColumn({
  title,
  count,
  description,
  emptyMessage,
  children,
}: KanbanColumnProps) {
  const hasItems = count > 0;

  return (
    <section className="flex min-h-[320px] flex-col rounded-xl border bg-muted/20">
      <header className="border-b px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">{title}</h2>
          <Badge variant="secondary">{count}</Badge>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {hasItems ? (
          children
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">{emptyMessage}</p>
        )}
      </div>
    </section>
  );
}

export function difficultyFromParam(value: string | null): Difficulty {
  if (value === "easy" || value === "medium" || value === "hard") {
    return value;
  }
  return "medium";
}
