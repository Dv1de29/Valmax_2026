import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { getAdminSession } from '@/lib/adminSession';
import { executeMcpTool, MCP_TOOLS } from '@/lib/mcpTools';
import {
  QUEST_FIELDS_SCHEMA,
  TASK_CATEGORIES,
  TASK_DIFFICULTIES,
  TASK_TYPES,
  type TaskCategory,
  type TaskDraft,
  type TaskType,
} from '@/types/task';

interface AssistantChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface ExecutedToolTrace {
  name: string;
  ok: boolean;
}

interface GeminiFunctionCall {
  name: string;
  args?: Record<string, unknown>;
}

interface GeminiPart {
  text?: string;
  functionCall?: GeminiFunctionCall;
  [key: string]: unknown;
}

interface GeminiContent {
  role: 'user' | 'model';
  parts: GeminiPart[];
}

interface GeminiResponse {
  candidates?: Array<{
    content?: GeminiContent;
  }>;
  error?: {
    message?: string;
  };
}

const DEFAULT_MODEL = 'gemini-3.1-flash-lite-preview';
const MAX_TOOL_ROUNDS = 5;

const POPULATE_TASK_FORM_TOOL = {
  name: 'populate_task_form',
  description:
    'Fill in the Task Inserter form fields in the admin UI with a drafted task WITHOUT saving it to the database. The admin will review the fields and click Insert Task manually.',
  parameters: {
    type: 'object',
    properties: {
      type: {
        type: 'string',
        enum: [...TASK_TYPES],
        description: 'Task kind (one of the backend TaskType strings; QR Code, Activity and Pop Battle appear on the app\'s Quests board).',
      },
      category: {
        type: 'string',
        enum: [...TASK_CATEGORIES],
        description: 'Task category: "main" or "optional".',
      },
      title: { type: 'string', description: 'Short task title (max 120 characters).' },
      description: { type: 'string', description: 'Clear player instructions (max 2000 characters).' },
      points: { type: 'integer', description: 'XP points awarded on completion (>= 0).' },
      minParticipants: { type: 'integer', description: 'Minimum participants (>= 1, default 1).' },
      maxParticipants: { type: 'integer', description: 'Maximum participants (>= minParticipants, default 1).' },
      locationId: { type: 'string', description: 'Optional map_locations UUID (omit if unknown).' },
      startsAt: {
        type: 'string',
        description: 'Required ISO-8601 UTC start timestamp for the task availability window (e.g. 2026-12-13T16:00:00Z).',
      },
      endsAt: {
        type: 'string',
        description: 'Required ISO-8601 UTC end timestamp after startsAt (e.g. 2026-12-13T22:00:00Z).',
      },
      active: { type: 'boolean', description: 'Whether the task should be active (default true).' },
      ...QUEST_FIELDS_SCHEMA,
    },
    required: ['type', 'title', 'description', 'points', 'startsAt', 'endsAt'],
  },
};

const READ_ONLY_MCP_TOOLS = MCP_TOOLS.filter((t) => t.name === 'list_tasks' || t.name === 'get_task').map((tool) => ({
  name: tool.name,
  description: tool.description,
  parameters: tool.inputSchema,
}));

const GEMINI_FUNCTION_DECLARATIONS = [...READ_ONLY_MCP_TOOLS, POPULATE_TASK_FORM_TOOL];

function buildSystemInstruction(): string {
  const nowIso = new Date().toISOString();
  return [
    'You are the BP!F VI Festival Operations AI Assistant embedded in the BP!F VI Admin Console.',
    `Current UTC time: ${nowIso}.`,
    'You can inspect existing tasks using list_tasks / get_task, and you can draft a new task into the admin UI using populate_task_form.',
    'NEVER claim that a task was saved to the database — populate_task_form only fills the form fields so the admin can review and click "Insert Task" manually.',
    `Allowed task types (exact strings): ${TASK_TYPES.map((t) => `"${t}"`).join(', ')}.`,
    'Allowed categories: "main" or "optional".',
    'Always fill in a clear, creative festival title, description, appropriate points, realistic participant counts, AND both startsAt and endsAt ISO-8601 UTC timestamps (with endsAt after startsAt, defaulting to starting at the next hour and lasting 4 hours if the admin did not specify dates/times).',
    'Keep your reply concise and remind the admin to review the populated fields and click Insert Task to save.',
  ].join(' ');
}

async function readKeyFromEnvFile(filePath: string, keyNames: string[]): Promise<string | null> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      for (const keyName of keyNames) {
        if (trimmed.startsWith(`${keyName}=`)) {
          const val = trimmed.slice(keyName.length + 1).trim();
          if (val) return val;
        }
      }
    }
  } catch {
    // file absent
  }
  return null;
}

async function resolveGeminiApiKey(): Promise<string | null> {
  const envKey = process.env.GEMINI_API_KEY?.trim();
  if (envKey) return envKey;

  const localEnvKey = await readKeyFromEnvFile(path.resolve(process.cwd(), '.env.local'), ['GEMINI_API_KEY']);
  if (localEnvKey) return localEnvKey;

  return readKeyFromEnvFile(path.resolve(process.cwd(), '..', 'backend', '.env'), ['app.gemini.api-key']);
}

function sanitizeDraft(args: Record<string, unknown>): TaskDraft {
  const draft: TaskDraft = {};

  if (typeof args.type === 'string') {
    const matched = TASK_TYPES.find((t) => t.toLowerCase() === args.type!.toString().trim().toLowerCase());
    if (matched) draft.type = matched as TaskType;
  }
  if (typeof args.category === 'string') {
    const matched = TASK_CATEGORIES.find((c) => c === args.category!.toString().trim().toLowerCase());
    if (matched) draft.category = matched as TaskCategory;
  }
  if (typeof args.title === 'string' && args.title.trim()) {
    draft.title = args.title.trim().slice(0, 120);
  }
  if (typeof args.description === 'string') {
    draft.description = args.description.trim().slice(0, 2000);
  }
  if (args.points !== undefined && Number.isFinite(Number(args.points))) {
    draft.points = Math.max(0, Math.round(Number(args.points)));
  }
  if (typeof args.locationId === 'string') {
    draft.locationId = args.locationId.trim();
  }
  if (args.minParticipants !== undefined && Number.isFinite(Number(args.minParticipants))) {
    draft.minParticipants = Math.max(1, Math.round(Number(args.minParticipants)));
  }
  if (args.maxParticipants !== undefined && Number.isFinite(Number(args.maxParticipants))) {
    const minP = draft.minParticipants ?? 1;
    draft.maxParticipants = Math.max(minP, Math.round(Number(args.maxParticipants)));
  } else if (draft.minParticipants !== undefined) {
    draft.maxParticipants = draft.minParticipants;
  }
  const rawStartsAt = args.startsAt ?? args.start_date;
  const rawEndsAt = args.endsAt ?? args.end_date;

  const parsedStart =
    typeof rawStartsAt === 'string' && rawStartsAt.trim() && !Number.isNaN(Date.parse(rawStartsAt))
      ? new Date(rawStartsAt)
      : new Date(Math.ceil(Date.now() / 3_600_000) * 3_600_000);

  let parsedEnd =
    typeof rawEndsAt === 'string' && rawEndsAt.trim() && !Number.isNaN(Date.parse(rawEndsAt))
      ? new Date(rawEndsAt)
      : new Date(parsedStart.getTime() + 4 * 3_600_000);

  if (parsedEnd.getTime() <= parsedStart.getTime()) {
    parsedEnd = new Date(parsedStart.getTime() + 4 * 3_600_000);
  }

  draft.startsAt = parsedStart.toISOString();
  draft.endsAt = parsedEnd.toISOString();

  if (typeof args.active === 'boolean') {
    draft.active = args.active;
  }
  if (typeof args.featured === 'boolean') draft.featured = args.featured;
  if (typeof args.secret === 'boolean') draft.secret = args.secret;
  if (typeof args.difficulty === 'string') {
    const matched = TASK_DIFFICULTIES.find((d) => d === args.difficulty!.toString().trim().toUpperCase());
    if (matched) draft.difficulty = matched;
  }
  if (args.estimatedMinutes !== undefined && Number.isFinite(Number(args.estimatedMinutes))) {
    draft.estimatedMinutes = Math.max(1, Math.round(Number(args.estimatedMinutes)));
  }
  if (typeof args.sponsorName === 'string' && args.sponsorName.trim()) {
    draft.sponsorName = args.sponsorName.trim().slice(0, 80);
  }

  return draft;
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const apiKey = await resolveGeminiApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          'Gemini API key is not configured (set GEMINI_API_KEY in adminpanel/.env.local or app.gemini.api-key in backend/.env).',
      },
      { status: 503 },
    );
  }

  let messages: AssistantChatMessage[];
  try {
    const body = await request.json();
    messages = Array.isArray(body?.messages) ? body.messages : [];
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const cleanHistory = messages
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim())
    .slice(-16);

  if (cleanHistory.length === 0) {
    return NextResponse.json({ error: 'Enter a message for the assistant.' }, { status: 400 });
  }

  const contents: GeminiContent[] = cleanHistory.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }));

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const toolCalls: ExecutedToolTrace[] = [];
  let draftTask: TaskDraft | null = null;

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    let geminiRes: Response;
    try {
      geminiRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: buildSystemInstruction() }] },
          contents,
          tools: [{ functionDeclarations: GEMINI_FUNCTION_DECLARATIONS }],
          generationConfig: { temperature: 0.2 },
        }),
        cache: 'no-store',
      });
    } catch {
      return NextResponse.json({ error: 'Could not reach Google AI Studio.' }, { status: 502 });
    }

    const data = (await geminiRes.json().catch(() => ({}))) as GeminiResponse;
    if (!geminiRes.ok) {
      return NextResponse.json(
        { error: data.error?.message || 'AI assistant request failed.' },
        { status: 502 },
      );
    }

    const modelContent = data.candidates?.[0]?.content;
    if (!modelContent || !Array.isArray(modelContent.parts) || modelContent.parts.length === 0) {
      return NextResponse.json({
        reply: 'No response returned by the AI model.',
        toolCalls,
        draftTask,
      });
    }

    const functionCalls = modelContent.parts
      .map((p) => p.functionCall)
      .filter((fc): fc is GeminiFunctionCall => Boolean(fc && fc.name));

    if (functionCalls.length === 0) {
      const reply = modelContent.parts
        .map((p) => (typeof p.text === 'string' ? p.text : ''))
        .join('')
        .trim();
      return NextResponse.json({
        reply: reply || 'Done.',
        toolCalls,
        draftTask,
      });
    }

    // Echo modelContent verbatim so Gemini 3 thoughtSignature fields are preserved.
    contents.push(modelContent);

    const responseParts: GeminiPart[] = [];
    for (const fc of functionCalls) {
      const args = (fc.args ?? {}) as Record<string, unknown>;

      if (fc.name === 'populate_task_form') {
        draftTask = sanitizeDraft(args);
        toolCalls.push({ name: 'populate_task_form', ok: true });
        responseParts.push({
          functionResponse: {
            name: fc.name,
            response: {
              populated: true,
              saved: false,
              draft: draftTask,
              note: 'Task Inserter form fields populated for manual admin review. Not saved to database yet.',
            },
          },
        });
        continue;
      }

      const result = await executeMcpTool(fc.name, args, session.accessToken);
      toolCalls.push({ name: fc.name, ok: !result.isError });
      const responseObj = Array.isArray(result.data)
        ? { items: result.data }
        : typeof result.data === 'object' && result.data !== null
          ? result.data
          : { result: result.data };

      responseParts.push({
        functionResponse: {
          name: fc.name,
          response: responseObj,
        },
      });
    }

    contents.push({
      role: 'user',
      parts: responseParts,
    });
  }

  return NextResponse.json({
    reply: draftTask
      ? 'Populated the Task Inserter fields. Review them and click Insert Task to save.'
      : 'Completed.',
    toolCalls,
    draftTask,
  });
}
