# BP!F VI Workspace Rules

## Automatic Festival Task & Profile Insertion from Antigravity IDE (`bpif-admin` MCP)

Whenever the user prompts Antigravity in the IDE to **insert, create, add, seed, list, inspect, update, feature, pause, activate, or delete festival tasks** (or **user profiles**):

1. **Execute Immediately (Zero Confirmation, Zero Source Edits):**
   - Act directly against the live database right away — **do NOT** ask for confirmation before inserting and **do NOT** edit frontend/backend source files when the user is asking to add or manage live tasks/profiles.
   - Always report back the created/updated item's `title` (or `@username`), `type` / `profileType`, `points` / `xp`, and database `id`.

2. **How to Execute (`bpif-admin` MCP + Automatic Local Fallback):**
   - **Primary:** Immediately call the `bpif-admin` MCP tools:
     - Tasks: `list_tasks`, `get_task`, `create_task`, `update_task`, `delete_task`
     - Profiles: `list_profiles`, `create_profile`, `delete_profile`
   - **Fallback (if `bpif-admin` MCP tools are not loaded in the current IDE tool list):** Automatically send a JSON-RPC `tools/call` `POST` request to `http://localhost:3000/api/mcp` using PowerShell `Invoke-RestMethod` (the adminpanel MCP endpoint authenticates automatically via `adminpanel/.env.local`), e.g.:
     ```powershell
     Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/mcp" -ContentType "application/json" -Body (@{
       jsonrpc = "2.0"; id = 1; method = "tools/call";
       params = @{ name = "create_task"; arguments = @{ type = "QR Code"; title = "..."; description = "..."; points = 150; active = $true } }
     } | ConvertTo-Json -Depth 6)
     ```
   - If the user refers to an existing task by title instead of UUID, call `list_tasks` first to resolve its `id`.

3. **Task Schema & Smart Defaults (`create_task` / `update_task`):**
   - Allowed `type` values:
     - **App Quests Board playable types:** `"QR Code"`, `"Activity"`, `"Pop Battle"` *(default to `"QR Code"` or `"Activity"` when the user asks for a quest visible on the mobile Quests board without specifying a type)*.
     - **Festival challenge types:** `"Treasure Hunt"`, `"Snapshot Challenges"`, `"Skill Trials"`, `"Crew Tasks"`, `"UGC Content"`.
   - Required fields: `type`, `title` (max 120 chars), `points` (integer `>= 0`; infer a sensible value like `100`–`300` if omitted).
   - Optional fields (infer sensible defaults automatically whenever omitted):
     - `description`: concise festival instructions (max 2000 chars)
     - `minParticipants`: `1`, `maxParticipants`: `1` (or higher for `"Crew Tasks"` / `"Pop Battle"`, e.g. `2`)
     - `active`: `true`
     - `featured`: `false`, `secret`: `false`
     - `difficulty`: `"EASY"` | `"MEDIUM"` | `"HARD"`
     - `estimatedMinutes`: integer `>= 1`
     - `sponsorName`: optional brand name (max 80 chars, shown as `"Presented by …"`)
     - `locationId`: optional `map_locations` UUID
     - `startsAt` / `endsAt`: optional ISO-8601 UTC timestamps

4. **Profile Schema & Smart Defaults (`create_profile` / `list_profiles` / `delete_profile`):**
   - Required fields: `email`, `username` (`3–30` letters, digits, `.`, `_`), `displayName` (max 60 chars), `password` (`8–72` chars; default to `"Festival2026!"` only if the user asks to seed test profiles without specifying one, and tell them).
   - Optional fields:
     - `role`: `"USER"` (default) | `"ORGANIZATION_MEMBER"` | `"ADMIN"`
     - `organizationName` (required when `role` is `"ORGANIZATION_MEMBER"`), `sponsorOrganization` (`boolean`)
     - `profileType`: `"ROOKIE"` | `"NIGHT_SCOUT"` | `"DROP_HUNTER"` | `"SQUAD_CAPTAIN"` | `"ROCKSTAR"` | `"PARTY_SOUL"` | `"MAINSTAGE_LEGEND"` (omit to auto-calculate from stats)
     - `xp` (`>= 0`, default `0`), `coins` (`>= 0`, default `1000`), `hypeLevel` (`0..5`, default `0`).
