"""Client CRUD endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
import uuid

from app.core.database import get_db
from app.models.client import Client, Document
from app.schemas.client import ClientCreate, ClientUpdate, ClientOut
from app.lib.utils import pick_avatar_color

router = APIRouter(prefix="/clients", tags=["Clients"])


@router.get("", response_model=list[ClientOut])
async def list_clients(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Client).order_by(Client.last_activity.desc()))
    clients = result.scalars().all()

    out = []
    for c in clients:
        doc_count_result = await db.execute(
            select(func.count()).select_from(Document).where(Document.client_id == c.id)
        )
        doc_count = doc_count_result.scalar() or 0
        out.append(ClientOut(
            id=c.id,
            name=c.name,
            description=c.description,
            industry=c.industry,
            avatar_color=c.avatar_color,
            document_count=doc_count,
            last_activity=c.last_activity,
            created_at=c.created_at,
            status=c.status,
        ))
    return out


@router.post("", response_model=ClientOut, status_code=status.HTTP_201_CREATED)
async def create_client(payload: ClientCreate, db: AsyncSession = Depends(get_db)):
    client = Client(
        id=str(uuid.uuid4()),
        name=payload.name,
        description=payload.description,
        industry=payload.industry,
        avatar_color=pick_avatar_color(payload.name),
        vector_namespace=f"client-{uuid.uuid4().hex[:12]}",
    )
    db.add(client)
    await db.flush()
    return ClientOut(
        id=client.id,
        name=client.name,
        description=client.description,
        industry=client.industry,
        avatar_color=client.avatar_color,
        document_count=0,
        last_activity=client.last_activity,
        created_at=client.created_at,
        status=client.status,
    )


@router.get("/{client_id}", response_model=ClientOut)
async def get_client(client_id: str, db: AsyncSession = Depends(get_db)):
    client = await _get_or_404(client_id, db)
    doc_count_result = await db.execute(
        select(func.count()).select_from(Document).where(Document.client_id == client_id)
    )
    doc_count = doc_count_result.scalar() or 0
    return ClientOut(
        id=client.id,
        name=client.name,
        description=client.description,
        industry=client.industry,
        avatar_color=client.avatar_color,
        document_count=doc_count,
        last_activity=client.last_activity,
        created_at=client.created_at,
        status=client.status,
    )


@router.patch("/{client_id}", response_model=ClientOut)
async def update_client(
    client_id: str, payload: ClientUpdate, db: AsyncSession = Depends(get_db)
):
    client = await _get_or_404(client_id, db)
    for k, v in payload.model_dump(exclude_none=True).items():
        setattr(client, k, v)
    await db.flush()
    return ClientOut(
        id=client.id, name=client.name, description=client.description,
        industry=client.industry, avatar_color=client.avatar_color,
        document_count=0, last_activity=client.last_activity,
        created_at=client.created_at, status=client.status,
    )


@router.delete("/{client_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_client(client_id: str, db: AsyncSession = Depends(get_db)):
    client = await _get_or_404(client_id, db)
    await db.delete(client)


async def _get_or_404(client_id: str, db: AsyncSession) -> Client:
    result = await db.execute(select(Client).where(Client.id == client_id))
    client = result.scalar_one_or_none()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client
