"""CLI interface for formfilla."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Optional

import click

from .core import Form, FormFilla
from .fields import FieldDefinition, FieldType
from .profiles import Profile, ProfileStore


def _load_form(form_file: str) -> Form:
    """Load a Form from a JSON file."""
    path = Path(form_file)
    if not path.exists():
        raise click.ClickException(f"Form file '{form_file}' not found.")
    with path.open("r", encoding="utf-8") as fh:
        raw = json.load(fh)
    try:
        return Form.model_validate(raw)
    except Exception as exc:
        raise click.ClickException(f"Invalid form file: {exc}") from exc


@click.group()
@click.version_option(package_name="formfilla")
def cli() -> None:
    """formfilla – a lightweight form-filling utility."""


# ---------------------------------------------------------------------------
# form commands
# ---------------------------------------------------------------------------


@cli.group()
def form() -> None:
    """Manage form definitions."""


@form.command("validate")
@click.argument("form_file")
def form_validate(form_file: str) -> None:
    """Validate a form definition JSON file."""
    f = _load_form(form_file)
    click.echo(f"Form '{f.name}' is valid ({len(f.fields)} field(s)).")


@form.command("show")
@click.argument("form_file")
def form_show(form_file: str) -> None:
    """Display the fields of a form definition."""
    f = _load_form(form_file)
    click.echo(f"Form: {f.name}")
    if f.description:
        click.echo(f"  {f.description}")
    click.echo()
    for field in f.fields:
        req = " (required)" if field.required else ""
        opts = f"  options: {field.options}" if field.options else ""
        click.echo(f"  [{field.field_type.value}] {field.name}{req}{opts}")


# ---------------------------------------------------------------------------
# profile commands
# ---------------------------------------------------------------------------


@cli.group()
@click.option(
    "--profiles-dir",
    default=None,
    help="Directory to store profiles (default: ~/.formfilla/profiles).",
    envvar="FORMFILLA_PROFILES_DIR",
)
@click.pass_context
def profile(ctx: click.Context, profiles_dir: Optional[str]) -> None:
    """Manage fill profiles."""
    ctx.ensure_object(dict)
    ctx.obj["store"] = ProfileStore(profiles_dir)


@profile.command("list")
@click.pass_context
def profile_list(ctx: click.Context) -> None:
    """List all saved profiles."""
    store: ProfileStore = ctx.obj["store"]
    names = store.list_profiles()
    if not names:
        click.echo("No profiles saved yet.")
        return
    for name in names:
        click.echo(f"  {name}")


@profile.command("save")
@click.argument("name")
@click.argument("data_file")
@click.pass_context
def profile_save(ctx: click.Context, name: str, data_file: str) -> None:
    """Save a profile from a JSON data file.

    DATA_FILE should be a JSON object mapping field names to values.
    """
    store: ProfileStore = ctx.obj["store"]
    path = Path(data_file)
    if not path.exists():
        raise click.ClickException(f"Data file '{data_file}' not found.")
    with path.open("r", encoding="utf-8") as fh:
        data = json.load(fh)
    p = Profile(name=name, data=data)
    saved_path = store.save(p)
    click.echo(f"Profile '{name}' saved to {saved_path}.")


@profile.command("show")
@click.argument("name")
@click.pass_context
def profile_show(ctx: click.Context, name: str) -> None:
    """Display the contents of a profile."""
    store: ProfileStore = ctx.obj["store"]
    try:
        p = store.load(name)
    except FileNotFoundError as exc:
        raise click.ClickException(str(exc)) from exc
    click.echo(f"Profile: {p.name}")
    click.echo()
    for key, value in p.data.items():
        click.echo(f"  {key}: {value!r}")


@profile.command("delete")
@click.argument("name")
@click.confirmation_option(prompt="Are you sure you want to delete this profile?")
@click.pass_context
def profile_delete(ctx: click.Context, name: str) -> None:
    """Delete a saved profile."""
    store: ProfileStore = ctx.obj["store"]
    if store.delete(name):
        click.echo(f"Profile '{name}' deleted.")
    else:
        click.echo(f"Profile '{name}' not found.", err=True)
        sys.exit(1)


# ---------------------------------------------------------------------------
# fill command
# ---------------------------------------------------------------------------


@cli.command()
@click.argument("form_file")
@click.argument("profile_name")
@click.option(
    "--profiles-dir",
    default=None,
    help="Directory to load profiles from.",
    envvar="FORMFILLA_PROFILES_DIR",
)
@click.option(
    "--output",
    "-o",
    default=None,
    help="Write filled form data to this JSON file instead of stdout.",
)
@click.option(
    "--no-validate",
    is_flag=True,
    default=False,
    help="Skip field validation.",
)
@click.option(
    "--strict",
    is_flag=True,
    default=False,
    help="Exit with error code 1 if validation fails.",
)
def fill(
    form_file: str,
    profile_name: str,
    profiles_dir: Optional[str],
    output: Optional[str],
    no_validate: bool,
    strict: bool,
) -> None:
    """Fill FORM_FILE using the named profile.

    Prints the filled form data as JSON (or writes to --output).
    """
    f = _load_form(form_file)
    store = ProfileStore(profiles_dir)
    try:
        p = store.load(profile_name)
    except FileNotFoundError as exc:
        raise click.ClickException(str(exc)) from exc

    filler = FormFilla(f, strict=False)
    result = filler.fill(p.data, validate=not no_validate)

    if not no_validate and not result.is_valid:
        click.echo("Validation errors:", err=True)
        for err in result.validation.errors:  # type: ignore[union-attr]
            click.echo(f"  {err}", err=True)
        if strict:
            sys.exit(1)

    output_data = result.data
    json_str = json.dumps(output_data, indent=2)

    if output:
        Path(output).write_text(json_str, encoding="utf-8")
        click.echo(f"Filled form written to {output}.")
    else:
        click.echo(json_str)


# ---------------------------------------------------------------------------
# preview command
# ---------------------------------------------------------------------------


@cli.command()
@click.argument("form_file")
@click.argument("profile_name")
@click.option(
    "--profiles-dir",
    default=None,
    help="Directory to load profiles from.",
    envvar="FORMFILLA_PROFILES_DIR",
)
def preview(
    form_file: str,
    profile_name: str,
    profiles_dir: Optional[str],
) -> None:
    """Preview how FORM_FILE would be filled using a profile."""
    f = _load_form(form_file)
    store = ProfileStore(profiles_dir)
    try:
        p = store.load(profile_name)
    except FileNotFoundError as exc:
        raise click.ClickException(str(exc)) from exc

    filler = FormFilla(f)
    click.echo(filler.preview(p.data))
