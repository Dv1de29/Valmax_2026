# BP!F VI Workspace Rules

## Festival Task Management (`bpif-admin` MCP)
Whenever the user asks to create, list, inspect, update, pause, activate, or delete festival tasks:
- Immediately use the `bpif-admin` MCP tools (`list_tasks`, `get_task`, `create_task`, `update_task`, `delete_task`) directly against the live database rather than editing source files or asking for confirmation.
- If the user refers to an existing task by title instead of UUID, call `list_tasks` first to look up its `id`.
- Allowed `type` values: `"Treasure Hunt"`, `"Snapshot Challenges"`, `"Skill Trials"`, `"Crew Tasks"`, `"UGC Content"`.
- If the user omits optional fields like `description`, `minParticipants`, `maxParticipants`, `startsAt`, `endsAt`, or `active`, infer sensible festival defaults (`active: true`, `minParticipants: 1`, `maxParticipants: 1`) and proceed directly.
