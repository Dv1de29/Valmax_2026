import { NextResponse } from 'next/server';
import { TASK_TYPES, type TaskRecord, type TaskType } from '@/types/task';
import { getAdminSession, getBackendUrl } from '@/lib/adminSession';
import { parseQuestFields } from '@/lib/questFields';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseOptionalInstant(value: unknown, fieldName: string): { value: string | null; error?: string } {
  if (value === null || value === undefined || value === '') {
    return { value: null };
  }
  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) {
    return { value: null, error: `${fieldName} must be a valid timestamp.` };
  }
  return { value: parsed.toISOString() };
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const backendUrl = getBackendUrl();
  try {
    const res = await fetch(`${backendUrl}/api/tasks?includeInactive=true`, {
      headers: { Authorization: `Bearer ${session.accessToken}` },
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { error: data.message || data.error || 'Failed to load tasks from backend.' },
        { status: res.status },
      );
    }
    return NextResponse.json({ tasks: data as TaskRecord[] });
  } catch {
    return NextResponse.json({ error: `Cannot reach backend at ${backendUrl}.` }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  try {
    const body = await request.json();

    const rawType = String(body?.type ?? TASK_TYPES[0]).trim();
    const matchedType = TASK_TYPES.find((t) => t.toLowerCase() === rawType.toLowerCase());
    if (!matchedType) {
      return NextResponse.json(
        { error: `Invalid task type. Allowed values: ${TASK_TYPES.join(', ')}.` },
        { status: 400 },
      );
    }
    const type: TaskType = matchedType;

    const title = String(body?.title ?? '').trim();
    if (!title) {
      return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
    }
    if (title.length > 120) {
      return NextResponse.json({ error: 'Title must be at most 120 characters.' }, { status: 400 });
    }

    const rawDescription = body?.description;
    const description =
      rawDescription === null || rawDescription === undefined || String(rawDescription).trim() === ''
        ? null
        : String(rawDescription).trim();
    if (description && description.length > 2000) {
      return NextResponse.json({ error: 'Description must be at most 2000 characters.' }, { status: 400 });
    }

    const points = Number(body?.points);
    if (!Number.isInteger(points) || points < 0) {
      return NextResponse.json({ error: 'Points must be an integer greater than or equal to 0.' }, { status: 400 });
    }

    const rawLocationId = body?.locationId;
    const locationId =
      rawLocationId === null || rawLocationId === undefined || String(rawLocationId).trim() === ''
        ? null
        : String(rawLocationId).trim();
    if (locationId && !UUID_REGEX.test(locationId)) {
      return NextResponse.json({ error: 'Location ID must be a valid UUID.' }, { status: 400 });
    }

    const minParticipants = Number(body?.minParticipants ?? 1);
    const maxParticipants = Number(body?.maxParticipants ?? 1);
    if (
      !Number.isInteger(minParticipants) ||
      !Number.isInteger(maxParticipants) ||
      minParticipants < 1 ||
      maxParticipants < minParticipants
    ) {
      return NextResponse.json(
        { error: 'Participants must be integers satisfying 1 <= min <= max.' },
        { status: 400 },
      );
    }

    const startsAtResult = parseOptionalInstant(body?.startsAt, 'Starts At');
    if (startsAtResult.error) {
      return NextResponse.json({ error: startsAtResult.error }, { status: 400 });
    }
    const endsAtResult = parseOptionalInstant(body?.endsAt, 'Ends At');
    if (endsAtResult.error) {
      return NextResponse.json({ error: endsAtResult.error }, { status: 400 });
    }
    if (startsAtResult.value && endsAtResult.value && endsAtResult.value < startsAtResult.value) {
      return NextResponse.json({ error: 'Ends At must be after Starts At.' }, { status: 400 });
    }

    const active = typeof body?.active === 'boolean' ? body.active : true;
    const quest = parseQuestFields(body ?? {});
    if ('error' in quest) {
      return NextResponse.json({ error: quest.error }, { status: 400 });
    }
    const backendUrl = getBackendUrl();

    let res: Response;
    try {
      res = await fetch(`${backendUrl}/api/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({
          type,
          title,
          description,
          points,
          locationId,
          minParticipants,
          maxParticipants,
          startsAt: startsAtResult.value,
          endsAt: endsAtResult.value,
          active,
          ...quest.value,
        }),
        cache: 'no-store',
      });
    } catch {
      return NextResponse.json({ error: `Cannot reach backend at ${backendUrl}.` }, { status: 502 });
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { error: data.message || data.error || 'Failed to insert task into backend.' },
        { status: res.status },
      );
    }

    return NextResponse.json({ task: data as TaskRecord }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to parse request payload.' }, { status: 400 });
  }
}
