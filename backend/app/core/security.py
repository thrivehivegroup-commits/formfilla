"""
Utility functions for encrypting sensitive values (API keys)
stored in the database.
"""

import base64
import os
from cryptography.fernet import Fernet
from .config import settings


def _get_fernet() -> Fernet:
    key = settings.ENCRYPTION_KEY
    if not key:
        # Generate a key for development — in production set via env var
        key = base64.urlsafe_b64encode(os.urandom(32)).decode()
    # Fernet requires a 32-byte URL-safe base64 encoded key
    if len(key) < 44:
        key = base64.urlsafe_b64encode(key.encode().ljust(32)[:32]).decode()
    return Fernet(key.encode() if isinstance(key, str) else key)


def encrypt_value(plaintext: str) -> str:
    """Encrypt a sensitive string for storage."""
    if not plaintext:
        return ""
    f = _get_fernet()
    return f.encrypt(plaintext.encode()).decode()


def decrypt_value(ciphertext: str) -> str:
    """Decrypt a stored encrypted string."""
    if not ciphertext:
        return ""
    f = _get_fernet()
    return f.decrypt(ciphertext.encode()).decode()


def mask_value(value: str, visible_chars: int = 4) -> str:
    """Return a masked version for display (e.g., 'sk-abc...xxxx')."""
    if not value or len(value) <= visible_chars:
        return "••••••••"
    return f"{value[:visible_chars]}{'•' * 12}{value[-visible_chars:]}"
