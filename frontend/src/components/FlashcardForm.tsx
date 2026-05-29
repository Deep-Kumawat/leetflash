import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  type Difficulty,
  type Flashcard,
  type FlashcardInput,
  difficultyLabels,
} from "@/lib/api";

const emptyForm: FlashcardInput = {
  title: "",
  question: "",
  answer: "",
  difficulty: "medium",
  leetcode_url: "",
  leetcode_slug: "",
  tags: "",
};

interface FlashcardFormProps {
  initial?: Partial<FlashcardInput> | Flashcard;
  onSubmit: (data: FlashcardInput) => Promise<void>;
  onCancel: () => void;
  submitLabel?: string;
}

export function FlashcardForm({
  initial,
  onSubmit,
  onCancel,
  submitLabel = "Save card",
}: FlashcardFormProps) {
  const [form, setForm] = useState<FlashcardInput>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initial) {
      setForm({
        title: initial.title ?? "",
        question: initial.question ?? "",
        answer: initial.answer ?? "",
        difficulty: initial.difficulty ?? "medium",
        leetcode_url: initial.leetcode_url ?? "",
        leetcode_slug: initial.leetcode_slug ?? "",
        tags: initial.tags ?? "",
      });
    } else {
      setForm(emptyForm);
    }
  }, [initial]);

  const update = <K extends keyof FlashcardInput>(
    key: K,
    value: FlashcardInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload: FlashcardInput = {
        title: form.title.trim(),
        question: form.question.trim(),
        answer: form.answer.trim(),
        difficulty: form.difficulty,
        leetcode_url: form.leetcode_url?.trim() || undefined,
        leetcode_slug: form.leetcode_slug?.trim() || undefined,
        tags: form.tags?.trim() || undefined,
      };
      await onSubmit(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Problem title</Label>
        <Input
          id="title"
          placeholder="e.g. 1. Two Sum"
          value={form.title}
          onChange={(e) => update("title", e.target.value)}
          required
          autoComplete="off"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="leetcode_url">LeetCode URL (optional)</Label>
        <Input
          id="leetcode_url"
          type="url"
          placeholder="https://leetcode.com/problems/two-sum/"
          value={form.leetcode_url ?? ""}
          onChange={(e) => update("leetcode_url", e.target.value)}
          autoComplete="off"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="difficulty">Difficulty</Label>
        <Select
          value={form.difficulty}
          onValueChange={(v) => update("difficulty", v as Difficulty)}
        >
          <SelectTrigger id="difficulty">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(difficultyLabels) as Difficulty[]).map((d) => (
              <SelectItem key={d} value={d}>
                {difficultyLabels[d]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tags">Tags (optional)</Label>
        <Input
          id="tags"
          placeholder="array, hash-map, two-pointers"
          value={form.tags ?? ""}
          onChange={(e) => update("tags", e.target.value)}
          autoComplete="off"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="question">Question / problem notes</Label>
        <Textarea
          id="question"
          placeholder="Paste the problem statement or your summary..."
          value={form.question}
          onChange={(e) => update("question", e.target.value)}
          required
          className="min-h-[140px]"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="answer">Your answer / approach</Label>
        <Textarea
          id="answer"
          placeholder="Your solution approach, complexity, key insights..."
          value={form.answer}
          onChange={(e) => update("answer", e.target.value)}
          required
          className="min-h-[180px]"
        />
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
