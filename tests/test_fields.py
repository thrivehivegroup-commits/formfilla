"""Tests for formfilla.fields."""

import pytest

from formfilla.fields import FieldDefinition, FieldType, FilledField


class TestFieldDefinition:
    def test_defaults(self):
        f = FieldDefinition(name="email")
        assert f.field_type == FieldType.TEXT
        assert f.required is False
        assert f.options == []
        assert f.default is None

    def test_required_field(self):
        f = FieldDefinition(name="name", required=True)
        assert f.required is True

    def test_choice_field(self):
        f = FieldDefinition(name="role", field_type=FieldType.SELECT, options=["admin", "user"])
        assert f.is_choice_field() is True

    def test_non_choice_field(self):
        f = FieldDefinition(name="title", field_type=FieldType.TEXT)
        assert f.is_choice_field() is False

    def test_options_none_becomes_list(self):
        f = FieldDefinition(name="x", options=None)  # type: ignore[arg-type]
        assert f.options == []


class TestFilledField:
    def _make(self, value):
        definition = FieldDefinition(name="test")
        return FilledField(definition=definition, value=value)

    def test_is_empty_none(self):
        ff = self._make(None)
        assert ff.is_empty() is True

    def test_is_empty_blank_string(self):
        ff = self._make("   ")
        assert ff.is_empty() is True

    def test_is_not_empty(self):
        ff = self._make("hello")
        assert ff.is_empty() is False

    def test_name_proxy(self):
        ff = self._make("x")
        assert ff.name == "test"
