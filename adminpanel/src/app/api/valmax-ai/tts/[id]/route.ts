import { NextRequest, NextResponse } from 'next/server';
import { getCachedTtsAudio } from '../../../../../lib/elevenlabs-tts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Range',
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const audio = getCachedTtsAudio(id);
  if (!audio) {
    return new NextResponse('Not found', { status: 404, headers: CORS_HEADERS });
  }

  return new NextResponse(new Uint8Array(audio), {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'audio/mpeg',
      'Content-Length': String(audio.length),
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}