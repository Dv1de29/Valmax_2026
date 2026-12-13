import { NextRequest, NextResponse } from 'next/server';
import { synthesizeSellySpeech } from '../../../../lib/elevenlabs-tts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON' },
      { status: 400, headers: CORS_HEADERS },
    );
  }

  const text =
    typeof body === 'object' &&
    body !== null &&
    'text' in body &&
    typeof (body as { text: unknown }).text === 'string'
      ? (body as { text: string }).text
      : '';

  if (!text.trim()) {
    return NextResponse.json(
      { error: 'Missing text' },
      { status: 400, headers: CORS_HEADERS },
    );
  }

  const result = await synthesizeSellySpeech(text);
  if (!result) {
    return NextResponse.json({ fallback: true }, { status: 200, headers: CORS_HEADERS });
  }

  return NextResponse.json(
    { audioPath: `/api/valmax-ai/tts/${result.id}` },
    { status: 200, headers: CORS_HEADERS },
  );
}