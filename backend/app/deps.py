"""Dependency injection: sesi DB dan kreator terautentikasi."""
from typing import Annotated

from fastapi import Depends, Header
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .db import get_session
from .errors import UnauthorizedError
from .models import Creator
from .security import decode_access_token

SessionDep = Annotated[AsyncSession, Depends(get_session)]


async def get_current_creator(
    session: SessionDep,
    authorization: Annotated[str | None, Header()] = None,
) -> Creator:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise UnauthorizedError("Header Authorization tidak ada")

    token = authorization.split(" ", 1)[1].strip()
    creator_id = decode_access_token(token)

    creator = await session.scalar(
        select(Creator).where(Creator.id == creator_id, Creator.deleted_at.is_(None))
    )
    if creator is None:
        raise UnauthorizedError("Kreator tidak ditemukan")
    if creator.status != "active":
        raise UnauthorizedError("Akun tidak aktif")
    return creator


CurrentCreator = Annotated[Creator, Depends(get_current_creator)]
