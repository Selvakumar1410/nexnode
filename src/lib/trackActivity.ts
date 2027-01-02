import { AuthUser } from '@/types/nexnode';

const VISITOR_STORAGE_KEY = 'nexnode_visitor_id_v1';

export type ClientTrackEventType =
  | 'session_start'
  | 'roadmap_created'
  | 'gate_evaluated';

export function getOrCreateVisitorId(user: AuthUser): string {
  if (user.provider === 'google') {
    return `google:${user.id}`;
  }
  if (typeof window === 'undefined') {
    return `guest:${user.id}`;
  }
  try {
    const existing = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `guest:${crypto.randomUUID()}`
        : `guest:${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(VISITOR_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `guest:${user.id}`;
  }
}

export async function trackActivity(
  user: AuthUser,
  eventType: ClientTrackEventType,
  metadata?: Record<string, unknown>
): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const visitorId = getOrCreateVisitorId(user);
    await fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitorId,
        authMode: user.provider,
        authUserId: user.provider === 'google' ? user.id : undefined,
        eventType,
        displayName: user.name,
        email: user.email,
        metadata,
      }),
    });
  } catch {
    // Non-blocking telemetry
  }
}

