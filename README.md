# LeetFlash — LeetCode Flashcard App

A personal flashcard app for LeetCode practice. **Question** side holds the problem (or your notes); **answer** side holds your written solution approach. Built with **React**, **shadcn/ui**, and **FastAPI**.

## Features

- Kanban board: sync LeetCode solved problems vs flashcards you've created
- LeetCode username sync (20 recent solves public; optional session cookie for full history)
- Create, edit, and delete LeetCode flashcards
- Tap to flip between question and your answer
- Search and filter by difficulty (easy / medium / hard)
- Study mode with previous/next navigation and shuffle
- Mobile-friendly layout (touch targets, safe areas, responsive grid)
- Dark mode
- Optional LeetCode URL and tags per card

## Quick start

### Backend (FastAPI)

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

API docs: http://127.0.0.1:8000/docs

### Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

The Vite dev server proxies `/api` to the backend on port 8000.

## Project structure

```
leetflash/
├── backend/          # FastAPI + SQLite
│   ├── main.py
│   ├── models.py
│   ├── schemas.py
│   └── database.py
└── frontend/         # React + shadcn/ui + Tailwind
    └── src/
        ├── components/
        ├── pages/
        └── lib/api.ts
```

## Usage tips

1. **Add a card** — Use the problem title (e.g. `1. Two Sum`), paste the question or a short summary, then write your approach on the answer side.
2. **Study** — Open a card or tap **Start study session** on mobile. Tap the card to flip.
3. **LeetCode link** — Paste the problem URL so you can open it while reviewing.

Data is stored locally in `backend/flashcards.db`.
