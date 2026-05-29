export type Difficulty = "easy" | "medium" | "hard";

export interface Flashcard {
  id: number;
  title: string;
  question: string;
  answer: string;
  difficulty: Difficulty;
  leetcode_url: string | null;
  leetcode_slug: string | null;
  tags: string | null;
  created_at: string;
  updated_at: string;
}

export interface FlashcardInput {
  title: string;
  question: string;
  answer: string;
  difficulty: Difficulty;
  leetcode_url?: string;
  leetcode_slug?: string;
  tags?: string;
}

export interface FlashcardUpdateInput {
  title?: string;
  question?: string;
  answer?: string;
  difficulty?: Difficulty;
  leetcode_url?: string | null;
  leetcode_slug?: string | null;
  tags?: string | null;
}

export interface AppSettings {
  leetcode_username: string | null;
  has_leetcode_session: boolean;
}

export interface SettingsInput {
  leetcode_username?: string;
  leetcode_session?: string | null;
}

export interface SolvedProblem {
  title: string;
  title_slug: string;
  difficulty: Difficulty;
  leetcode_url: string;
  tags: string | null;
}

export interface BoardData {
  username: string | null;
  solved_count: number;
  total_solved_count: number;
  is_partial_sync: boolean;
  needs_flashcard: SolvedProblem[];
  has_flashcard: Flashcard[];
  sync_error: string | null;
}

const API_BASE = "/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    let message = "Request failed";
    try {
      const body = (await response.json()) as { detail?: string | { msg: string }[] };
      if (typeof body.detail === "string") {
        message = body.detail;
      } else if (Array.isArray(body.detail) && body.detail[0]?.msg) {
        message = body.detail[0].msg;
      }
    } catch {
      message = response.statusText || message;
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function getSettings(): Promise<AppSettings> {
  return request<AppSettings>("/settings");
}

export function updateSettings(data: SettingsInput): Promise<AppSettings> {
  return request<AppSettings>("/settings", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function getBoard(): Promise<BoardData> {
  return request<BoardData>("/board");
}

export function listFlashcards(params?: {
  search?: string;
  difficulty?: Difficulty;
}): Promise<Flashcard[]> {
  const query = new URLSearchParams();
  if (params?.search) query.set("search", params.search);
  if (params?.difficulty) query.set("difficulty", params.difficulty);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return request<Flashcard[]>(`/flashcards${suffix}`);
}

export function getFlashcard(id: number): Promise<Flashcard> {
  return request<Flashcard>(`/flashcards/${id}`);
}

export function createFlashcard(data: FlashcardInput): Promise<Flashcard> {
  return request<Flashcard>("/flashcards", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateFlashcard(
  id: number,
  data: FlashcardUpdateInput
): Promise<Flashcard> {
  return request<Flashcard>(`/flashcards/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function deleteFlashcard(id: number): Promise<void> {
  return request<void>(`/flashcards/${id}`, { method: "DELETE" });
}

export const difficultyLabels: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

export const difficultyColors: Record<Difficulty, string> = {
  easy: "bg-emerald-100 text-emerald-800 dark:bg-white dark:text-black",
  medium: "bg-amber-100 text-amber-800 dark:bg-neutral-200 dark:text-black",
  hard: "bg-rose-100 text-rose-800 dark:bg-neutral-400 dark:text-black",
};
