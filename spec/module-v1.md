# Module Specification V1

## Overview

Every module repository MUST contain a `module.yaml` at root.
AI and tools read this file to know: how to install, how to run, what env is needed, where outputs go.

## module.yaml Schema

```yaml
# === Required Fields ===

name: string          # Unique module name, kebab-case (e.g. tg-bot-template)
version: string       # SemVer (e.g. 0.1.0)
description: string   # One-line description

runtime: enum         # node | python | go | rust
install: string       # Shell command to install dependencies
run: string           # Shell command to start the module

env:                  # List of environment variables
  - name: string      #   Variable name (e.g. BOT_TOKEN)
    required: bool    #   true = module won't work without it
    description: string  # What this variable is for (optional)

outputs:
  status: string      # Path to status file (relative to module root)
  logs: string        # Path to log file (relative to module root)

# === Optional Fields ===

tags: list[string]    # Categorization tags (e.g. [bot, telegram])
```

## Field Rules

| Field       | Required | Default              | Notes                                  |
|-------------|----------|----------------------|----------------------------------------|
| name        | YES      | -                    | Must match registry entry              |
| version     | YES      | -                    | SemVer format                          |
| description | YES      | -                    | One line, plain text                   |
| runtime     | YES      | -                    | Determines runtime environment         |
| install     | YES      | -                    | Runs once after pull                   |
| run         | YES      | -                    | Runs every time module starts          |
| env         | YES      | `[]`                 | Empty list if no env needed            |
| outputs     | YES      | -                    | Both status and logs must be specified |
| tags        | NO       | `[]`                 | For search/filtering                   |

## outputs/status.json Format

Module MUST write this file on exit (or the runner writes it).

```json
{
  "module": "tg-bot-template",
  "status": "success",
  "started_at": "2025-01-01T00:00:00Z",
  "finished_at": "2025-01-01T00:01:30Z",
  "exit_code": 0,
  "error": null
}
```

`status` values: `"running"` | `"success"` | `"failed"`

## outputs/logs.txt

All stdout and stderr captured during `run`, appended in real time.

## .env Generation

`.env.example` is NOT manually maintained.
AI generates `.env` directly from `module.yaml`'s `env` field during `init`.

For each env entry:
- `required: true` → AI must fill the value (from `~/.xrz/keys/<profile>.env` or prompt user)
- `required: false` → Left blank with comment

Example generated `.env`:
```
# BOT_TOKEN (required): Telegram bot token
BOT_TOKEN=
# OPENAI_KEY (optional): OpenAI API key for AI features
OPENAI_KEY=
```

## Example module.yaml

```yaml
name: tg-bot-template
version: 0.1.0
description: Telegram bot template with webhook/polling

runtime: node
install: "pnpm i"
run: "pnpm start"

env:
  - name: BOT_TOKEN
    required: true
    description: Telegram bot token
  - name: OPENAI_KEY
    required: false
    description: OpenAI API key for AI features

outputs:
  status: outputs/status.json
  logs: outputs/logs.txt

tags: [bot, telegram]
```
