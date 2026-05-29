from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, HttpUrl


Difficulty = Literal["easy", "medium", "hard"]


class FlashcardBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    question: str = Field(..., min_length=1)
    answer: str = Field(..., min_length=1)
    difficulty: Difficulty = "medium"
    leetcode_url: HttpUrl | None = None
    leetcode_slug: str | None = Field(default=None, max_length=255)
    tags: str | None = Field(default=None, max_length=500)


class FlashcardCreate(FlashcardBase):
    pass


class FlashcardUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    question: str | None = Field(default=None, min_length=1)
    answer: str | None = Field(default=None, min_length=1)
    difficulty: Difficulty | None = None
    leetcode_url: HttpUrl | None = None
    leetcode_slug: str | None = Field(default=None, max_length=255)
    tags: str | None = Field(default=None, max_length=500)


class FlashcardResponse(FlashcardBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class SettingsUpdate(BaseModel):
    leetcode_username: str | None = Field(default=None, min_length=1, max_length=100)
    leetcode_session: str | None = Field(default=None, max_length=500)


class SettingsResponse(BaseModel):
    leetcode_username: str | None = None
    has_leetcode_session: bool = False


class SolvedProblem(BaseModel):
    title: str
    title_slug: str
    difficulty: Difficulty
    leetcode_url: str
    tags: str | None = None


class BoardResponse(BaseModel):
    username: str | None = None
    solved_count: int = 0
    total_solved_count: int = 0
    is_partial_sync: bool = False
    needs_flashcard: list[SolvedProblem]
    has_flashcard: list[FlashcardResponse]
    sync_error: str | None = None
