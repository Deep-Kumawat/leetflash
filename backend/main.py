from typing import Annotated



from fastapi import Depends, FastAPI, HTTPException, Query

from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy.orm import Session



import models

from database import Base, engine, get_db

from leetcode_client import (
    LeetCodeClient,
    LeetCodeError,
    normalize_difficulty,
    slug_from_url,
    total_solved_count,
)

from migrate import ensure_columns

from schemas import (

    BoardResponse,

    FlashcardCreate,

    FlashcardResponse,

    FlashcardUpdate,

    SettingsResponse,

    SettingsUpdate,

    SolvedProblem,

)



Base.metadata.create_all(bind=engine)

ensure_columns(engine)



app = FastAPI(title="LeetCode Flashcards API", version="1.0.0")



app.add_middleware(

    CORSMiddleware,

    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"],

)



DbSession = Annotated[Session, Depends(get_db)]

SETTINGS_ID = 1





def _to_response(card: models.Flashcard) -> FlashcardResponse:

    return FlashcardResponse.model_validate(card)





def _get_settings(db: Session) -> models.AppSettings:

    settings = db.get(models.AppSettings, SETTINGS_ID)

    if settings is None:

        settings = models.AppSettings(id=SETTINGS_ID)

        db.add(settings)

        db.commit()

        db.refresh(settings)

    return settings





def _card_slug(card: models.Flashcard) -> str | None:

    if card.leetcode_slug:

        return card.leetcode_slug.lower()

    return slug_from_url(card.leetcode_url)





def _flashcard_slugs(cards: list[models.Flashcard]) -> set[str]:

    slugs: set[str] = set()

    for card in cards:

        slug = _card_slug(card)

        if slug:

            slugs.add(slug)

    return slugs





def _problem_to_solved(problem: dict) -> SolvedProblem:

    slug = problem["titleSlug"]

    tags = ", ".join(tag["slug"] for tag in problem.get("topicTags") or [])

    return SolvedProblem(

        title=problem["title"],

        title_slug=slug,

        difficulty=normalize_difficulty(problem.get("difficulty")),

        leetcode_url=f"https://leetcode.com/problems/{slug}/",

        tags=tags or None,

    )





@app.get("/api/health")

def health_check():

    return {"status": "ok"}





@app.get("/api/settings", response_model=SettingsResponse)

def get_settings(db: DbSession):

    settings = _get_settings(db)

    return SettingsResponse(

        leetcode_username=settings.leetcode_username,

        has_leetcode_session=bool(settings.leetcode_session),

    )





@app.put("/api/settings", response_model=SettingsResponse)

def update_settings(payload: SettingsUpdate, db: DbSession):

    settings = _get_settings(db)

    updates = payload.model_dump(exclude_unset=True)



    if not updates:

        raise HTTPException(status_code=400, detail="No fields to update")



    for field, value in updates.items():

        if field == "leetcode_username" and isinstance(value, str):

            setattr(settings, field, value.strip())

        elif field == "leetcode_session":

            cleaned = value.strip() if isinstance(value, str) and value.strip() else None

            setattr(settings, field, cleaned)

        else:

            setattr(settings, field, value)



    db.commit()

    db.refresh(settings)

    return SettingsResponse(

        leetcode_username=settings.leetcode_username,

        has_leetcode_session=bool(settings.leetcode_session),

    )





@app.get("/api/board", response_model=BoardResponse)

async def get_board(db: DbSession):

    settings = _get_settings(db)

    cards = db.query(models.Flashcard).order_by(models.Flashcard.updated_at.desc()).all()

    card_slugs = _flashcard_slugs(cards)



    if not settings.leetcode_username:

        return BoardResponse(

            username=None,

            solved_count=0,

            needs_flashcard=[],

            has_flashcard=[_to_response(card) for card in cards],

        )



    client = LeetCodeClient(session=settings.leetcode_session)
    sync_error: str | None = None
    solved_problems: list[SolvedProblem] = []
    total_count = 0
    is_partial_sync = False

    try:
        profile = await client.fetch_user_profile(settings.leetcode_username)
        total_count = total_solved_count(profile)
        raw_problems, is_partial_sync = await client.fetch_solved_problems(
            settings.leetcode_username
        )
        solved_problems = [_problem_to_solved(problem) for problem in raw_problems]
        if is_partial_sync and not raw_problems and total_count > 0:
            sync_error = (
                "No public recent submissions found. Your profile may hide submission "
                "activity. Add an optional session cookie for a full sync."
            )
    except LeetCodeError as exc:
        sync_error = str(exc)



    needs_flashcard = [

        problem for problem in solved_problems if problem.title_slug not in card_slugs

    ]



    if solved_problems:

        solved_slugs = {problem.title_slug for problem in solved_problems}

        has_flashcard = [

            _to_response(card)

            for card in cards

            if (slug := _card_slug(card)) is None or slug in solved_slugs

        ]

    else:

        has_flashcard = [_to_response(card) for card in cards]



    return BoardResponse(

        username=settings.leetcode_username,

        solved_count=len(solved_problems),

        total_solved_count=total_count,

        is_partial_sync=is_partial_sync,

        needs_flashcard=needs_flashcard,

        has_flashcard=has_flashcard,

        sync_error=sync_error,

    )





@app.get("/api/flashcards", response_model=list[FlashcardResponse])

def list_flashcards(

    db: DbSession,

    search: Annotated[str | None, Query(max_length=200)] = None,

    difficulty: Annotated[str | None, Query(pattern="^(easy|medium|hard)$")] = None,

):

    query = db.query(models.Flashcard).order_by(models.Flashcard.updated_at.desc())



    if search:

        term = f"%{search.strip()}%"

        query = query.filter(

            models.Flashcard.title.ilike(term)

            | models.Flashcard.question.ilike(term)

            | models.Flashcard.answer.ilike(term)

            | models.Flashcard.tags.ilike(term)

        )



    if difficulty:

        query = query.filter(models.Flashcard.difficulty == difficulty)



    return [_to_response(card) for card in query.all()]





@app.get("/api/flashcards/{card_id}", response_model=FlashcardResponse)

def get_flashcard(card_id: int, db: DbSession):

    card = db.get(models.Flashcard, card_id)

    if card is None:

        raise HTTPException(status_code=404, detail="Flashcard not found")

    return _to_response(card)





@app.post("/api/flashcards", response_model=FlashcardResponse, status_code=201)

def create_flashcard(payload: FlashcardCreate, db: DbSession):

    leetcode_url = str(payload.leetcode_url) if payload.leetcode_url else None

    leetcode_slug = payload.leetcode_slug or slug_from_url(leetcode_url)



    card = models.Flashcard(

        title=payload.title.strip(),

        question=payload.question.strip(),

        answer=payload.answer.strip(),

        difficulty=payload.difficulty,

        leetcode_url=leetcode_url,

        leetcode_slug=leetcode_slug,

        tags=payload.tags.strip() if payload.tags else None,

    )

    db.add(card)

    db.commit()

    db.refresh(card)

    return _to_response(card)





@app.put("/api/flashcards/{card_id}", response_model=FlashcardResponse)

def update_flashcard(card_id: int, payload: FlashcardUpdate, db: DbSession):

    card = db.get(models.Flashcard, card_id)

    if card is None:

        raise HTTPException(status_code=404, detail="Flashcard not found")



    updates = payload.model_dump(exclude_unset=True)

    if not updates:

        raise HTTPException(status_code=400, detail="No fields to update")



    for field, value in updates.items():

        if field == "leetcode_url":

            url = str(value) if value else None

            setattr(card, field, url)

            if "leetcode_slug" not in updates:

                card.leetcode_slug = slug_from_url(url)

        elif field in {"title", "question", "answer", "tags"} and isinstance(value, str):

            setattr(card, field, value.strip())

        elif field == "leetcode_slug" and isinstance(value, str):

            setattr(card, field, value.strip() or None)

        else:

            setattr(card, field, value)



    db.commit()

    db.refresh(card)

    return _to_response(card)





@app.delete("/api/flashcards/{card_id}", status_code=204)

def delete_flashcard(card_id: int, db: DbSession):

    card = db.get(models.Flashcard, card_id)

    if card is None:

        raise HTTPException(status_code=404, detail="Flashcard not found")

    db.delete(card)

    db.commit()


