# formfilla

A lightweight Python library and CLI for defining forms, managing fill profiles, and validating form data.

## Features

- Define forms with typed fields (text, email, number, checkbox, select, …)
- Store and reuse fill profiles as JSON
- Validate field values with built-in rules (required, email, URL, phone, number, choices)
- CLI for filling, previewing, and managing profiles
- Strict mode: raise on validation errors

## Installation

```bash
pip install formfilla
```

Or install from source:

```bash
git clone <repo>
cd formfilla
pip install -e ".[dev]"
```

## Quick start (Python API)

```python
from formfilla import Form, FormFilla, FieldDefinition, FieldType

form = Form(
    name="signup",
    fields=[
        FieldDefinition(name="username", required=True),
        FieldDefinition(name="email", field_type=FieldType.EMAIL, required=True),
        FieldDefinition(
            name="role",
            field_type=FieldType.SELECT,
            options=["admin", "user"],
            default="user",
        ),
    ],
)

filler = FormFilla(form)
result = filler.fill({"username": "alice", "email": "alice@example.com"})

print(result.is_valid)   # True
print(result.data)       # {'username': 'alice', 'email': 'alice@example.com', 'role': 'user'}
```

### Profiles

```python
from formfilla import Profile, ProfileStore

store = ProfileStore()          # defaults to ~/.formfilla/profiles/
profile = Profile("alice", {"username": "alice", "email": "alice@example.com"})
store.save(profile)

loaded = store.load("alice")
result = filler.fill(loaded.data)
```

### Strict mode

```python
filler = FormFilla(form, strict=True)
# Raises ValueError if validation fails
filler.fill({"username": "", "email": "bad"})
```

## Form definition JSON

Forms can be defined as JSON files for use with the CLI:

```json
{
  "name": "signup",
  "description": "New user signup",
  "fields": [
    {"name": "username", "required": true},
    {"name": "email", "field_type": "email", "required": true},
    {"name": "age",   "field_type": "number"},
    {"name": "role",  "field_type": "select", "options": ["admin", "user"], "default": "user"},
    {"name": "newsletter", "field_type": "checkbox", "default": false}
  ]
}
```

## CLI

```
formfilla --help
```

### Fill a form

```bash
# Save a profile from a JSON data file
formfilla profile save alice alice_data.json

# Fill and print result to stdout
formfilla fill signup.json alice

# Fill and write to a file
formfilla fill signup.json alice --output filled.json

# Skip validation
formfilla fill signup.json alice --no-validate

# Exit with code 1 if validation fails
formfilla fill signup.json alice --strict
```

### Preview

```bash
formfilla preview signup.json alice
```

### Manage profiles

```bash
formfilla profile list
formfilla profile show alice
formfilla profile delete alice
```

### Manage form definitions

```bash
formfilla form validate signup.json
formfilla form show signup.json
```

## Field types

| Type       | Description                         |
|------------|-------------------------------------|
| `text`     | Plain text (default)                |
| `email`    | Validated email address             |
| `password` | Password (stored as-is, not hashed) |
| `number`   | Numeric value (coerced to `float`)  |
| `tel`      | Phone number                        |
| `url`      | HTTP/HTTPS URL                      |
| `textarea` | Multi-line text                     |
| `checkbox` | Boolean (true/false)                |
| `radio`    | One of a fixed set of options       |
| `select`   | One of a fixed set of options       |
| `date`     | Date string                         |
| `hidden`   | Hidden field                        |

## Running tests

```bash
pytest
```

## License

MIT
