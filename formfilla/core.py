"""Core Form and FormFilla classes."""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from pydantic import BaseModel

from .fields import FieldDefinition, FieldType, FilledField
from .validators import ValidationResult, validate_form


class Form(BaseModel):
    """Describes a form: its name and the fields it contains."""

    name: str
    description: Optional[str] = None
    fields: List[FieldDefinition] = []

    # ------------------------------------------------------------------
    # Field helpers
    # ------------------------------------------------------------------

    def get_field(self, name: str) -> Optional[FieldDefinition]:
        """Return the :class:`FieldDefinition` for *name*, or ``None``."""
        for field in self.fields:
            if field.name == name:
                return field
        return None

    def field_names(self) -> List[str]:
        return [f.name for f in self.fields]

    def required_fields(self) -> List[FieldDefinition]:
        return [f for f in self.fields if f.required]

    def add_field(self, field: FieldDefinition) -> None:
        if self.get_field(field.name) is not None:
            raise ValueError(f"Field '{field.name}' already exists in form '{self.name}'.")
        self.fields.append(field)

    def remove_field(self, name: str) -> bool:
        """Remove field by name.  Returns ``True`` if it was found and removed."""
        for i, field in enumerate(self.fields):
            if field.name == name:
                self.fields.pop(i)
                return True
        return False


class FillResult(BaseModel):
    """The outcome of filling a form."""

    form_name: str
    filled_fields: List[FilledField] = []
    validation: Optional[ValidationResult] = None

    model_config = {"arbitrary_types_allowed": True}

    @property
    def data(self) -> Dict[str, Any]:
        """Return a plain dict of ``{field_name: value}``."""
        return {f.name: f.value for f in self.filled_fields}

    @property
    def is_valid(self) -> bool:
        return self.validation is None or self.validation.valid


class FormFilla:
    """Fills a :class:`Form` with data from a profile dict.

    Parameters
    ----------
    form:
        The form definition to fill.
    strict:
        When ``True`` (default ``False``), :meth:`fill` raises a
        :class:`ValueError` if validation fails.
    """

    def __init__(self, form: Form, *, strict: bool = False) -> None:
        self.form = form
        self.strict = strict

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def fill(self, profile: Dict[str, Any], *, validate: bool = True) -> FillResult:
        """Fill the form with *profile* data.

        Parameters
        ----------
        profile:
            A mapping of ``{field_name: value}``.
        validate:
            If ``True`` (default), run validators and attach results to
            the returned :class:`FillResult`.

        Returns
        -------
        FillResult
        """
        filled: List[FilledField] = []

        for field_def in self.form.fields:
            raw_value = profile.get(field_def.name, field_def.default)
            coerced = self._coerce(field_def, raw_value)
            filled.append(FilledField(definition=field_def, value=coerced))

        validation_result: Optional[ValidationResult] = None
        if validate:
            values = {ff.name: ff.value for ff in filled}
            validation_result = validate_form(self.form.fields, values)
            if self.strict and not validation_result.valid:
                msgs = "; ".join(str(e) for e in validation_result.errors)
                raise ValueError(f"Form validation failed: {msgs}")

        return FillResult(
            form_name=self.form.name,
            filled_fields=filled,
            validation=validation_result,
        )

    def preview(self, profile: Dict[str, Any]) -> str:
        """Return a human-readable preview of how the form would be filled."""
        result = self.fill(profile, validate=False)
        lines = [f"Form: {self.form.name}"]
        if self.form.description:
            lines.append(f"  {self.form.description}")
        lines.append("")
        for ff in result.filled_fields:
            label = ff.definition.label or ff.name
            value_str = "(empty)" if ff.is_empty() else repr(ff.value)
            req = " *" if ff.definition.required else ""
            lines.append(f"  {label}{req}: {value_str}")
        return "\n".join(lines)

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _coerce(field: FieldDefinition, value: Any) -> Any:
        """Coerce *value* to the appropriate Python type for *field*."""
        if value is None:
            return None

        if field.field_type == FieldType.NUMBER:
            try:
                return float(value)
            except (TypeError, ValueError):
                return value

        if field.field_type == FieldType.CHECKBOX:
            if isinstance(value, bool):
                return value
            return str(value).lower() in ("true", "1", "yes")

        if field.field_type == FieldType.PASSWORD:
            # Never store plain-text passwords; return as-is for filling
            return str(value)

        return str(value) if value is not None else None
