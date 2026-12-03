"""Supabase JWT verification (JWKS asymmetric + HS256 / Auth API fallback) and token helpers."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, Optional

import jwt
from jwt import PyJWKClient
from jwt.exceptions import ExpiredSignatureError, InvalidTokenError, PyJWKClientError

from app.core.config import Settings, get_settings
from app.core.exceptions import AuthenticationError, ConfigurationError


ALLOWED_ASYMMETRIC_ALGS = {"ES256", "RS256", "EdDSA"}
ALLOWED_SYMMETRIC_ALGS = {"HS256"}


@dataclass(frozen=True)
class VerifiedTokenClaims:
    """Verified identity claims extracted from a Supabase access token."""

    user_id: str
    email: Optional[str]
    role_claim: Optional[str]
    app_metadata: Dict[str, Any]
    user_metadata: Dict[str, Any]
    raw_claims: Dict[str, Any]
    access_token: str


class SupabaseJWTVerifier:
    """Validates Supabase Auth JWT access tokens securely without trusting client claims."""

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()
        self._jwk_client: Optional[PyJWKClient] = None

    @property
    def jwks_url(self) -> str:
        return f"{self.settings.SUPABASE_URL}/auth/v1/.well-known/jwks.json"

    @property
    def expected_issuer(self) -> str:
        return f"{self.settings.SUPABASE_URL}/auth/v1"

    def _get_jwk_client(self) -> PyJWKClient:
        if self._jwk_client is None:
            self._jwk_client = PyJWKClient(
                self.jwks_url,
                cache_keys=True,
                lifespan=3600,
            )
        return self._jwk_client

    def verify_access_token(
        self,
        token: str,
        supabase_client: Any = None,
    ) -> VerifiedTokenClaims:
        """Validate a Supabase JWT and return verified claims.

        Supports:
        - Asymmetric Supabase JWT signing keys (ES256 / RS256 / EdDSA) via JWKS.
        - Legacy HS256 JWTs verified via SUPABASE_JWT_SECRET (or Supabase Auth `get_user`).
        """
        if not token or not token.strip():
            raise AuthenticationError("Missing authentication bearer token.")

        cleaned_token = token.strip()
        if not self.settings.is_supabase_configured:
            raise ConfigurationError(
                "Supabase authentication is not configured on the server. "
                "Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in backend/.env."
            )

        try:
            header = jwt.get_unverified_header(cleaned_token)
        except InvalidTokenError as exc:
            raise AuthenticationError("Malformed authentication token.") from exc

        alg = header.get("alg")
        if not alg or alg == "none":
            raise AuthenticationError("Unsupported or missing token signing algorithm.")

        claims: Dict[str, Any]
        if alg in ALLOWED_ASYMMETRIC_ALGS and header.get("kid"):
            claims = self._verify_asymmetric(cleaned_token, alg)
        elif alg in ALLOWED_SYMMETRIC_ALGS:
            claims = self._verify_hs256(cleaned_token, supabase_client=supabase_client)
        else:
            raise AuthenticationError("Unsupported token signing algorithm.")

        subject = claims.get("sub")
        if not subject or not isinstance(subject, str):
            raise AuthenticationError("Token missing subject identifier.")

        return VerifiedTokenClaims(
            user_id=subject,
            email=claims.get("email"),
            role_claim=claims.get("role"),
            app_metadata=claims.get("app_metadata") or {},
            user_metadata=claims.get("user_metadata") or {},
            raw_claims=claims,
            access_token=cleaned_token,
        )

    def _verify_asymmetric(self, token: str, alg: str) -> Dict[str, Any]:
        try:
            signing_key = self._get_jwk_client().get_signing_key_from_jwt(token)
            return jwt.decode(
                token,
                signing_key.key,
                algorithms=[alg],
                audience="authenticated",
                issuer=self.expected_issuer,
                options={"require": ["exp", "sub", "aud", "iss"]},
            )
        except ExpiredSignatureError as exc:
            raise AuthenticationError("Authentication token has expired.") from exc
        except PyJWKClientError as exc:
            raise AuthenticationError("Unable to verify token signing key.") from exc
        except InvalidTokenError as exc:
            raise AuthenticationError("Invalid authentication token.") from exc

    def _verify_hs256(self, token: str, supabase_client: Any = None) -> Dict[str, Any]:
        jwt_secret = (self.settings.SUPABASE_JWT_SECRET or "").strip()
        if jwt_secret:
            try:
                return jwt.decode(
                    token,
                    jwt_secret,
                    algorithms=["HS256"],
                    audience="authenticated",
                    issuer=self.expected_issuer,
                    options={"require": ["exp", "sub", "aud", "iss"]},
                )
            except ExpiredSignatureError as exc:
                raise AuthenticationError("Authentication token has expired.") from exc
            except InvalidTokenError as exc:
                raise AuthenticationError("Invalid authentication token.") from exc

        # Fallback: validate token directly against Supabase Auth server when JWT secret is omitted
        if supabase_client is None:
            from app.database.supabase import get_supabase_manager

            supabase_client = get_supabase_manager().get_anon_client()

        try:
            # First validate expiration & structure before remote Auth check
            unverified_claims = jwt.decode(
                token,
                options={"verify_signature": False, "verify_exp": True},
                algorithms=["HS256"],
            )
            user_resp = supabase_client.auth.get_user(token)
            user = getattr(user_resp, "user", None)
            if user is None:
                raise AuthenticationError("Invalid or revoked authentication token.")
            user_id = str(getattr(user, "id", ""))
            if not user_id or user_id != unverified_claims.get("sub"):
                raise AuthenticationError("Token subject mismatch.")
            unverified_claims["email"] = getattr(user, "email", unverified_claims.get("email"))
            unverified_claims["app_metadata"] = getattr(user, "app_metadata", {}) or {}
            unverified_claims["user_metadata"] = getattr(user, "user_metadata", {}) or {}
            return unverified_claims
        except ExpiredSignatureError as exc:
            raise AuthenticationError("Authentication token has expired.") from exc
        except AuthenticationError:
            raise
        except Exception as exc:
            raise AuthenticationError("Invalid or expired authentication token.") from exc
