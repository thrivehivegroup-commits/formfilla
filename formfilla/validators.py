"""Field value validators for formfilla."""

from __future__ import annotations

import re
from typing import Any, List, Optional

from .fields import FieldDefinition, FieldType


class ValidationError(Exception):
    """Raised when a field value fails validation."""

    def __init__(self, field_name: str, message: str) -> None:
        self.field_name = field_name
        self.message = message
        super().__init__(f"[{field_name}] {message}")


class ValidationResult:
    def __init__(self) -> None:
        self.errors: List[ValidationError] = []

    @property
    def valid(self) -> bool:
        return len(self.errors) == 0

    def add_error(self, field_name: str, message: str) -> None:
        self.errors.append(ValidationError(field_name, message))

    def __repr__(self) -> str:
        if self.valid:
            return "ValidationResult(valid=True)"
        msgs = "; ".join(str(e) for e in self.errors)
        return f"ValidationResult(valid=False, errors=[{msgs}])"


_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_URL_RE = re.compile(r"^https?://\S+$")
_TEL_RE = re.compile(r"^\+?[\d\s\-().]{7,20}$")


def validate_field(field: FieldDefinition, value: Any) -> Optional[ValidationError]:
    """Validate *value* against *field* definition.

    Returns ``None`` if valid, otherwise a :class:`ValidationError`.
    """
    name = field.name

    # Required check
    is_blank = value is None or (isinstance(value, str) and value.strip() == "")
    if field.required and is_blank:
        return ValidationError(name, "Field is required but no value was provided.")

    # Skip further checks for empty optional fields
    if is_blank:
        return None

    str_val = str(value).strip()

    if field.field_type == FieldType.EMAIL:
        if not _EMAIL_RE.match(str_val):
            return ValidationError(name, f"'{str_val}' is not a valid email address.")

    elif field.field_type == FieldType.URL:
        if not _URL_RE.match(str_val):
            return ValidationError(name, f"'{str_val}' is not a valid URL.")

    elif field.field_type == FieldType.TEL:
        if not _TEL_RE.match(str_val):
            return ValidationError(name, f"'{str_val}' is not a valid phone number.")

    elif field.field_type == FieldType.NUMBER:
        try:
            float(str_val)
        except ValueError:
            return ValidationError(name, f"'{str_val}' is not a valid number.")

    elif field.is_choice_field() and field.options:
        if str_val not in field.options:
            opts = ", ".join(field.options)
            return ValidationError(
                name, f"'{str_val}' is not one of the allowed options: {opts}."
            )

    elif field.field_type == FieldType.CHECKBOX:
        if not isinstance(value, bool) and str_val.lower() not in (
            "true",
            "false",
            "1",
            "0",
            "yes",
            "no",
        ):
            return ValidationError(
                name, f"'{str_val}' is not a valid boolean (true/false)."
            )

    return None


def validate_form(
    fields: List[FieldDefinition], values: dict
) -> ValidationResult:
    """Validate *values* against all *fields*."""
    result = ValidationResult()
    for field in fields:
        value = values.get(field.name)
        error = validate_field(field, value)
        if error:
            result.errors.append(error)
    return result
