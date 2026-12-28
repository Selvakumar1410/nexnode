import { supabase } from './supabase';
import {
  AuthUser,
  NexNodeState,
  OnboardingConfig,
  RoadmapNodeData,
  WeaknessItem,
} from '@/types/nexnode';

async function getVerifiedSessionUserId(user: AuthUser): Promise<string | null> {
  if (!supabase || user.provider === 'guest') return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id || null;
}

export async function ensureSupabaseUser(user: AuthUser) {
  const uid = await getVerifiedSessionUserId(user);
  if (!supabase || !uid) return;
  await supabase.from('users').upsert(
    {
      id: uid,
      name: user.name,
      email: user.email,
    },
    { onConflict: 'id' }
  );
}

export async function loadSupabaseNexNodeState(
  user: AuthUser
): Promise<NexNodeState | null> {
  const uid = await getVerifiedSessionUserId(user);
  if (!supabase || !uid) return null;

  await ensureSupabaseUser(user);

  const [{ data: userRow }, { data: roadmapRows }] = await Promise.all([
    supabase
      .from('users')
      .select('strictness_mode, current_streak, skips_used_this_week, timezone, whatsapp_opt_in')
      .eq('id', uid)
      .maybeSingle(),
    supabase
      .from('roadmaps')
      .select('*')
      .eq('user_id', uid)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1),
  ]);

  const roadmap = roadmapRows?.[0];
  if (!roadmap) return null;

  const [{ data: nodeRows }, { data: weaknessRows }] = await Promise.all([
    supabase
      .from('roadmap_nodes')
      .select('*')
      .eq('roadmap_id', roadmap.id)
      .order('node_number', { ascending: true }),
    supabase
      .from('weakness_memory')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
  ]);

  const nodes: RoadmapNodeData[] = (nodeRows || []).map((r) => ({
    id: r.id,
    nodeNumber: r.node_number,
    title: r.title,
    subtitle: r.subtitle || '',
    status: r.status,
    isBossNode: Boolean(r.is_boss_node),
    isFinalNode: Boolean(r.is_final_node),
    estimatedMins: r.estimated_mins || roadmap.daily_duration_mins || 90,
    concepts: Array.isArray(r.concepts_json) ? r.concepts_json : [],
    problems: Array.isArray(r.problems_json) ? r.problems_json : [],
    gateScore: r.gate_score ?? undefined,
    unlockedAt: r.unlocked_at ?? undefined,
    scheduledDateLabel: r.scheduled_date_label || '',
    recoveryChallenge: r.recovery_challenge_json ?? undefined,
  }));

  if (nodes.length === 0) return null;

  const weaknesses: WeaknessItem[] = (weaknessRows || []).map((w) => ({
    id: w.id,
    topicTag: w.topic_tag,
    mistakeSummary: w.mistake_summary,
    mastered: Boolean(w.mastered),
    createdAt: w.created_at,
  }));

  const config: OnboardingConfig = {
    userName: user.name,
    prepMode: roadmap.prep_mode || 'company',
    targetGoal: `${roadmap.target_company} Interview Prep`,
    targetCompany: roadmap.target_company,
    targetRole: roadmap.target_role,
    totalDays: roadmap.total_days || nodes.length,
    interviewDate: roadmap.interview_date,
    dailyStartTime: String(roadmap.daily_start_time || '19:00').slice(0, 5),
    dailyDurationMins: roadmap.daily_duration_mins || 90,
    strictnessMode: userRow?.strictness_mode || 'balanced',
    experienceLevel: roadmap.experience_level || undefined,
    focusNotes: roadmap.focus_notes || undefined,
    aiPlan: roadmap.ai_plan_json || undefined,
    timezone: userRow?.timezone || 'Asia/Kolkata',
    whatsappOptIn: Boolean(userRow?.whatsapp_opt_in ?? true),
  };

  return {
    onboarded: true,
    config,
    nodes,
    currentStreak: userRow?.current_streak || 0,
    skipsUsedThisWeek: userRow?.skips_used_this_week || 0,
    weaknesses,
    lastActivityAt: new Date().toISOString(),
  };
}

export async function createSupabaseRoadmap(
  user: AuthUser,
  config: OnboardingConfig,
  nodes: RoadmapNodeData[]
): Promise<void> {
  const uid = await getVerifiedSessionUserId(user);
  if (!supabase || !uid) return;

  await supabase.from('users').upsert(
    {
      id: uid,
      name: user.name,
      email: user.email,
      strictness_mode: config.strictnessMode,
      timezone: config.timezone,
      whatsapp_opt_in: config.whatsappOptIn,
      current_streak: 0,
      skips_used_this_week: 0,
    },
    { onConflict: 'id' }
  );

  await supabase
    .from('roadmaps')
    .update({ status: 'paused' })
    .eq('user_id', uid)
    .eq('status', 'active');

  const { data: roadmapRow, error: roadmapErr } = await supabase
    .from('roadmaps')
    .insert({
      user_id: uid,
      prep_mode: config.prepMode || 'company',
      target_company: config.targetCompany,
      target_role: config.targetRole,
      total_days: config.totalDays,
      interview_date: config.interviewDate,
      daily_start_time: config.dailyStartTime,
      daily_duration_mins: config.dailyDurationMins,
      experience_level: config.experienceLevel || null,
      focus_notes: config.focusNotes || null,
      ai_plan_json: config.aiPlan || null,
      status: 'active',
    })
    .select('id')
    .single();

  if (roadmapErr || !roadmapRow) {
    console.warn('Supabase roadmap insert skipped:', roadmapErr?.message || 'no row returned');
    return;
  }

  const nodePayload = nodes.map((n) => ({
    id: n.id,
    roadmap_id: roadmapRow.id,
    user_id: uid,
    node_number: n.nodeNumber,
    title: n.title,
    subtitle: n.subtitle,
    concepts_json: n.concepts,
    problems_json: n.problems,
    is_boss_node: n.isBossNode,
    is_final_node: Boolean(n.isFinalNode),
    estimated_mins: n.estimatedMins,
    scheduled_date_label: n.scheduledDateLabel,
    recovery_challenge_json: n.recoveryChallenge || null,
    status: n.status,
    gate_score: n.gateScore ?? null,
    unlocked_at: n.unlockedAt ?? null,
  }));

  const { error: nodesErr } = await supabase
    .from('roadmap_nodes')
    .insert(nodePayload);

  if (nodesErr) {
    console.warn('Supabase roadmap_nodes insert skipped:', nodesErr.message);
  }
}

export async function syncNodeUpdateToSupabase(
  user: AuthUser,
  node: RoadmapNodeData
) {
  const uid = await getVerifiedSessionUserId(user);
  if (!supabase || !uid) return;
  await supabase
    .from('roadmap_nodes')
    .update({
      title: node.title,
      status: node.status,
      concepts_json: node.concepts,
      problems_json: node.problems,
      gate_score: node.gateScore ?? null,
      unlocked_at: node.unlockedAt ?? null,
      recovery_challenge_json: node.recoveryChallenge ?? null,
    })
    .eq('id', node.id)
    .eq('user_id', uid);
}

export async function syncUserMetricsToSupabase(
  user: AuthUser,
  currentStreak: number,
  skipsUsedThisWeek: number
) {
  const uid = await getVerifiedSessionUserId(user);
  if (!supabase || !uid) return;
  await supabase
    .from('users')
    .update({
      current_streak: currentStreak,
      skips_used_this_week: skipsUsedThisWeek,
    })
    .eq('id', uid);
}

export async function insertWeaknessesToSupabase(
  user: AuthUser,
  items: WeaknessItem[]
) {
  const uid = await getVerifiedSessionUserId(user);
  if (!supabase || !uid || items.length === 0) return;
  await supabase.from('weakness_memory').insert(
    items.map((w) => ({
      id: w.id,
      user_id: uid,
      topic_tag: w.topicTag,
      mistake_summary: w.mistakeSummary,
      mastered: w.mastered,
    }))
  );
}

export async function markWeaknessesMasteredInSupabase(
  user: AuthUser,
  ids: string[]
) {
  const uid = await getVerifiedSessionUserId(user);
  if (!supabase || !uid || ids.length === 0) return;
  await supabase
    .from('weakness_memory')
    .update({ mastered: true })
    .in('id', ids)
    .eq('user_id', uid);
}

