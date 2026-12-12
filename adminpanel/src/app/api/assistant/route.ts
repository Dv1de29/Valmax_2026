import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { getAdminSession } from '@/lib/adminSession';
import { executeMcpTool, MCP_TOOLS, MUTATING_MCP_TOOLS } from '@/lib/mcpTools';
import { TASK_TYPES } from '@/types/task';

export interface AssistantChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface ExecutedToolTrace {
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
const MAX_TOOL_ROUNDS = 6;

const SYSTEM_INSTRUCTION = [
  'You are the BP!F VI Festival Operations AI Assistant embedded in the BP!F VI Admin Console.',
  'You manage live festival tasks in the database through MCP tools: list_tasks, get_task, create_task, update_task, and delete_task.',
  `Allowed task types (exact strings): ${TASK_TYPES.map((t) => `"${t}"`).join(', ')}.`,
  'When the admin refers to an existing task by title or asks to modify/deactivate/delete tasks without providing UUIDs, call list_tasks first to look up the exact taskId.',
  'Keep responses concise, clear, and action-oriented, summarizing what you created, updated, deleted, or found.',
].join(' ');

async function resolveGeminiApiKey(): Promise<string | null> {
  const envKey = process.env.GEMINI_API_KEY?.trim();
  if (envKey) return envKey;

  try {
    const backendEnvPath = path.resolve(process.cwd(), '..', 'backend', '.env');
    const raw = await fs.readFile(backendEnvPath, 'utf-8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed.startsWith('app.gemini.api-key=')) {
        const key = trimmed.slice('app.gemini.api-key='.length).trim();
        if (key) return key;
      }
    }
  } catch {
    // ignore if ../backend/.env is absent
  }
  return null;
}

const GEMINI_FUNCTION_DECLARATIONS = MCP_TOOLS.map((tool) => ({
  name: tool.name,
  description: tool.description,
  parameters: tool.inputSchema,
}));

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const apiKey = await resolveGeminiApiKey();
  if (!apiKey) {
    return NextResponse.json(
      { error: 'Gemini API key is not configured (set GEMINI_API_KEY in adminpanel/.env.local or app.gemini.api-key in backend/.env).' },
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
  let mutated = false;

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
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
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
        mutated,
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
        mutated,
      });
    }

    // Echo modelContent verbatim so Gemini 3 thoughtSignature fields are preserved.
    contents.push(modelContent);

    const responseParts: GeminiPart[] = [];
    for (const fc of functionCalls) {
      const args = (fc.args ?? {}) as Record<string, unknown>;
      const result = await executeMcpTool(fc.name, args, session.accessToken);
      toolCalls.push({ name: fc.name, ok: !result.isError });
      if (!result.isError && MUTATING_MCP_TOOLS.has(fc.name)) {
        mutated = true;
      }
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
    reply: 'Completed the requested tool operations.',
    toolCalls,
    mutated,
  });
}
