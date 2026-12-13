import { NextResponse } from 'next/server';
import { getBackendUrl } from '@/lib/adminSession';
import { executeMcpTool, MCP_TOOLS } from '@/lib/mcpTools';

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
}

const PROTOCOL_VERSION = '2025-03-26';
const SERVER_INFO = {
  name: 'bpif-admin-tasks-mcp',
  version: '1.0.0',
};

let cachedEnvToken: CachedToken | null = null;

function rpcResult(id: string | number | null, result: unknown) {
  return NextResponse.json({ jsonrpc: '2.0', id, result });
}

function rpcError(id: string | number | null, code: number, message: string, httpStatus = 200) {
  return NextResponse.json({ jsonrpc: '2.0', id, error: { code, message } }, { status: httpStatus });
}

function toolTextResult(data: unknown, isError = false) {
  const text = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  return {
    content: [{ type: 'text', text }],
    ...(isError ? { isError: true } : {}),
  };
}

async function resolveAdminToken(request: Request): Promise<string | null> {
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  const email = request.headers.get('x-admin-email') || process.env.ADMIN_MCP_EMAIL;
  const password = request.headers.get('x-admin-password') || process.env.ADMIN_MCP_PASSWORD;
  if (!email || !password) {
    return null;
  }

  if (!request.headers.get('x-admin-email') && cachedEnvToken && cachedEnvToken.expiresAtMs > Date.now() + 30_000) {
    return cachedEnvToken.accessToken;
  }

  const res = await fetch(`${getBackendUrl()}/api/auth/admin-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
  });
  if (!res.ok) {
    return null;
  }
  const data = (await res.json()) as { accessToken?: string; accessTokenExpiresAt?: string };
  if (!data.accessToken) {
    return null;
  }
  if (!request.headers.get('x-admin-email')) {
    const expiresAtMs = data.accessTokenExpiresAt ? Date.parse(data.accessTokenExpiresAt) : Date.now() + 10 * 60_000;
    cachedEnvToken = { accessToken: data.accessToken, expiresAtMs };
  }
  return data.accessToken;
}

export async function GET() {
  return NextResponse.json({
    server: SERVER_INFO,
    protocolVersion: PROTOCOL_VERSION,
    transport: 'streamable-http',
    tools: MCP_TOOLS.map((t) => t.name),
  });
}

export async function POST(request: Request) {
  let payload: JsonRpcRequest;
  try {
    payload = (await request.json()) as JsonRpcRequest;
  } catch {
    return rpcError(null, -32700, 'Parse error', 400);
  }

  const id = payload.id ?? null;
  const method = payload.method;

  if (method === 'notifications/initialized') {
    return new NextResponse(null, { status: 202 });
  }

  if (method === 'initialize') {
    return rpcResult(id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: {} },
      serverInfo: SERVER_INFO,
    });
  }

  if (method === 'ping') {
    return rpcResult(id, {});
  }

  if (method === 'tools/list') {
    return rpcResult(id, { tools: MCP_TOOLS });
  }

  if (method === 'tools/call') {
    const token = await resolveAdminToken(request);
    if (!token) {
      return rpcResult(
        id,
        toolTextResult(
          'Admin authentication required. Pass an "Authorization: Bearer <admin-jwt>" header or configure ADMIN_MCP_EMAIL and ADMIN_MCP_PASSWORD in adminpanel/.env.local.',
          true,
        ),
      );
    }

    const params = payload.params ?? {};
    const toolName = String(params.name ?? '');
    const toolArgs = (params.arguments ?? {}) as Record<string, unknown>;

    try {
      const { data, isError } = await executeMcpTool(toolName, toolArgs, token);
      return rpcResult(id, toolTextResult(data, isError));
    } catch {
      return rpcResult(id, toolTextResult(`Failed to reach backend at ${getBackendUrl()}.`, true));
    }
  }

  return rpcError(id, -32601, `Method not found: ${String(method)}`);
}

