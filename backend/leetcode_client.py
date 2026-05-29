import os
import re
from typing import Any

import httpx

LEETCODE_GRAPHQL_URL = "https://leetcode.com/graphql/"
USER_AGENT = "Mozilla/5.0 (compatible; LeetFlash/1.0)"
RECENT_AC_LIMIT = 20

USER_PROFILE_QUERY = """
query getUserProfile($username: String!) {
  matchedUser(username: $username) {
    username
    submitStats: submitStatsGlobal {
      acSubmissionNum {
        difficulty
        count
      }
    }
  }
}
"""

RECENT_AC_SUBMISSIONS_QUERY = """
query recentAcSubmissions($username: String!, $limit: Int!) {
  recentAcSubmissionList(username: $username, limit: $limit) {
    title
    titleSlug
    timestamp
  }
}
"""

USER_PROGRESS_QUESTIONS_QUERY = """
query userProgressQuestionList($filters: UserProgressQuestionListInput) {
  userProgressQuestionList(filters: $filters) {
    totalNum
    questions {
      title
      titleSlug
      difficulty
      lastSubmittedAt
      topicTags {
        slug
      }
    }
  }
}
"""

QUESTION_META_QUERY = """
query questionMeta($titleSlug: String!) {
  question(titleSlug: $titleSlug) {
    difficulty
    topicTags {
      slug
    }
  }
}
"""


class LeetCodeError(Exception):
    pass


class LeetCodeClient:
    def __init__(self, session: str | None = None):
        self.session = session or os.getenv("LEETCODE_SESSION")

    async def _graphql(
        self,
        query: str,
        variables: dict[str, Any],
        operation_name: str | None = None,
        *,
        referer: str = "https://leetcode.com",
    ) -> dict[str, Any]:
        headers = {
            "Content-Type": "application/json",
            "User-Agent": USER_AGENT,
            "Origin": "https://leetcode.com",
            "Referer": referer,
        }
        if self.session:
            headers["Cookie"] = f"LEETCODE_SESSION={self.session}"

        payload: dict[str, Any] = {"query": query, "variables": variables}
        if operation_name:
            payload["operationName"] = operation_name

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(LEETCODE_GRAPHQL_URL, json=payload, headers=headers)

        if response.status_code >= 400:
            raise LeetCodeError(f"LeetCode API returned HTTP {response.status_code}")

        data = response.json()
        if data.get("errors"):
            message = data["errors"][0].get("message", "LeetCode API error")
            raise LeetCodeError(message)

        return data.get("data") or {}

    async def fetch_user_profile(self, username: str) -> dict[str, Any]:
        username = username.strip()
        data = await self._graphql(
            USER_PROFILE_QUERY,
            {"username": username},
            "getUserProfile",
            referer=f"https://leetcode.com/u/{username}/",
        )
        matched = data.get("matchedUser")
        if matched is None:
            raise LeetCodeError(f"LeetCode user '{username}' was not found")
        return matched

    async def fetch_solved_problems(self, username: str) -> tuple[list[dict[str, Any]], bool]:
        if self.session:
            problems = await self._fetch_all_solved_with_session()
            return problems, False
        problems = await self._fetch_recent_ac_submissions(username)
        return problems, True

    async def _fetch_recent_ac_submissions(self, username: str) -> list[dict[str, Any]]:
        data = await self._graphql(
            RECENT_AC_SUBMISSIONS_QUERY,
            {"username": username.strip(), "limit": RECENT_AC_LIMIT},
            "recentAcSubmissions",
            referer=f"https://leetcode.com/u/{username.strip()}/",
        )
        submissions = data.get("recentAcSubmissionList") or []

        seen: set[str] = set()
        problems: list[dict[str, Any]] = []
        for submission in submissions:
            slug = submission.get("titleSlug")
            if not slug or slug in seen:
                continue
            seen.add(slug)
            problems.append(
                {
                    "title": submission["title"],
                    "titleSlug": slug,
                    "difficulty": "Medium",
                    "topicTags": [],
                }
            )

        await self._enrich_problem_metadata(problems)
        return problems

    async def _fetch_all_solved_with_session(self) -> list[dict[str, Any]]:
        solved: list[dict[str, Any]] = []
        skip = 0
        page_size = 100

        while True:
            data = await self._graphql(
                USER_PROGRESS_QUESTIONS_QUERY,
                {
                    "filters": {
                        "skip": skip,
                        "limit": page_size,
                        "questionStatus": "SOLVED",
                    }
                },
                "userProgressQuestionList",
                referer="https://leetcode.com/progress/",
            )
            progress = data.get("userProgressQuestionList") or {}
            batch = progress.get("questions") or []
            solved.extend(batch)

            total = progress.get("totalNum") or 0
            skip += len(batch)
            if not batch or skip >= total:
                break

        return solved

    async def _enrich_problem_metadata(self, problems: list[dict[str, Any]]) -> None:
        async with httpx.AsyncClient(timeout=30.0) as client:
            for problem in problems:
                slug = problem["titleSlug"]
                payload = {
                    "query": QUESTION_META_QUERY,
                    "variables": {"titleSlug": slug},
                    "operationName": "questionMeta",
                }
                headers = {
                    "Content-Type": "application/json",
                    "User-Agent": USER_AGENT,
                }
                response = await client.post(LEETCODE_GRAPHQL_URL, json=payload, headers=headers)
                if response.status_code >= 400:
                    continue
                data = response.json().get("data") or {}
                question = data.get("question") or {}
                if question.get("difficulty"):
                    problem["difficulty"] = question["difficulty"]
                problem["topicTags"] = question.get("topicTags") or []


def total_solved_count(profile: dict[str, Any]) -> int:
    stats = (profile.get("submitStats") or {}).get("acSubmissionNum") or []
    for entry in stats:
        if entry.get("difficulty") == "All":
            return int(entry.get("count") or 0)
    return 0


def normalize_difficulty(value: str | None) -> str:
    if not value:
        return "medium"
    lowered = value.strip().lower()
    if lowered in {"easy", "medium", "hard"}:
        return lowered
    return "medium"


def slug_from_url(url: str | None) -> str | None:
    if not url:
        return None
    match = re.search(r"/problems/([a-z0-9-]+)", url, re.IGNORECASE)
    if match:
        return match.group(1).lower()
    return None
