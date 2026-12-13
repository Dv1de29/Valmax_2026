import { QUEST_FIELDS_SCHEMA, TASK_TYPES } from '@/types/task';
import { MAX_HYPE, PROFILE_ARCHETYPES, PROFILE_ROLES } from '@/types/profile';
import { getBackendUrl } from '@/lib/adminSession';

export interface McpToolResult {
  data: unknown;
  isError: boolean;
}

export const MCP_TOOLS = [
  {
    name: 'list_tasks',
    description: 'List festival tasks stored in the live BP!F VI backend database.',
    inputSchema: {
      type: 'object',
      properties: {
        includeInactive: {
          type: 'boolean',
          description: 'Include inactive tasks (defaults to true for admins).',
        },
      },
    },
  },
  {
    name: 'get_task',
    description: 'Fetch a single festival task by its UUID.',
    inputSchema: {
      type: 'object',
      properties: {
        taskId: { type: 'string', description: 'UUID of the task.' },
      },
      required: ['taskId'],
    },
  },
  {
    name: 'create_task',
    description: 'Create a new festival task in the live backend database.',
    inputSchema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: [...TASK_TYPES],
          description: 'Task kind (stored in tasks.type).',
        },
        title: { type: 'string', description: 'Short task title (max 120 characters).' },
        description: { type: 'string', description: 'Detailed task instructions (max 2000 characters).' },
        points: { type: 'integer', description: 'XP points awarded on completion (>= 0).' },
        minParticipants: { type: 'integer', description: 'Minimum participants (>= 1, default 1).' },
        maxParticipants: { type: 'integer', description: 'Maximum participants (>= minParticipants, default 1).' },
        locationId: { type: 'string', description: 'Optional map_locations UUID.' },
        startsAt: { type: 'string', description: 'Optional ISO-8601 UTC start timestamp.' },
        endsAt: { type: 'string', description: 'Optional ISO-8601 UTC end timestamp.' },
        active: { type: 'boolean', description: 'Whether the task is active (default true).' },
        ...QUEST_FIELDS_SCHEMA,
      },
      required: ['type', 'title', 'points'],
    },
  },
  {
    name: 'update_task',
    description:
      'Update one or more fields on an existing festival task by UUID (title, description, points, active, schedule, participants, and its quest-board fields: featured, secret, difficulty, estimatedMinutes, sponsorName).',
    inputSchema: {
      type: 'object',
      properties: {
        taskId: { type: 'string', description: 'UUID of the task to update.' },
        title: { type: 'string', description: 'Updated title (max 120 characters).' },
        description: { type: 'string', description: 'Updated description (max 2000 characters).' },
        points: { type: 'integer', description: 'Updated XP points (>= 0).' },
        minParticipants: { type: 'integer', description: 'Updated minimum participants (>= 1).' },
        maxParticipants: { type: 'integer', description: 'Updated maximum participants (>= min).' },
        locationId: { type: 'string', description: 'Updated map_locations UUID.' },
        startsAt: { type: 'string', description: 'Updated ISO-8601 UTC start timestamp.' },
        endsAt: { type: 'string', description: 'Updated ISO-8601 UTC end timestamp.' },
        active: { type: 'boolean', description: 'Whether the task is active.' },
        ...QUEST_FIELDS_SCHEMA,
      },
      required: ['taskId'],
    },
  },
  {
    name: 'delete_task',
    description: 'Permanently delete a festival task by its UUID.',
    inputSchema: {
      type: 'object',
      properties: {
        taskId: { type: 'string', description: 'UUID of the task to delete.' },
      },
      required: ['taskId'],
    },
  },
  {
    name: 'list_profiles',
    description: 'List festival user profiles stored in the live BP!F VI backend database.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'create_profile',
    description: 'Create a new festival user profile in the live backend database.',
    inputSchema: {
      type: 'object',
      properties: {
        email: { type: 'string', description: 'User email address (unique, max 254 characters).' },
        username: {
          type: 'string',
          description: 'Public @username handle (3-30 letters, digits, dots, or underscores).',
        },
        displayName: { type: 'string', description: 'Display name shown on Profile & Leaderboard (max 60 chars).' },
        password: { type: 'string', description: 'Account password (8-72 characters).' },
        avatarUrl: { type: 'string', description: 'Optional profile avatar URL.' },
        role: { type: 'string', enum: [...PROFILE_ROLES], description: 'Account role (default USER).' },
        organizationName: { type: 'string', description: 'Optional organization/sponsor name (max 80 chars).' },
        sponsorOrganization: { type: 'boolean', description: 'Whether a newly created organization is a sponsor.' },
        profileType: {
          type: 'string',
          enum: [...PROFILE_ARCHETYPES],
          description: 'Optional explicit festival archetype; omit to auto-calculate from stats.',
        },
        xp: { type: 'integer', description: 'Initial XP (>= 0, default 0).' },
        coins: { type: 'integer', description: 'Initial coin balance (>= 0, default 1000).' },
        hypeLevel: { type: 'integer', description: `Initial Hype stars (0..${MAX_HYPE}, default 0).` },
      },
      required: ['email', 'username', 'displayName', 'password'],
    },
  },
  {
    name: 'delete_profile',
    description: 'Delete a festival user profile by its UUID.',
    inputSchema: {
      type: 'object',
      properties: {
        userId: { type: 'string', description: 'UUID of the user profile to delete.' },
      },
      required: ['userId'],
    },
  },
] as const;

export const MUTATING_MCP_TOOLS = new Set([
  'create_task',
  'update_task',
  'delete_task',
  'create_profile',
  'delete_profile',
]);

export async function executeMcpTool(
  name: string,
  args: Record<string, unknown>,
  token: string,
): Promise<McpToolResult> {
  const backendUrl = getBackendUrl();
  const authHeaders = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  if (name === 'list_tasks') {
    const includeInactive = args.includeInactive !== false;
    const res = await fetch(`${backendUrl}/api/tasks?includeInactive=${includeInactive}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    return { data, isError: !res.ok };
  }

  if (name === 'get_task') {
    const taskId = String(args.taskId ?? '').trim();
    if (!taskId) return { data: { error: 'taskId is required.' }, isError: true };
    const res = await fetch(`${backendUrl}/api/tasks/${encodeURIComponent(taskId)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    return { data, isError: !res.ok };
  }

  if (name === 'create_task') {
    const res = await fetch(`${backendUrl}/api/tasks`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(args),
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    return { data, isError: !res.ok };
  }

  if (name === 'update_task') {
    const taskId = String(args.taskId ?? '').trim();
    if (!taskId) return { data: { error: 'taskId is required.' }, isError: true };
    const patch = { ...args };
    delete patch.taskId;
    const res = await fetch(`${backendUrl}/api/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify(patch),
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    return { data, isError: !res.ok };
  }

  if (name === 'delete_task') {
    const taskId = String(args.taskId ?? '').trim();
    if (!taskId) return { data: { error: 'taskId is required.' }, isError: true };
    const res = await fetch(`${backendUrl}/api/tasks/${encodeURIComponent(taskId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 204 || res.ok) {
      return { data: { deleted: true, taskId }, isError: false };
    }
    const data = await res.json().catch(() => ({}));
    return { data, isError: true };
  }

  if (name === 'list_profiles') {
    const res = await fetch(`${backendUrl}/api/admin/profiles`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    return { data, isError: !res.ok };
  }

  if (name === 'create_profile') {
    const res = await fetch(`${backendUrl}/api/admin/profiles`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(args),
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    return { data, isError: !res.ok };
  }

  if (name === 'delete_profile') {
    const userId = String(args.userId ?? '').trim();
    if (!userId) return { data: { error: 'userId is required.' }, isError: true };
    const res = await fetch(`${backendUrl}/api/admin/profiles/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 204 || res.ok) {
      return { data: { deleted: true, userId }, isError: false };
    }
    const data = await res.json().catch(() => ({}));
    return { data, isError: true };
  }

  return { data: { error: `Unknown tool: ${name}` }, isError: true };
}
