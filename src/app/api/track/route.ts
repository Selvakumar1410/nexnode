import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

type TrackEventType = 'session_start' | 'roadmap_created' | 'gate_evaluated';

interface TrackPayload {
  visitorId?: string;
  authMode?: 'google' | 'guest';
  authUserId?: string;
  eventType?: TrackEventType;
  displayName?: string;
  email?: string;
  metadata?: Record<string, unknown>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function buildNotificationText(payload: Required<Pick<TrackPayload, 'authMode' | 'eventType' | 'displayName'>> & TrackPayload): string {
  const modeLabel = payload.authMode === 'google' ? 'Google Sign-In' : 'Guest (No Sign-In)';
  const who = payload.email && payload.email !== 'Local Workspace'
    ? `${payload.displayName} (${payload.email})`
    : payload.displayName;
  const meta = payload.metadata || {};

  if (payload.eventType === 'roadmap_created') {
    const company = String(meta.targetCompany || 'Target Company');
    const role = String(meta.targetRole || 'Role');
    const days = String(meta.totalDays || '?');
    return `NexNode Roadmap Created [${modeLabel}]\nUser: ${who}\nPlan: ${company} — ${role} (${days} days)`;
  }

  if (payload.eventType === 'gate_evaluated') {
    const score = String(meta.score ?? '?');
    const passed = meta.passed ? 'PASSED' : 'NEEDS REVIEW';
    return `NexNode Gate ${passed} (${score}%) [${modeLabel}]\nUser: ${who}`;
  }

  return `NexNode Active User [${modeLabel}]\nUser: ${who}`;
}

async function postAndVerifyOk(
  label: string,
  url: string,
  init: RequestInit
): Promise<boolean> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.warn(`${label} notification failed (${res.status}):`, errText);
    return false;
  }
  return true;
}

async function dispatchOptionalNotifications(text: string): Promise<boolean> {
  const jobs: Promise<boolean>[] = [];

  const webhookUrl = process.env.NOTIFY_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    jobs.push(
      postAndVerifyOk('Webhook', webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text, text }),
        signal: AbortSignal.timeout(4000),
      })
    );
  }

  const tgToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const tgChatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (tgToken && tgChatId) {
    jobs.push(
      postAndVerifyOk(
        'Telegram',
        `https://api.telegram.org/bot${tgToken}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: tgChatId, text }),
          signal: AbortSignal.timeout(4000),
        }
      )
    );
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const toEmail = process.env.NOTIFY_TO_EMAIL?.trim();
  if (resendKey && toEmail) {
    const firstLine = text.split('\n')[0] || 'NexNode User Activity';
    jobs.push(
      postAndVerifyOk('Resend', 'https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resendKey}`,
        },
        body: JSON.stringify({
          from:
            process.env.NOTIFY_FROM_EMAIL?.trim() ||
            'NexNode <onboarding@resend.dev>',
          to: [toEmail],
          subject: firstLine,
          text,
        }),
        signal: AbortSignal.timeout(4000),
      })
    );
  }

  if (jobs.length === 0) return false;
  const results = await Promise.allSettled(jobs);
  return results.some((r) => r.status === 'fulfilled' && r.value === true);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TrackPayload;
    const visitorId = (body.visitorId || '').trim().slice(0, 128);
    const displayName = (body.displayName || '').trim().slice(0, 120);
    const authMode = body.authMode === 'google' ? 'google' : 'guest';
    const eventType: TrackEventType =
      body.eventType === 'roadmap_created' || body.eventType === 'gate_evaluated'
        ? body.eventType
        : 'session_start';

    if (!visitorId || !displayName) {
      return NextResponse.json(
        { error: 'visitorId and displayName are required.' },
        { status: 400 }
      );
    }

    let persisted = false;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseKey) {
      const client = createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });

      const validAuthUserId =
        authMode === 'google' && body.authUserId && UUID_REGEX.test(body.authUserId)
          ? body.authUserId
          : null;

      const { error } = await client.from('activity_events').insert({
        visitor_id: visitorId,
        auth_mode: authMode,
        auth_user_id: validAuthUserId,
        event_type: eventType,
        display_name: displayName,
        email: body.email && body.email !== 'Local Workspace' ? body.email : null,
        metadata_json: body.metadata || {},
      });

      if (error) {
        console.warn('Activity tracking insert failed:', error.message);
      } else {
        persisted = true;
      }
    }

    const shouldNotify =
      eventType === 'session_start' || eventType === 'roadmap_created';
    const notified = shouldNotify
      ? await dispatchOptionalNotifications(
          buildNotificationText({ ...body, authMode, eventType, displayName })
        )
      : false;

    return NextResponse.json({ tracked: true, persisted, notified });
  } catch (err) {
    console.warn('Track route error:', err);
    return NextResponse.json({ tracked: false }, { status: 200 });
  }
}

