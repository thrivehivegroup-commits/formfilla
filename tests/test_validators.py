"""Tests for formfilla.validators."""

import pytest

from formfilla.fields import FieldDefinition, FieldType
from formfilla.validators import (
    ValidationError,
    ValidationResult,
    validate_field,
    validate_form,
)


def field(name="f", field_type=FieldType.TEXT, required=False, options=None):
    return FieldDefinition(
        name=name,
        field_type=field_type,
        required=required,
        options=options or [],
    )


class TestValidateField:
    def test_required_empty_fails(self):
        err = validate_field(field(required=True), None)
        assert err is not None
        assert "required" in err.message

    def test_required_filled_passes(self):
        err = validate_field(field(required=True), "hello")
        assert err is None

    def test_optional_empty_passes(self):
        err = validate_field(field(required=False), None)
        assert err is None

    def test_valid_email(self):
        err = validate_field(field(field_type=FieldType.EMAIL), "user@example.com")
        assert err is None

    def test_invalid_email(self):
        err = validate_field(field(field_type=FieldType.EMAIL), "not-an-email")
        assert err is not None

    def test_valid_url(self):
        err = validate_field(field(field_type=FieldType.URL), "https://example.com/path")
        assert err is None

    def test_invalid_url(self):
        err = validate_field(field(field_type=FieldType.URL), "example.com")
        assert err is not None

    def test_valid_number(self):
        err = validate_field(field(field_type=FieldType.NUMBER), "42.5")
        assert err is None

    def test_invalid_number(self):
        err = validate_field(field(field_type=FieldType.NUMBER), "abc")
        assert err is not None

    def test_valid_phone(self):
        err = validate_field(field(field_type=FieldType.TEL), "+1 (800) 555-0100")
        assert err is None

    def test_select_valid_option(self):
        f = field(field_type=FieldType.SELECT, options=["a", "b", "c"])
        assert validate_field(f, "b") is None

    def test_select_invalid_option(self):
        f = field(field_type=FieldType.SELECT, options=["a", "b"])
        err = validate_field(f, "z")
        assert err is not None
        assert "z" in err.message

    def test_checkbox_bool_true(self):
        f = field(field_type=FieldType.CHECKBOX)
        assert validate_field(f, True) is None

    def test_checkbox_invalid_string(self):
        f = field(field_type=FieldType.CHECKBOX)
        err = validate_field(f, "maybe")
        assert err is not None


class TestValidateForm:
    def test_all_valid(self):
        fields = [
            FieldDefinition(name="email", field_type=FieldType.EMAIL, required=True),
            FieldDefinition(name="age", field_type=FieldType.NUMBER),
        ]
        result = validate_form(fields, {"email": "a@b.com", "age": "30"})
        assert result.valid

    def test_missing_required(self):
        fields = [FieldDefinition(name="name", required=True)]
        result = validate_form(fields, {})
        assert not result.valid
        assert result.errors[0].field_name == "name"

    def test_multiple_errors(self):
        fields = [
            FieldDefinition(name="email", field_type=FieldType.EMAIL, required=True),
            FieldDefinition(name="age", field_type=FieldType.NUMBER, required=True),
        ]
        result = validate_form(fields, {"email": "bad", "age": "nope"})
        assert len(result.errors) == 2
