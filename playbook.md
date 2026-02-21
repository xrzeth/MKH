# AI Playbook — Module System V1

This is the standard operating procedure for AI agents (Claude Code, OpenCode, etc.)
to manage and run modules. No CLI needed — use native commands directly.

## Prerequisites

- Git installed
- Registry location known (this repo's `registry.json`)
- Key store at `~/.xrz/keys/` with profile env files (e.g. `dev.env`, `prod.env`)

## Operations

### 1. LIST — Show available modules

**Goal**: Read registry, show available modules.

```bash
# Read registry.json and parse
cat registry.json
```

**Output to user**: Table of modules with name, description, status, tags.

**Example**:
```
Available modules:
  hello-module    Minimal example module    [example, test]    active
  tg-bot-template Telegram bot template     [bot, telegram]    active
```

---

### 2. PULL — Get module source

**Goal**: Clone (or update) a module's repo to local `modules/` directory.

**Steps**:

```bash
# 1. Read registry.json, find the module entry
# 2. Check repo type

# For GitHub repos:
git clone <repo> modules/<name> --branch <branch> --depth 1

# For local repos (repo starts with "local://"):
# Source is already in the repo, just note the path
# e.g. "local://examples/hello-module" → source is at examples/hello-module

# 3. If module already exists in modules/, update instead:
git -C modules/<name> pull
```

**Verify**: `modules/<name>/module.yaml` exists and is valid.

---

### 3. INIT — Create runnable instance

**Goal**: Create an isolated run directory, inject env vars.

**Steps**:

```bash
# 1. Create run directory
mkdir -p runs/<name>/<timestamp>

# 2. Copy module source
cp -r modules/<name>/* runs/<name>/<timestamp>/
# For local:// modules:
cp -r <local-path>/* runs/<name>/<timestamp>/

# 3. Create outputs directory
mkdir -p runs/<name>/<timestamp>/outputs

# 4. Generate .env from module.yaml
# Read module.yaml → env field
# For each env var:
#   - Check ~/.xrz/keys/<profile>.env for matching key
#   - If found and required: inject value
#   - If not found and required: STOP and tell user "Missing required env: <name>"
#   - If optional: leave blank with comment

# 5. Run install command
cd runs/<name>/<timestamp>
<install command from module.yaml>
```

**Timestamp format**: `YYYYMMDD-HHmmss` (e.g. `20260221-143000`)

**Profile selection**: Default to `dev`. User can specify `--profile prod`.

**Key store format** (`~/.xrz/keys/dev.env`):
```
BOT_TOKEN=xxx
OPENAI_KEY=xxx
```

**Verify**:
- `runs/<name>/<timestamp>/module.yaml` exists
- `runs/<name>/<timestamp>/.env` exists
- All `required: true` env vars have values
- Install command exited 0

---

### 4. RUN — Execute the module

**Goal**: Run the module, capture output, write status.

**Steps**:

```bash
# 1. Find the latest run directory
RUNDIR=$(ls -d runs/<name>/*/ | sort | tail -1)

# 2. Write initial status
cat > $RUNDIR/outputs/status.json << 'EOF'
{
  "module": "<name>",
  "status": "running",
  "started_at": "<ISO8601 now>",
  "finished_at": null,
  "exit_code": null,
  "error": null
}
EOF

# 3. Execute run command, capture all output
cd $RUNDIR
source .env  # or: set -a; source .env; set +a
<run command from module.yaml> > outputs/logs.txt 2>&1
EXIT_CODE=$?

# 4. Write final status
# Update status.json:
#   status: "success" if exit_code == 0, else "failed"
#   finished_at: ISO8601 now
#   exit_code: actual exit code
#   error: last 5 lines of logs.txt if failed, else null
```

**Verify**:
- `outputs/status.json` exists with valid status
- `outputs/logs.txt` exists
- If `status: "failed"` → report error to user

---

## Decision Tree

```
User says "run module X"
  │
  ├─ Is X in registry? ──NO──→ "Module X not found in registry"
  │
  YES
  │
  ├─ Is X already pulled? ──NO──→ PULL first
  │
  YES
  │
  ├─ Is there a run dir? ──NO──→ INIT first (asks for profile if needed)
  │
  YES
  │
  └─ RUN
```

## Error Handling

| Situation | Action |
|-----------|--------|
| Module not in registry | Tell user, list available modules |
| Git clone fails | Report error, check network/permissions |
| Required env var missing | List ALL missing vars, do NOT run |
| Install fails | Show logs, do NOT proceed to run |
| Run fails (non-zero exit) | Write status.json with "failed", show last N lines of logs |
| module.yaml missing/invalid | Report which fields are missing or malformed |

## Directory Structure (on user's machine)

```
~/.xrz/
  keys/
    dev.env          # Dev environment keys
    prod.env         # Production keys

<project>/
  registry.json      # Module index
  modules/           # Pulled module sources (git clones)
    hello-module/
    tg-bot-template/
  runs/              # Initialized run instances
    hello-module/
      20260221-143000/
        module.yaml
        .env
        outputs/
          status.json
          logs.txt
        src/
        ...
```

## Quick Reference

| Operation | What AI does |
|-----------|-------------|
| list | Read `registry.json`, format as table |
| pull | `git clone` repo → `modules/<name>/` |
| init | `cp` to `runs/<name>/<ts>/`, generate `.env`, run install |
| run | `source .env`, execute run cmd, capture to `outputs/` |
