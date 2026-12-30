from typing import Optional
import jwt
from fastapi import Header, HTTPException, status
from pydantic import BaseModel

from app.core.config import settings


class CurrentUser(BaseModel):
    id: str
    email: str
    role: str
    full_name: str = "Demo User"


# In-memory dev users for local testing / MVP when JWT secret is not set
DEV_USERS = {
    "dev-employee-token": CurrentUser(
        id="11111111-1111-1111-1111-111111111111",
        email="employee@neutral-ai.com",
        role="employee",
        full_name="Alice Employee",
    ),
    "dev-finance-token": CurrentUser(
        id="22222222-2222-2222-2222-222222222222",
        email="finance@neutral-ai.com",
        role="finance",
        full_name="Bob Finance",
    ),
    "dev-management-token": CurrentUser(
        id="33333333-3333-3333-3333-333333333333",
        email="management@neutral-ai.com",
        role="management",
        full_name="Carol Management",
    ),
    "dev-admin-token": CurrentUser(
        id="44444444-4444-4444-4444-444444444444",
        email="admin@neutral-ai.com",
        role="admin",
        full_name="Dave Admin",
    ),
}


def get_current_user(authorization: Optional[str] = Header(default=None)) -> CurrentUser:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header",
        )

    token = authorization.removeprefix("Bearer ").strip()

    if settings.allow_dev_auth_bypass and token in DEV_USERS:
        return DEV_USERS[token]

    if not settings.supabase_jwt_secret:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="JWT verification not configured",
        )

    try:
        payload = jwt.decode(
            token,
            settings.supabase_jwt_secret,
            algorithms=["HS256"],
            audience="authenticated",
        )
        user_id = payload.get("sub")
        email = payload.get("email", "")
        role = payload.get("app_metadata", {}).get("role", "employee")
        if not user_id:
            raise ValueError("Missing sub claim")
        return CurrentUser(id=user_id, email=email, role=role)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid token: {exc}",
        ) from exc


def require_roles(*allowed_roles: str):
    def _checker(user: CurrentUser) -> CurrentUser:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{user.role}' is not authorized. Required: {allowed_roles}",
            )
        return user

    return _checker
