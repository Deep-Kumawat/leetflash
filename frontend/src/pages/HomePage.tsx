import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronUp, Loader2, RefreshCw, User } from "lucide-react";

import { KanbanColumn, SolvedProblemCard } from "@/components/KanbanBoard";
import { EmptyState, FlashcardListItem } from "@/components/FlashcardListItem";
import { PageTitle } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  type BoardData,
  deleteFlashcard,
  getBoard,
  getSettings,
  updateSettings,
} from "@/lib/api";

export function HomePage() {
  const [board, setBoard] = useState<BoardData | null>(null);
  const [username, setUsername] = useState("");
  const [session, setSession] = useState("");
  const [hasSession, setHasSession] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getBoard();
      setBoard(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load board");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const settings = await getSettings();
        setUsername(settings.leetcode_username ?? "");
        setHasSession(settings.has_leetcode_session);
        setShowAdvanced(settings.has_leetcode_session);
      } catch {
        // Settings load failure is non-fatal; board may still work.
      }
      await loadBoard();
    }
    void init();
  }, [loadBoard]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const trimmedUsername = username.trim();
      const payload: { leetcode_username?: string; leetcode_session?: string | null } =
        {};
      if (trimmedUsername) {
        payload.leetcode_username = trimmedUsername;
      }
      if (session.trim()) {
        payload.leetcode_session = session.trim();
      }
      const settings = await updateSettings(payload);
      setHasSession(settings.has_leetcode_session);
      setSession("");
      await loadBoard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (
      board?.is_partial_sync &&
      board.total_solved_count > board.solved_count &&
      !hasSession
    ) {
      setShowAdvanced(true);
    }
  }, [board, hasSession]);

  const showFullSyncPrompt =
    board?.is_partial_sync &&
    board.total_solved_count > board.solved_count &&
    !hasSession;

  const handleDelete = async (id: number) => {
    await deleteFlashcard(id);
    await loadBoard();
  };

  const showEmptyDeck =
    !loading &&
    board &&
    !board.username &&
    board.has_flashcard.length === 0 &&
    board.needs_flashcard.length === 0;

  return (
    <>
      <PageTitle
        title="Your board"
        description="Track solved LeetCode problems and the flashcards you've built for them."
      />

      <form
        onSubmit={handleSaveSettings}
        className="mb-6 space-y-4 rounded-xl border bg-card p-4"
      >
        <div className="flex items-center gap-2 text-sm font-medium">
          <User className="h-4 w-4 text-primary" />
          LeetCode username
        </div>
        <div className="space-y-2">
          <Label htmlFor="leetcode_username">Username</Label>
          <Input
            id="leetcode_username"
            placeholder="your-leetcode-username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="off"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Without a session cookie, LeetCode only exposes your 20 most recent accepted
          submissions. Add one below to sync your full solve history.
        </p>

        <button
          type="button"
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          onClick={() => setShowAdvanced((v) => !v)}
        >
          {showAdvanced ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
          Optional: session cookie for full history
          {hasSession && !showAdvanced && (
            <span className="text-foreground"> (session saved)</span>
          )}
        </button>

        {showAdvanced && (
          <div className="space-y-2 border-t pt-3">
            <Label htmlFor="leetcode_session">
              Session cookie{" "}
              {hasSession && (
                <span className="font-normal text-muted-foreground">(saved)</span>
              )}
            </Label>
            <Input
              id="leetcode_session"
              type="password"
              placeholder={
                hasSession ? "Leave blank to keep saved cookie" : "LEETCODE_SESSION value"
              }
              value={session}
              onChange={(e) => setSession(e.target.value)}
              autoComplete="off"
            />
            <p className="text-xs text-muted-foreground">
              For your complete solved list, copy{" "}
              <code className="rounded bg-muted px-1">LEETCODE_SESSION</code> from browser
              DevTools while logged into leetcode.com.
            </p>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={saving || !username.trim()}>
            {saving ? "Saving..." : "Save & sync"}
          </Button>
          <Button type="button" variant="outline" onClick={loadBoard} disabled={loading}>
            <RefreshCw className={cnIcon(loading)} />
            Refresh
          </Button>
        </div>
      </form>

      {error && (
        <div className="mb-4 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {showFullSyncPrompt && (
        <div className="mb-4 rounded-lg border border-border bg-muted p-4 text-sm">
          <p className="font-medium">
            You have {board.total_solved_count} solved problems on LeetCode, but only{" "}
            {board.solved_count} are visible without a session cookie.
          </p>
          <p className="mt-1 text-muted-foreground">
            Paste your <code className="rounded bg-background px-1">LEETCODE_SESSION</code>{" "}
            cookie below and click Save & sync to load all of them.
          </p>
        </div>
      )}

      {board?.sync_error && (
        <div className="mb-4 rounded-lg border border-border bg-muted p-4 text-sm text-foreground">
          {board.sync_error}
        </div>
      )}

      {board?.username && board.solved_count > 0 && (
        <p className="mb-4 text-sm text-muted-foreground">
          {board.is_partial_sync ? (
            <>
              Showing{" "}
              <span className="font-medium text-foreground">{board.solved_count}</span>{" "}
              recent solved problems
              {board.total_solved_count > board.solved_count && (
                <>
                  {" "}
                  of{" "}
                  <span className="font-medium text-foreground">
                    {board.total_solved_count}
                  </span>{" "}
                  total
                </>
              )}{" "}
              for{" "}
              <span className="font-medium text-foreground">{board.username}</span>.
            </>
          ) : (
            <>
              Synced{" "}
              <span className="font-medium text-foreground">{board.solved_count}</span>{" "}
              solved problems for{" "}
              <span className="font-medium text-foreground">{board.username}</span>.
            </>
          )}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : showEmptyDeck ? (
        <EmptyState />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <KanbanColumn
            title="Needs flashcard"
            count={board?.needs_flashcard.length ?? 0}
            description="Solved on LeetCode, no flashcard yet"
            emptyMessage={
              board?.username
                ? "All synced problems have flashcards — nice work!"
                : "Enter your LeetCode username to sync recent solved problems."
            }
          >
            {board?.needs_flashcard.map((problem) => (
              <SolvedProblemCard key={problem.title_slug} problem={problem} />
            ))}
          </KanbanColumn>

          <KanbanColumn
            title="Has flashcard"
            count={board?.has_flashcard.length ?? 0}
            description="Flashcards you've created"
            emptyMessage="No flashcards yet. Create one from a solved problem or add manually."
          >
            {board?.has_flashcard.map((card) => (
              <FlashcardListItem key={card.id} card={card} onDelete={handleDelete} />
            ))}
          </KanbanColumn>
        </div>
      )}

      {(board?.has_flashcard.length ?? 0) > 0 && (
        <div className="mt-6 flex justify-center">
          <Button asChild className="w-full max-w-sm sm:w-auto">
            <Link to="/study">Start study session</Link>
          </Button>
        </div>
      )}
    </>
  );
}

function cnIcon(spinning: boolean) {
  return spinning ? "mr-1 h-4 w-4 animate-spin" : "mr-1 h-4 w-4";
}
