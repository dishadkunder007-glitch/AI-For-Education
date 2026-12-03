"""In-memory PostgREST/Storage/Auth fake harness for isolated unit and API tests.

Clearly separated from live Supabase integration tests in test_supabase_live_integration.py.
"""

from __future__ import annotations

from copy import deepcopy
from datetime import datetime, timezone
from types import SimpleNamespace
from typing import Any, Dict, List, Optional
import uuid


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class FakeExecuteResult:
    def __init__(self, data: List[Dict[str, Any]], count: Optional[int] = None) -> None:
        self.data = data
        self.count = count


class FakeQueryBuilder:
    def __init__(self, db: Dict[str, List[Dict[str, Any]]], table_name: str) -> None:
        self.db = db
        self.table_name = table_name
        self._op = "select"
        self._filters: List[tuple[str, str, Any]] = []
        self._order_col: Optional[str] = None
        self._order_desc: bool = False
        self._range: Optional[tuple[int, int]] = None
        self._limit: Optional[int] = None
        self._payload: Any = None
        self._on_conflict: Optional[str] = None
        self._count_mode: Optional[str] = None

    def select(self, _columns: str = "*", count: Optional[str] = None) -> "FakeQueryBuilder":
        self._op = "select"
        self._count_mode = count
        return self

    def insert(self, payload: Any) -> "FakeQueryBuilder":
        self._op = "insert"
        self._payload = deepcopy(payload)
        return self

    def update(self, payload: Dict[str, Any]) -> "FakeQueryBuilder":
        self._op = "update"
        self._payload = deepcopy(payload)
        return self

    def upsert(self, payload: Any, on_conflict: Optional[str] = None) -> "FakeQueryBuilder":
        self._op = "upsert"
        self._payload = deepcopy(payload)
        self._on_conflict = on_conflict
        return self

    def delete(self) -> "FakeQueryBuilder":
        self._op = "delete"
        return self

    def eq(self, col: str, val: Any) -> "FakeQueryBuilder":
        self._filters.append(("eq", col, val))
        return self

    def ilike(self, col: str, pattern: str) -> "FakeQueryBuilder":
        self._filters.append(("ilike", col, pattern))
        return self

    def in_(self, col: str, values: List[Any]) -> "FakeQueryBuilder":
        self._filters.append(("in", col, list(values)))
        return self

    def order(self, col: str, desc: bool = False) -> "FakeQueryBuilder":
        self._order_col = col
        self._order_desc = desc
        return self

    def range(self, start: int, end: int) -> "FakeQueryBuilder":
        self._range = (start, end)
        return self

    def limit(self, count: int) -> "FakeQueryBuilder":
        self._limit = count
        return self

    def _matches(self, row: Dict[str, Any]) -> bool:
        for op, col, val in self._filters:
            row_val = row.get(col)
            if op == "eq":
                if str(row_val) != str(val) if isinstance(row_val, bool) is False and isinstance(val, bool) is False else row_val != val:
                    return False
            elif op == "ilike":
                needle = str(val).strip("%").lower()
                if needle not in str(row_val or "").lower():
                    return False
            elif op == "in":
                if str(row_val) not in [str(v) for v in val]:
                    return False
        return True

    def execute(self) -> FakeExecuteResult:
        rows = self.db.setdefault(self.table_name, [])

        if self._op == "select":
            matched = [deepcopy(r) for r in rows if self._matches(r)]
            total = len(matched) if self._count_mode == "exact" else None
            if self._order_col:
                matched.sort(
                    key=lambda r: (r.get(self._order_col) is None, r.get(self._order_col)),
                    reverse=self._order_desc,
                )
            if self._range is not None:
                start, end = self._range
                matched = matched[start : end + 1]
            if self._limit is not None:
                matched = matched[: self._limit]
            return FakeExecuteResult(matched, count=total)

        if self._op == "insert":
            items = self._payload if isinstance(self._payload, list) else [self._payload]
            inserted = []
            for item in items:
                record = deepcopy(item)
                record.setdefault("id", str(uuid.uuid4()))
                record.setdefault("created_at", _now_iso())
                record.setdefault("updated_at", _now_iso())
                rows.append(record)
                inserted.append(deepcopy(record))
            return FakeExecuteResult(inserted)

        if self._op == "update":
            updated = []
            for row in rows:
                if self._matches(row):
                    row.update(deepcopy(self._payload))
                    row["updated_at"] = _now_iso()
                    updated.append(deepcopy(row))
            return FakeExecuteResult(updated)

        if self._op == "upsert":
            items = self._payload if isinstance(self._payload, list) else [self._payload]
            conflict_cols = [c.strip() for c in (self._on_conflict or "id").split(",")]
            saved = []
            for item in items:
                match = None
                for existing in rows:
                    if all(str(existing.get(col)) == str(item.get(col)) for col in conflict_cols):
                        match = existing
                        break
                if match is not None:
                    match.update(deepcopy(item))
                    match["updated_at"] = _now_iso()
                    saved.append(deepcopy(match))
                else:
                    record = deepcopy(item)
                    record.setdefault("id", str(uuid.uuid4()))
                    record.setdefault("created_at", _now_iso())
                    record.setdefault("updated_at", _now_iso())
                    rows.append(record)
                    saved.append(deepcopy(record))
            return FakeExecuteResult(saved)

        if self._op == "delete":
            kept = []
            deleted = []
            for row in rows:
                if self._matches(row):
                    deleted.append(deepcopy(row))
                else:
                    kept.append(row)
            self.db[self.table_name] = kept
            return FakeExecuteResult(deleted)

        return FakeExecuteResult([])


class FakeStorageBucket:
    def __init__(self, bucket_store: Dict[str, bytes], bucket_name: str) -> None:
        self.bucket_store = bucket_store
        self.bucket_name = bucket_name

    def upload(self, path: str, file: bytes, file_options: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        self.bucket_store[f"{self.bucket_name}/{path}"] = file
        return {"path": path, "options": file_options or {}}

    def create_signed_url(self, path: str, expires_in: int) -> Dict[str, Any]:
        return {"signedURL": f"https://storage.fake.local/{self.bucket_name}/{path}?exp={expires_in}"}


class FakeStorageClient:
    def __init__(self) -> None:
        self.files: Dict[str, bytes] = {}

    def from_(self, bucket_name: str) -> FakeStorageBucket:
        return FakeStorageBucket(self.files, bucket_name)


class FakeSupabaseAuth:
    def __init__(self, users_by_email: Dict[str, Dict[str, Any]]) -> None:
        self.users_by_email = users_by_email
        self.recovery_calls: List[str] = []
        self.admin = SimpleNamespace(
            create_user=self._admin_create_user,
            sign_out=lambda token, scope="global": None,
        )

    def sign_up(self, credentials: Dict[str, Any]) -> Any:
        email = credentials["email"].lower()
        if email in self.users_by_email:
            raise RuntimeError("User already registered")
        uid = str(uuid.uuid4())
        meta = (credentials.get("options") or {}).get("data") or {}
        self.users_by_email[email] = {
            "id": uid,
            "email": email,
            "password": credentials["password"],
            "user_metadata": meta,
            "app_metadata": {},
            "email_confirmed_at": _now_iso(),
        }
        user_obj = SimpleNamespace(
            id=uid,
            email=email,
            user_metadata=meta,
            app_metadata={},
            email_confirmed_at=_now_iso(),
        )
        session_obj = SimpleNamespace(
            access_token=f"fake-access-{uid}",
            refresh_token=f"fake-refresh-{uid}",
            expires_in=3600,
        )
        return SimpleNamespace(user=user_obj, session=session_obj)

    def _admin_create_user(self, payload: Dict[str, Any]) -> Any:
        email = payload["email"].lower()
        if email in self.users_by_email:
            raise RuntimeError("User already exists")
        uid = str(uuid.uuid4())
        self.users_by_email[email] = {
            "id": uid,
            "email": email,
            "password": payload["password"],
            "user_metadata": payload.get("user_metadata") or {},
            "app_metadata": payload.get("app_metadata") or {},
            "email_confirmed_at": _now_iso(),
        }
        user_obj = SimpleNamespace(
            id=uid,
            email=email,
            user_metadata=payload.get("user_metadata") or {},
            app_metadata=payload.get("app_metadata") or {},
            email_confirmed_at=_now_iso(),
        )
        return SimpleNamespace(user=user_obj)

    def sign_in_with_password(self, credentials: Dict[str, Any]) -> Any:
        email = credentials["email"].lower()
        rec = self.users_by_email.get(email)
        if not rec or rec["password"] != credentials["password"]:
            raise RuntimeError("Invalid login credentials")
        user_obj = SimpleNamespace(
            id=rec["id"],
            email=email,
            user_metadata=rec["user_metadata"],
            app_metadata=rec["app_metadata"],
            email_confirmed_at=rec["email_confirmed_at"],
        )
        session_obj = SimpleNamespace(
            access_token=f"fake-access-{rec['id']}",
            refresh_token=f"fake-refresh-{rec['id']}",
            expires_in=3600,
        )
        return SimpleNamespace(user=user_obj, session=session_obj)

    def refresh_session(self, refresh_token: str) -> Any:
        if not refresh_token.startswith("fake-refresh-"):
            raise RuntimeError("Invalid refresh token")
        uid = refresh_token.replace("fake-refresh-", "", 1)
        user_obj = SimpleNamespace(id=uid, email="refreshed@anviksha.test", user_metadata={}, app_metadata={})
        session_obj = SimpleNamespace(
            access_token=f"fake-access-{uid}",
            refresh_token=f"fake-refresh-{uid}",
            expires_in=3600,
        )
        return SimpleNamespace(user=user_obj, session=session_obj)

    def reset_password_for_email(self, email: str, options: Optional[Dict[str, Any]] = None) -> None:
        self.recovery_calls.append(email.lower())

    def resend(self, credentials: Dict[str, Any]) -> Any:
        return SimpleNamespace(message_id="fake-msg-1")


class FakeSupabaseClient:
    def __init__(
        self,
        db: Dict[str, List[Dict[str, Any]]],
        auth: FakeSupabaseAuth,
        storage: FakeStorageClient,
    ) -> None:
        self.db = db
        self.auth = auth
        self.storage = storage

    def table(self, name: str) -> FakeQueryBuilder:
        return FakeQueryBuilder(self.db, name)


class FakeSupabaseManager:
    def __init__(self) -> None:
        self.db: Dict[str, List[Dict[str, Any]]] = {
            "education_levels": [],
            "education_boards": [],
            "academic_streams": [],
            "courses": [],
            "subjects": [],
            "chapters": [],
            "topics": [],
            "profiles": [],
            "parent_child_relationships": [],
            "parent_consents": [],
            "resource_categories": [],
            "learning_materials": [],
            "resource_bookmarks": [],
            "assessments": [],
            "questions": [],
            "answer_options": [],
            "assessment_results": [],
            "student_answers": [],
            "learning_progress": [],
            "topic_mastery": [],
            "ai_recommendations": [],
            "user_activity": [],
            "ai_tutor_interactions": [],
            "platform_moderation_settings": [],
        }
        self.users_by_email: Dict[str, Dict[str, Any]] = {}
        self.auth = FakeSupabaseAuth(self.users_by_email)
        self.storage = FakeStorageClient()
        self.client = FakeSupabaseClient(self.db, self.auth, self.storage)

    def get_anon_client(self) -> FakeSupabaseClient:
        return self.client

    def get_user_client(self, _access_token: str) -> FakeSupabaseClient:
        return self.client

    def get_admin_client(self) -> FakeSupabaseClient:
        return self.client

    def check_connection(self) -> Dict[str, Any]:
        return {"configured": True, "connected": True, "secret_key_configured": True, "message": "Fake test manager"}
