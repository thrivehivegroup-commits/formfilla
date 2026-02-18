"""formfilla – a lightweight form-filling and profile management utility."""

from .core import FillResult, Form, FormFilla
from .fields import FieldDefinition, FieldType, FilledField
from .profiles import Profile, ProfileStore
from .validators import ValidationError, ValidationResult, validate_field, validate_form

__all__ = [
    "Form",
    "FormFilla",
    "FillResult",
    "FieldDefinition",
    "FieldType",
    "FilledField",
    "Profile",
    "ProfileStore",
    "ValidationError",
    "ValidationResult",
    "validate_field",
    "validate_form",
]

__version__ = "0.1.0"
