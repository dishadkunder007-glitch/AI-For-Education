"""Secure Supabase Storage service with file type, size, and path-traversal validation."""

from __future__ import annotations

from pathlib import Path
import re
from typing import Any, Dict, Optional
import uuid

from app.core.config import Settings, get_settings
from app.core.exceptions import ExternalServiceError, ValidationError
from app.schemas.resource import StorageSignedUrlResponse, StorageUploadResponse


ALLOWED_MATERIAL_EXTENSIONS: Dict[str, str] = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".mp4": "video/mp4",
}

ALLOWED_AVATAR_EXTENSIONS: Dict[str, str] = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
}

_SAFE_SEGMENT_RE = re.compile(r"^[A-Za-z0-9._-]+$")


def sanitize_storage_path(raw_path: str) -> str:
    """Normalize and validate storage object paths against traversal attacks."""
    cleaned = raw_path.strip().replace("\\", "/").lstrip("/")
    if not cleaned or ".." in cleaned.split("/"):
        raise ValidationError("Invalid storage file path.")
    segments = [seg for seg in cleaned.split("/") if seg]
    if not segments or any(not _SAFE_SEGMENT_RE.match(seg) for seg in segments):
        raise ValidationError("Storage path contains invalid characters.")
    return "/".join(segments)


class StorageService:
    """Manages private Supabase Storage uploads and signed URLs."""

    def __init__(self, client: Any, settings: Optional[Settings] = None) -> None:
        self.client = client
        self.settings = settings or get_settings()

    def validate_upload(
        self,
        *,
        filename: str,
        content_type: Optional[str],
        content: bytes,
        avatar_only: bool = False,
    ) -> str:
        if not filename:
            raise ValidationError("Filename is required.")
        ext = Path(filename).suffix.lower()
        allowed = ALLOWED_AVATAR_EXTENSIONS if avatar_only else ALLOWED_MATERIAL_EXTENSIONS
        if ext not in allowed:
            raise ValidationError(
                f"Unsupported file type '{ext}'. Allowed extensions: {', '.join(sorted(allowed))}."
            )
        expected_mime = allowed[ext]
        if content_type and content_type.lower() != expected_mime:
            # Permit image/jpg alias for image/jpeg
            if not (ext in (".jpg", ".jpeg") and content_type.lower() == "image/jpg"):
                raise ValidationError(
                    f"MIME type '{content_type}' does not match file extension '{ext}'."
                )
        if not content:
            raise ValidationError("Uploaded file is empty.")
        max_bytes = 5 * 1024 * 1024 if avatar_only else self.settings.max_upload_bytes
        if len(content) > max_bytes:
            raise ValidationError(f"File exceeds maximum allowed size of {max_bytes // (1024 * 1024)} MB.")
        return expected_mime

    def upload_learning_material(
        self,
        *,
        filename: str,
        content_type: Optional[str],
        content: bytes,
        folder: str = "materials",
    ) -> StorageUploadResponse:
        verified_mime = self.validate_upload(
            filename=filename,
            content_type=content_type,
            content=content,
            avatar_only=False,
        )
        safe_name = sanitize_storage_path(Path(filename).name)
        safe_folder = sanitize_storage_path(folder)
        object_path = f"{safe_folder}/{uuid.uuid4().hex}_{safe_name}"
        bucket = self.settings.SUPABASE_STORAGE_BUCKET

        try:
            self.client.storage.from_(bucket).upload(
                path=object_path,
                file=content,
                file_options={"content-type": verified_mime, "upsert": "false"},
            )
        except Exception as exc:
            raise ExternalServiceError("Failed to upload file to Supabase Storage.") from exc

        return StorageUploadResponse(
            bucket=bucket,
            path=object_path,
            content_type=verified_mime,
            size_bytes=len(content),
        )

    def create_signed_download_url(
        self,
        *,
        bucket: Optional[str],
        object_path: str,
        expires_in_seconds: int = 300,
    ) -> StorageSignedUrlResponse:
        target_bucket = bucket or self.settings.SUPABASE_STORAGE_BUCKET
        safe_path = sanitize_storage_path(object_path)
        try:
            resp = self.client.storage.from_(target_bucket).create_signed_url(
                safe_path,
                expires_in_seconds,
            )
        except Exception as exc:
            raise ExternalServiceError("Failed to generate signed download URL.") from exc

        signed_url = ""
        if isinstance(resp, dict):
            signed_url = resp.get("signedURL") or resp.get("signedUrl") or ""
        else:
            signed_url = getattr(resp, "signed_url", "") or getattr(resp, "signedURL", "")
        if not signed_url:
            raise ExternalServiceError("Supabase Storage did not return a signed URL.")

        return StorageSignedUrlResponse(
            bucket=target_bucket,
            path=safe_path,
            signed_url=signed_url,
            expires_in_seconds=expires_in_seconds,
        )
