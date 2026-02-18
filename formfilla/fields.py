"""Field type definitions for formfilla."""

from __future__ import annotations

from enum import Enum
from typing import Any, List, Optional

from pydantic import BaseModel, field_validator


class FieldType(str, Enum):
    TEXT = "text"
    EMAIL = "email"
    PASSWORD = "password"
    NUMBER = "number"
    TEL = "tel"
    URL = "url"
    TEXTAREA = "textarea"
    CHECKBOX = "checkbox"
    RADIO = "radio"
    SELECT = "select"
    DATE = "date"
    HIDDEN = "hidden"


class FieldDefinition(BaseModel):
    """Describes a single form field."""

    name: str
    field_type: FieldType = FieldType.TEXT
    label: Optional[str] = None
    required: bool = False
    options: List[str] = []  # for radio/select
    default: Optional[Any] = None
    placeholder: Optional[str] = None

    @field_validator("options", mode="before")
    @classmethod
    def ensure_list(cls, v: Any) -> List[str]:
        if v is None:
            return []
        return v

    def is_choice_field(self) -> bool:
        return self.field_type in (FieldType.RADIO, FieldType.SELECT)


class FilledField(BaseModel):
    """A field paired with its filled value."""

    definition: FieldDefinition
    value: Optional[Any] = None

    @property
    def name(self) -> str:
        return self.definition.name

    def is_empty(self) -> bool:
        if self.value is None:
            return True
        if isinstance(self.value, str):
            return self.value.strip() == ""
        return False
