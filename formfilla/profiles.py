"""Profile management: save and load fill-data profiles."""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, Dict, List, Optional


_DEFAULT_PROFILES_DIR = Path.home() / ".formfilla" / "profiles"


class ProfileNotFoundError(FileNotFoundError):
    """Raised when a requested profile does not exist."""


class Profile:
    """A named collection of field values used to fill a form."""

    def __init__(self, name: str, data: Dict[str, Any]) -> None:
        self.name = name
        self.data = data

    def get(self, field_name: str, default: Any = None) -> Any:
        return self.data.get(field_name, default)

    def set(self, field_name: str, value: Any) -> None:
        self.data[field_name] = value

    def remove(self, field_name: str) -> bool:
        if field_name in self.data:
            del self.data[field_name]
            return True
        return False

    def to_dict(self) -> Dict[str, Any]:
        return {"name": self.name, "data": self.data}

    @classmethod
    def from_dict(cls, d: Dict[str, Any]) -> "Profile":
        return cls(name=d["name"], data=d.get("data", {}))

    def __repr__(self) -> str:
        return f"Profile(name={self.name!r}, fields={list(self.data.keys())})"


class ProfileStore:
    """Persist and retrieve profiles as JSON files.

    Each profile is stored as ``<profiles_dir>/<name>.json``.
    """

    def __init__(self, profiles_dir: Optional[Path] = None) -> None:
        self.profiles_dir = Path(profiles_dir) if profiles_dir else _DEFAULT_PROFILES_DIR
        self.profiles_dir.mkdir(parents=True, exist_ok=True)

    # ------------------------------------------------------------------
    # CRUD
    # ------------------------------------------------------------------

    def save(self, profile: Profile) -> Path:
        """Persist *profile* to disk.  Returns the path it was written to."""
        path = self._path_for(profile.name)
        with path.open("w", encoding="utf-8") as fh:
            json.dump(profile.to_dict(), fh, indent=2)
        return path

    def load(self, name: str) -> Profile:
        """Load a profile by *name*.

        Raises
        ------
        ProfileNotFoundError
            If the profile does not exist on disk.
        """
        path = self._path_for(name)
        if not path.exists():
            raise ProfileNotFoundError(
                f"Profile '{name}' not found in {self.profiles_dir}."
            )
        with path.open("r", encoding="utf-8") as fh:
            data = json.load(fh)
        return Profile.from_dict(data)

    def delete(self, name: str) -> bool:
        """Delete the profile *name* from disk.  Returns ``True`` if deleted."""
        path = self._path_for(name)
        if path.exists():
            path.unlink()
            return True
        return False

    def list_profiles(self) -> List[str]:
        """Return names of all stored profiles (sorted)."""
        return sorted(
            p.stem for p in self.profiles_dir.glob("*.json")
        )

    def exists(self, name: str) -> bool:
        return self._path_for(name).exists()

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def _path_for(self, name: str) -> Path:
        safe = name.replace("/", "_").replace("\\", "_")
        return self.profiles_dir / f"{safe}.json"
