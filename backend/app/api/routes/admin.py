"""Admin settings and integration management endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import encrypt_value, decrypt_value, mask_value
from app.models.client import AdminSettings
from app.schemas.client import AdminSettingsUpdate, AdminSettingsOut, IntegrationTestResult

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/settings", response_model=AdminSettingsOut)
async def get_settings(db: AsyncSession = Depends(get_db)):
    settings = await _get_or_create_settings(db)
    return AdminSettingsOut(
        openai_api_key=mask_value(decrypt_value(settings.openai_api_key_enc or "")) or None,
        openai_model=settings.openai_model,
        pinecone_environment=settings.pinecone_environment,
        pinecone_index=settings.pinecone_index,
        google_client_id=mask_value(decrypt_value(settings.google_client_id_enc or "")) or None,
        aws_bucket=settings.aws_bucket,
        aws_region=settings.aws_region,
        updated_at=settings.updated_at,
    )


@router.patch("/settings", response_model=AdminSettingsOut)
async def update_settings(payload: AdminSettingsUpdate, db: AsyncSession = Depends(get_db)):
    settings_row = await _get_or_create_settings(db)

    if payload.openai_api_key is not None:
        settings_row.openai_api_key_enc = encrypt_value(payload.openai_api_key)
    if payload.openai_model is not None:
        settings_row.openai_model = payload.openai_model
    if payload.pinecone_api_key is not None:
        settings_row.pinecone_api_key_enc = encrypt_value(payload.pinecone_api_key)
    if payload.pinecone_environment is not None:
        settings_row.pinecone_environment = payload.pinecone_environment
    if payload.pinecone_index is not None:
        settings_row.pinecone_index = payload.pinecone_index
    if payload.google_client_id is not None:
        settings_row.google_client_id_enc = encrypt_value(payload.google_client_id)
    if payload.google_client_secret is not None:
        settings_row.google_client_secret_enc = encrypt_value(payload.google_client_secret)
    if payload.google_api_key is not None:
        settings_row.google_api_key_enc = encrypt_value(payload.google_api_key)
    if payload.aws_access_key is not None:
        settings_row.aws_access_key_enc = encrypt_value(payload.aws_access_key)
    if payload.aws_secret_key is not None:
        settings_row.aws_secret_key_enc = encrypt_value(payload.aws_secret_key)
    if payload.aws_bucket is not None:
        settings_row.aws_bucket = payload.aws_bucket
    if payload.aws_region is not None:
        settings_row.aws_region = payload.aws_region

    await db.flush()

    return AdminSettingsOut(
        openai_api_key=mask_value(decrypt_value(settings_row.openai_api_key_enc or "")) or None,
        openai_model=settings_row.openai_model,
        pinecone_environment=settings_row.pinecone_environment,
        pinecone_index=settings_row.pinecone_index,
        google_client_id=mask_value(decrypt_value(settings_row.google_client_id_enc or "")) or None,
        aws_bucket=settings_row.aws_bucket,
        aws_region=settings_row.aws_region,
        updated_at=settings_row.updated_at,
    )


@router.post("/integrations/{provider}/test", response_model=IntegrationTestResult)
async def test_integration(provider: str, db: AsyncSession = Depends(get_db)):
    settings_row = await _get_or_create_settings(db)

    try:
        if provider == "openai":
            key = decrypt_value(settings_row.openai_api_key_enc or "")
            if not key:
                return IntegrationTestResult(success=False, message="OpenAI API key not configured")
            from openai import AsyncOpenAI
            client = AsyncOpenAI(api_key=key)
            await client.models.list()
            return IntegrationTestResult(success=True, message="OpenAI connection successful")

        elif provider == "pinecone":
            key = decrypt_value(settings_row.pinecone_api_key_enc or "")
            if not key:
                return IntegrationTestResult(success=False, message="Pinecone API key not configured")
            from pinecone import Pinecone
            pc = Pinecone(api_key=key)
            pc.list_indexes()
            return IntegrationTestResult(success=True, message="Pinecone connection successful")

        elif provider == "google_cloud":
            key = decrypt_value(settings_row.google_api_key_enc or "")
            if not key:
                return IntegrationTestResult(success=False, message="Google API key not configured")
            return IntegrationTestResult(success=True, message="Google credentials present (full test requires OAuth flow)")

        elif provider == "aws_s3":
            access = decrypt_value(settings_row.aws_access_key_enc or "")
            secret = decrypt_value(settings_row.aws_secret_key_enc or "")
            if not access or not secret:
                return IntegrationTestResult(success=False, message="AWS credentials not configured")
            import boto3
            s3 = boto3.client("s3", aws_access_key_id=access, aws_secret_access_key=secret, region_name=settings_row.aws_region)
            s3.list_buckets()
            return IntegrationTestResult(success=True, message="AWS S3 connection successful")

        else:
            raise HTTPException(400, f"Unknown provider: {provider}")

    except Exception as e:
        return IntegrationTestResult(success=False, message=str(e))


async def _get_or_create_settings(db: AsyncSession) -> AdminSettings:
    result = await db.execute(select(AdminSettings).where(AdminSettings.id == 1))
    row = result.scalar_one_or_none()
    if not row:
        row = AdminSettings(id=1)
        db.add(row)
        await db.flush()
    return row
