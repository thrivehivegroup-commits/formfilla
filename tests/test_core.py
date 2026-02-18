"""Tests for formfilla.core (Form, FormFilla, FillResult)."""

import pytest

from formfilla.core import Form, FormFilla
from formfilla.fields import FieldDefinition, FieldType


def make_form():
    return Form(
        name="registration",
        description="User registration form",
        fields=[
            FieldDefinition(name="username", required=True),
            FieldDefinition(name="email", field_type=FieldType.EMAIL, required=True),
            FieldDefinition(name="age", field_type=FieldType.NUMBER),
            FieldDefinition(
                name="role",
                field_type=FieldType.SELECT,
                options=["admin", "user", "guest"],
                default="user",
            ),
            FieldDefinition(name="subscribe", field_type=FieldType.CHECKBOX, default=False),
        ],
    )


class TestForm:
    def test_get_field_exists(self):
        f = make_form()
        fd = f.get_field("email")
        assert fd is not None
        assert fd.name == "email"

    def test_get_field_missing(self):
        assert make_form().get_field("nonexistent") is None

    def test_field_names(self):
        f = make_form()
        assert "username" in f.field_names()
        assert "email" in f.field_names()

    def test_required_fields(self):
        req = [f.name for f in make_form().required_fields()]
        assert "username" in req
        assert "email" in req
        assert "age" not in req

    def test_add_field(self):
        f = make_form()
        new_field = FieldDefinition(name="phone", field_type=FieldType.TEL)
        f.add_field(new_field)
        assert f.get_field("phone") is not None

    def test_add_duplicate_field_raises(self):
        f = make_form()
        with pytest.raises(ValueError, match="already exists"):
            f.add_field(FieldDefinition(name="email"))

    def test_remove_field(self):
        f = make_form()
        removed = f.remove_field("age")
        assert removed is True
        assert f.get_field("age") is None

    def test_remove_nonexistent_field(self):
        assert make_form().remove_field("ghost") is False


class TestFormFilla:
    def test_fill_basic(self):
        filler = FormFilla(make_form())
        result = filler.fill(
            {"username": "alice", "email": "alice@example.com", "age": "28", "role": "admin"}
        )
        assert result.form_name == "registration"
        assert result.data["username"] == "alice"
        assert result.data["email"] == "alice@example.com"
        assert result.data["age"] == 28.0
        assert result.data["role"] == "admin"

    def test_default_applied_when_missing(self):
        filler = FormFilla(make_form())
        result = filler.fill({"username": "bob", "email": "bob@example.com"})
        assert result.data["role"] == "user"
        assert result.data["subscribe"] is False

    def test_checkbox_coercion_string(self):
        filler = FormFilla(make_form())
        result = filler.fill(
            {"username": "x", "email": "x@x.com", "subscribe": "yes"}
        )
        assert result.data["subscribe"] is True

    def test_validation_attached(self):
        filler = FormFilla(make_form())
        result = filler.fill({"username": "", "email": "bad-email"})
        assert result.validation is not None
        assert not result.is_valid

    def test_strict_raises_on_invalid(self):
        filler = FormFilla(make_form(), strict=True)
        with pytest.raises(ValueError, match="validation failed"):
            filler.fill({"username": "", "email": "bad"})

    def test_preview_returns_string(self):
        filler = FormFilla(make_form())
        preview = filler.preview({"username": "alice", "email": "alice@example.com"})
        assert "registration" in preview
        assert "alice" in preview

    def test_fill_without_validation(self):
        filler = FormFilla(make_form())
        result = filler.fill({"username": "", "email": "bad"}, validate=False)
        assert result.validation is None
        assert result.is_valid  # No validation = always valid


class TestFillResultData:
    def test_data_property(self):
        filler = FormFilla(make_form())
        result = filler.fill({"username": "z", "email": "z@z.com"}, validate=False)
        d = result.data
        assert isinstance(d, dict)
        assert "username" in d
