"""Tests for formfilla.profiles."""

import json
import pytest
from pathlib import Path

from formfilla.profiles import Profile, ProfileNotFoundError, ProfileStore


@pytest.fixture
def store(tmp_path):
    return ProfileStore(profiles_dir=tmp_path / "profiles")


class TestProfile:
    def test_get_existing_key(self):
        p = Profile("test", {"email": "a@b.com"})
        assert p.get("email") == "a@b.com"

    def test_get_missing_key_returns_default(self):
        p = Profile("test", {})
        assert p.get("missing", "fallback") == "fallback"

    def test_set(self):
        p = Profile("test", {})
        p.set("name", "Alice")
        assert p.data["name"] == "Alice"

    def test_remove_existing(self):
        p = Profile("test", {"x": 1})
        removed = p.remove("x")
        assert removed is True
        assert "x" not in p.data

    def test_remove_missing(self):
        p = Profile("test", {})
        assert p.remove("ghost") is False

    def test_round_trip_dict(self):
        p = Profile("p1", {"a": 1, "b": "two"})
        restored = Profile.from_dict(p.to_dict())
        assert restored.name == "p1"
        assert restored.data == {"a": 1, "b": "two"}


class TestProfileStore:
    def test_save_and_load(self, store):
        p = Profile("myprofile", {"username": "alice", "email": "alice@example.com"})
        store.save(p)
        loaded = store.load("myprofile")
        assert loaded.name == "myprofile"
        assert loaded.data["username"] == "alice"

    def test_load_missing_raises(self, store):
        with pytest.raises(ProfileNotFoundError):
            store.load("doesnotexist")

    def test_delete_existing(self, store):
        store.save(Profile("del_me", {}))
        assert store.delete("del_me") is True
        assert not store.exists("del_me")

    def test_delete_missing(self, store):
        assert store.delete("ghost") is False

    def test_list_profiles(self, store):
        store.save(Profile("alpha", {}))
        store.save(Profile("beta", {}))
        names = store.list_profiles()
        assert names == ["alpha", "beta"]

    def test_list_profiles_empty(self, store):
        assert store.list_profiles() == []

    def test_exists(self, store):
        store.save(Profile("existing", {}))
        assert store.exists("existing") is True
        assert store.exists("nope") is False

    def test_safe_name_slashes(self, store, tmp_path):
        """Slashes in profile names are sanitised to underscores."""
        p = Profile("org/team", {"x": 1})
        store.save(p)
        path = store._path_for("org/team")
        assert path.exists()
        assert "/" not in path.name
