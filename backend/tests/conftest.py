"""Shared pytest fixtures with an isolated async in-memory MongoDB-compatible store."""

import copy
import re
from datetime import datetime, timezone
from typing import Any

import pytest
import pytest_asyncio
from bson import ObjectId
from httpx import ASGITransport, AsyncClient
from pymongo.errors import DuplicateKeyError

from app.core.database import db_manager
from app.core.rate_limit import rate_limiter
from app.main import app

pytest_plugins = ["tests.qa_json_plugin"]


def _normalize_dt(value: Any) -> Any:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    return value


def _match_condition(doc_val: Any, cond: Any) -> bool:
    if isinstance(cond, dict):
        if "$regex" in cond:
            pattern = cond["$regex"]
            flags = re.IGNORECASE if "i" in cond.get("$options", "") else 0
            if isinstance(doc_val, list):
                return any(re.search(pattern, str(item), flags) for item in doc_val)
            return bool(doc_val is not None and re.search(pattern, str(doc_val), flags))
        for op, target in cond.items():
            left = _normalize_dt(doc_val)
            right = _normalize_dt(target)
            if op == "$gte":
                if left is None or not (left >= right):
                    return False
            elif op == "$gt":
                if left is None or not (left > right):
                    return False
            elif op == "$lte":
                if left is None or not (left <= right):
                    return False
            elif op == "$lt":
                if left is None or not (left < right):
                    return False
            elif op == "$in":
                if doc_val not in target:
                    return False
            elif op == "$ne":
                if doc_val == target:
                    return False
            else:
                raise NotImplementedError(f"Unsupported operator: {op}")
        return True
    if isinstance(doc_val, list) and not isinstance(cond, list):
        return cond in doc_val
    return doc_val == cond


def _matches_query(doc: dict[str, Any], query: dict[str, Any]) -> bool:
    for key, value in query.items():
        if key == "$or":
            if not any(_matches_query(doc, branch) for branch in value):
                return False
            continue
        if not _match_condition(doc.get(key), value):
            return False
    return True


class _InsertOneResult:
    def __init__(self, inserted_id: ObjectId) -> None:
        self.inserted_id = inserted_id


class _DeleteResult:
    def __init__(self, deleted_count: int) -> None:
        self.deleted_count = deleted_count


class _UpdateResult:
    def __init__(self, matched_count: int, modified_count: int) -> None:
        self.matched_count = matched_count
        self.modified_count = modified_count


class InMemoryCursor:
    def __init__(self, docs: list[dict[str, Any]]) -> None:
        self._docs = docs

    def sort(self, field: str, direction: int = 1) -> "InMemoryCursor":
        def sort_key(doc: dict[str, Any]):
            val = _normalize_dt(doc.get(field))
            if val is None:
                return (1, "")
            return (0, val)

        self._docs.sort(key=sort_key, reverse=(direction < 0))
        return self

    def skip(self, count: int) -> "InMemoryCursor":
        self._docs = self._docs[count:]
        return self

    def limit(self, count: int) -> "InMemoryCursor":
        if count is not None and count >= 0:
            self._docs = self._docs[:count]
        return self

    async def to_list(self, length: int | None = None) -> list[dict[str, Any]]:
        if length is None:
            return [copy.deepcopy(d) for d in self._docs]
        return [copy.deepcopy(d) for d in self._docs[:length]]


class InMemoryCollection:
    def __init__(self, name: str) -> None:
        self.name = name
        self._docs: list[dict[str, Any]] = []
        self._unique_fields: list[str] = []

    async def create_index(self, keys, unique: bool = False, **_kwargs) -> str:
        if unique and len(keys) == 1:
            field = keys[0][0]
            if field not in self._unique_fields:
                self._unique_fields.append(field)
        return "in_memory_idx"

    async def insert_one(self, doc: dict[str, Any]) -> _InsertOneResult:
        new_doc = copy.deepcopy(doc)
        new_doc.setdefault("_id", ObjectId())
        for field in self._unique_fields:
            if any(existing.get(field) == new_doc.get(field) for existing in self._docs):
                raise DuplicateKeyError(f"Duplicate key on {self.name}.{field}")
        self._docs.append(new_doc)
        return _InsertOneResult(new_doc["_id"])

    async def find_one(self, query: dict[str, Any]) -> dict[str, Any] | None:
        for doc in self._docs:
            if _matches_query(doc, query):
                return copy.deepcopy(doc)
        return None

    def find(self, query: dict[str, Any] | None = None) -> InMemoryCursor:
        q = query or {}
        matched = [copy.deepcopy(d) for d in self._docs if _matches_query(d, q)]
        return InMemoryCursor(matched)

    async def count_documents(self, query: dict[str, Any] | None = None) -> int:
        q = query or {}
        return sum(1 for d in self._docs if _matches_query(d, q))

    async def update_one(self, query: dict[str, Any], update: dict[str, Any]) -> _UpdateResult:
        for doc in self._docs:
            if _matches_query(doc, query):
                if "$set" in update:
                    for k, v in update["$set"].items():
                        doc[k] = copy.deepcopy(v)
                return _UpdateResult(1, 1)
        return _UpdateResult(0, 0)

    async def update_many(self, query: dict[str, Any], update: dict[str, Any]) -> _UpdateResult:
        modified = 0
        for doc in self._docs:
            if _matches_query(doc, query):
                if "$set" in update:
                    for k, v in update["$set"].items():
                        doc[k] = copy.deepcopy(v)
                modified += 1
        return _UpdateResult(modified, modified)

    async def delete_one(self, query: dict[str, Any]) -> _DeleteResult:
        for idx, doc in enumerate(self._docs):
            if _matches_query(doc, query):
                del self._docs[idx]
                return _DeleteResult(1)
        return _DeleteResult(0)

    async def delete_many(self, query: dict[str, Any]) -> _DeleteResult:
        before = len(self._docs)
        self._docs = [d for d in self._docs if not _matches_query(d, query)]
        return _DeleteResult(before - len(self._docs))


class InMemoryDatabase:
    def __init__(self) -> None:
        self._collections: dict[str, InMemoryCollection] = {}

    def __getitem__(self, name: str) -> InMemoryCollection:
        if name not in self._collections:
            self._collections[name] = InMemoryCollection(name)
        return self._collections[name]


@pytest_asyncio.fixture
async def test_db():
    db = InMemoryDatabase()
    await db_manager.ensure_indexes(db)
    db_manager.set_database_override(db)
    rate_limiter.reset()
    try:
        yield db
    finally:
        db_manager.set_database_override(None)
        rate_limiter.reset()


@pytest_asyncio.fixture
async def client(test_db):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac


async def register_and_get_headers(
    client: AsyncClient,
    *,
    name: str,
    email: str,
    password: str = "SecurePass123",
    client_type: str = "web",
) -> tuple[dict[str, str], dict[str, Any]]:
    res = await client.post(
        "/api/auth/register",
        json={
            "name": name,
            "email": email,
            "password": password,
            "client_type": client_type,
        },
    )
    assert res.status_code == 201, res.text
    data = res.json()
    headers = {"Authorization": f"Bearer {data['access_token']}"}
    return headers, data
