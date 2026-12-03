"""Parent-child relationship verification, consent, and family progress guardrails."""

from __future__ import annotations

from datetime import datetime, timezone
import hashlib
import hmac
import secrets
from typing import Any, List, Optional
from uuid import UUID

from app.core.exceptions import AuthorizationError, ConflictError, NotFoundError, ValidationError
from app.models.enums import ConsentStatus, RelationshipStatus, UserRole
from app.repositories.parent_repo import ParentChildRepository, ParentConsentRepository
from app.repositories.profile_repo import ProfileRepository
from app.repositories.progress_repo import UserActivityRepository
from app.schemas.parent import (
    ChildLinkRequestCreate,
    ChildLinkVerifyRequest,
    ParentChildRelationshipResponse,
    ParentConsentResponse,
    ParentConsentUpsertRequest,
)


def _hash_code(code: str) -> str:
    return hashlib.sha256(code.strip().upper().encode("utf-8")).hexdigest()


class ParentService:
    """Enforces strict verification before allowing any parent access to child data."""

    def __init__(self, user_client: Any, admin_client: Optional[Any] = None) -> None:
        self.user_client = user_client
        self.admin_client = admin_client or user_client
        self.relationships = ParentChildRepository(user_client)
        self.admin_relationships = ParentChildRepository(self.admin_client)
        self.consents = ParentConsentRepository(user_client)
        self.profiles = ProfileRepository(self.admin_client)
        self.activities = UserActivityRepository(self.admin_client)

    def ensure_verified_parent_of(self, parent_id: UUID | str, student_id: UUID | str) -> None:
        """Raise 403 unless parent has an active, verified relationship with student."""
        pair = self.relationships.get_pair(parent_id, student_id)
        if not pair:
            raise AuthorizationError("No relationship exists with this student.")
        if pair.get("verification_status") != RelationshipStatus.VERIFIED.value or pair.get("revoked_at"):
            raise AuthorizationError("Parent-child relationship is not verified or has been revoked.")

    def request_child_link(
        self,
        parent_id: UUID | str,
        payload: ChildLinkRequestCreate,
    ) -> ParentChildRelationshipResponse:
        student = self.profiles.get_by_email(str(payload.student_email))
        if not student:
            raise NotFoundError("No student account found for that email address.")
        if student.get("role") != UserRole.STUDENT.value:
            raise ValidationError("Target user account is not a student.")
        if str(student["id"]) == str(parent_id):
            raise ValidationError("Cannot link your own account as a child.")

        existing = self.admin_relationships.get_pair(parent_id, student["id"])
        if existing and existing.get("verification_status") in (
            RelationshipStatus.PENDING.value,
            RelationshipStatus.VERIFIED.value,
        ):
            raise ConflictError("A pending or verified relationship already exists for this student.")

        raw_code = secrets.token_hex(4).upper()
        code_hash = _hash_code(raw_code)

        if existing:
            saved = self.admin_relationships.update_by_id(
                existing["id"],
                {
                    "relationship_type": payload.relationship_type,
                    "verification_status": RelationshipStatus.PENDING.value,
                    "verification_code_hash": code_hash,
                    "revoked_at": None,
                    "verified_at": None,
                    "verified_by": None,
                },
            )
        else:
            saved = self.relationships.insert_one(
                {
                    "parent_id": str(parent_id),
                    "student_id": str(student["id"]),
                    "relationship_type": payload.relationship_type,
                    "verification_status": RelationshipStatus.PENDING.value,
                    "verification_code_hash": code_hash,
                }
            )

        return ParentChildRelationshipResponse(
            **saved,
            student_name=student.get("full_name"),
            student_email=student.get("email"),
            verification_code=raw_code,
        )

    def verify_child_link_with_code(
        self,
        actor_id: UUID | str,
        actor_role: UserRole,
        payload: ChildLinkVerifyRequest,
    ) -> ParentChildRelationshipResponse:
        rel = self.admin_relationships.get_or_404(payload.relationship_id, label="Parent-child link request")
        if actor_role != UserRole.ADMIN and str(rel["student_id"]) != str(actor_id) and str(rel["parent_id"]) != str(actor_id):
            raise AuthorizationError("Not authorized to verify this relationship.")
        if rel.get("verification_status") == RelationshipStatus.VERIFIED.value:
            return ParentChildRelationshipResponse(**rel)

        stored_hash = rel.get("verification_code_hash") or ""
        provided_hash = _hash_code(payload.verification_code)
        if not stored_hash or not hmac.compare_digest(stored_hash, provided_hash):
            raise ValidationError("Invalid verification code.")

        updated = self.admin_relationships.update_by_id(
            rel["id"],
            {
                "verification_status": RelationshipStatus.VERIFIED.value,
                "verified_by": str(actor_id),
                "verified_at": datetime.now(timezone.utc).isoformat(),
                "verification_code_hash": None,
                "revoked_at": None,
            },
        )
        return ParentChildRelationshipResponse(**updated)

    def decide_relationship(
        self,
        actor_id: UUID | str,
        actor_role: UserRole,
        relationship_id: UUID,
        action: str,
    ) -> ParentChildRelationshipResponse:
        rel = self.admin_relationships.get_or_404(relationship_id, label="Parent-child link")
        is_student = str(rel["student_id"]) == str(actor_id)
        is_parent = str(rel["parent_id"]) == str(actor_id)

        if action in ("verify", "reject"):
            if not (is_student or actor_role == UserRole.ADMIN):
                raise AuthorizationError("Only the linked student or an admin can approve or reject link requests.")
            new_status = RelationshipStatus.VERIFIED.value if action == "verify" else RelationshipStatus.REJECTED.value
            updates = {
                "verification_status": new_status,
                "verified_by": str(actor_id) if action == "verify" else None,
                "verified_at": datetime.now(timezone.utc).isoformat() if action == "verify" else None,
                "verification_code_hash": None,
            }
            updated = self.admin_relationships.update_by_id(relationship_id, updates)
            return ParentChildRelationshipResponse(**updated)

        if action == "revoke":
            if not (is_student or is_parent or actor_role == UserRole.ADMIN):
                raise AuthorizationError("Not authorized to revoke this relationship.")
            updated = self.admin_relationships.update_by_id(
                relationship_id,
                {
                    "verification_status": RelationshipStatus.REVOKED.value,
                    "revoked_at": datetime.now(timezone.utc).isoformat(),
                },
            )
            return ParentChildRelationshipResponse(**updated)

        raise ValidationError("Unsupported relationship action.")

    def list_parent_children(
        self,
        parent_id: UUID | str,
        *,
        only_verified: bool = False,
    ) -> List[ParentChildRelationshipResponse]:
        status_filter = RelationshipStatus.VERIFIED.value if only_verified else None
        rows = self.relationships.list_for_parent(parent_id, verification_status=status_filter)
        student_ids = [r["student_id"] for r in rows]
        student_profiles = {p["id"]: p for p in self.profiles.get_by_ids(student_ids)}
        results: List[ParentChildRelationshipResponse] = []
        for row in rows:
            sp = student_profiles.get(row["student_id"], {})
            results.append(
                ParentChildRelationshipResponse(
                    **row,
                    student_name=sp.get("full_name"),
                    student_email=sp.get("email"),
                )
            )
        return results

    def list_student_link_requests(self, student_id: UUID | str) -> List[ParentChildRelationshipResponse]:
        rows = self.relationships.list_for_student(student_id)
        return [ParentChildRelationshipResponse(**row) for row in rows]

    def upsert_consent(
        self,
        parent_id: UUID | str,
        payload: ParentConsentUpsertRequest,
    ) -> ParentConsentResponse:
        self.ensure_verified_parent_of(parent_id, payload.student_id)
        now_iso = datetime.now(timezone.utc).isoformat()
        saved = self.consents.upsert_consent(
            {
                "parent_id": str(parent_id),
                "student_id": str(payload.student_id),
                "consent_type": payload.consent_type,
                "consent_status": payload.consent_status.value,
                "notes": payload.notes,
                "consent_date": now_iso,
                "revoked_at": now_iso if payload.consent_status == ConsentStatus.REVOKED else None,
            }
        )
        return ParentConsentResponse(**saved)

    def list_consents(self, parent_id: UUID | str, student_id: UUID) -> List[ParentConsentResponse]:
        self.ensure_verified_parent_of(parent_id, student_id)
        rows = self.consents.list_for_pair(parent_id, student_id)
        return [ParentConsentResponse(**row) for row in rows]
