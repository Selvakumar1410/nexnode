'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  BookMarked,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Crown,
  Flame,
  ListTodo,
  Lock,
  LogOut,
  Map,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  SlidersHorizontal,
  Snowflake,
  Sun,
} from 'lucide-react';
import {
  freezeActiveNodeAndRecalculate,
  generateRoadmapNodes,
} from '@/lib/curriculum';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { trackActivity } from '@/lib/trackActivity';
import {
  createSupabaseRoadmap,
  insertWeaknessesToSupabase,
  loadSupabaseNexNodeState,
  markWeaknessesMasteredInSupabase,
  syncNodeUpdateToSupabase,
  syncUserMetricsToSupabase,
} from '@/lib/supabaseStore';
import {
  AptitudeQuestion,
  AuthUser,
  CoreCsSnippet,
  NexNodeState,
  OnboardingConfig,
  RoadmapNodeData,
  StudyConcept,
  TutorMessage,
  WeaknessItem,
} from '@/types/nexnode';
import { AuthGate } from './AuthGate';
import { FocusStudyRoom } from './FocusStudyRoom';
import { NodeMapCanvas } from './NodeMapCanvas';
import { OnboardingFlow } from './OnboardingFlow';
import { RevisionLogView } from './RevisionLogView';
import { ScheduleListView } from './ScheduleListView';
import { AnimatedNumber } from './MotionPrimitives';
import { useTheme } from './ThemeProvider';

const AUTH_STORAGE_KEY = 'nexnode_auth_user_v1';
const stateStorageKey = (userId: string) => `nexnode_mvp_state_v1_${userId}`;

type WorkspaceTab = 'roadmap' | 'schedule' | 'revision';

export function NexNodeWorkspace() {
  const { theme, toggleTheme } = useTheme();
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [state, setState] = useState<NexNodeState | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('roadmap');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [railOpen, setRailOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<{
    title: string;
    body: string;
    tone: 'info' | 'warning' | 'success';
  } | null>(null);

  useEffect(() => {
    const initAuth = async () => {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user) {
          const u = data.session.user;
          setAuthUser({
            id: u.id,
            name:
              (u.user_metadata?.full_name as string) ||
              u.email ||
              'Candidate',
            email: u.email || '',
            avatarUrl: u.user_metadata?.avatar_url as string | undefined,
            provider: 'google',
          });
          setHydrated(true);
          return;
        }
      }

      try {
        const rawAuth = localStorage.getItem(AUTH_STORAGE_KEY);
        if (rawAuth) {
          const parsed = JSON.parse(rawAuth) as AuthUser;
          // Only restore guest sessions from localStorage when Supabase is active;
          // Google sessions must come from a live Supabase auth session so RLS auth.uid() matches.
          if (!isSupabaseConfigured || parsed.provider === 'guest') {
            setAuthUser(parsed);
          } else {
            localStorage.removeItem(AUTH_STORAGE_KEY);
          }
        }
      } catch {
        // ignore
      } finally {
        setHydrated(true);
      }
    };

    initAuth();

    if (isSupabaseConfigured && supabase) {
      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          const u = session.user;
          setAuthUser({
            id: u.id,
            name:
              (u.user_metadata?.full_name as string) ||
              u.email ||
              'Candidate',
            email: u.email || '',
            avatarUrl: u.user_metadata?.avatar_url as string | undefined,
            provider: 'google',
          });
        }
      });
      return () => {
        sub.subscription.unsubscribe();
      };
    }
  }, []);

  useEffect(() => {
    if (!authUser) {
      setState(null);
      return;
    }
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authUser));

    try {
      const sessionTrackKey = `nexnode_tracked_session_${authUser.id}`;
      if (!sessionStorage.getItem(sessionTrackKey)) {
        sessionStorage.setItem(sessionTrackKey, '1');
        void trackActivity(authUser, 'session_start');
      }
    } catch {
      // ignore sessionStorage blocks
    }

    let cancelled = false;
    const loadState = async () => {
      if (isSupabaseConfigured && authUser.provider === 'google') {
        const remote = await loadSupabaseNexNodeState(authUser);
        if (!cancelled && remote) {
          setState(remote);
          return;
        }
      }

      if (cancelled) return;
      try {
        const raw = localStorage.getItem(stateStorageKey(authUser.id));
        if (raw) {
          setState(JSON.parse(raw) as NexNodeState);
        } else {
          setState(null);
        }
      } catch {
        setState(null);
      }
    };

    loadState();
    return () => {
      cancelled = true;
    };
  }, [authUser]);

  useEffect(() => {
    if (hydrated && authUser && state) {
      localStorage.setItem(stateStorageKey(authUser.id), JSON.stringify(state));
    }
  }, [hydrated, authUser, state]);

  const showToast = (
    title: string,
    body: string,
    tone: 'info' | 'warning' | 'success' = 'info'
  ) => {
    setToast({ title, body, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.title === title ? null : prev));
    }, 4500);
  };

  const handleOnboardingComplete = (config: OnboardingConfig) => {
    const nodes = generateRoadmapNodes(config);
    const nextState: NexNodeState = {
      onboarded: true,
      config,
      nodes,
      currentStreak: 0,
      skipsUsedThisWeek: 0,
      weaknesses: [],
      lastActivityAt: new Date().toISOString(),
    };
    setState(nextState);
    setSelectedNodeId(nodes[0]?.id || null);
    if (authUser) {
      void createSupabaseRoadmap(authUser, config, nodes);
      void trackActivity(authUser, 'roadmap_created', {
        targetCompany: config.targetCompany,
        targetRole: config.targetRole,
        totalDays: config.totalDays,
        strictnessMode: config.strictnessMode,
      });
    }
    showToast(
      'Roadmap Created',
      `Day 01 is open for your ${config.targetCompany} (${config.targetRole}) plan.`,
      'success'
    );
  };

  const selectedNode: RoadmapNodeData | null = useMemo(() => {
    if (!state || !selectedNodeId) return null;
    return state.nodes.find((n) => n.id === selectedNodeId) || null;
  }, [state, selectedNodeId]);

  const activeNode = useMemo(
    () =>
      state?.nodes.find(
        (n) => n.status === 'active' || n.status === 'frozen'
      ) || null,
    [state]
  );

  const completedCount = useMemo(
    () => state?.nodes.filter((n) => n.status === 'completed').length || 0,
    [state]
  );

  const progressPct = state?.nodes.length
    ? Math.round((completedCount / state.nodes.length) * 100)
    : 0;

  const updateSingleNode = (
    nodeId: string,
    updater: (n: RoadmapNodeData) => RoadmapNodeData
  ) => {
    setState((prev) => {
      if (!prev) return prev;
      let updatedNode: RoadmapNodeData | null = null;
      const nextNodes = prev.nodes.map((n) => {
        if (n.id !== nodeId) return n;
        updatedNode = updater(n);
        return updatedNode;
      });
      if (authUser && updatedNode) {
        void syncNodeUpdateToSupabase(authUser, updatedNode);
      }
      return { ...prev, nodes: nextNodes };
    });
  };

  const handleToggleProblem = (nodeId: string, problemId: string) => {
    updateSingleNode(nodeId, (n) => ({
      ...n,
      problems: n.problems.map((p) =>
        p.id === problemId ? { ...p, completed: !p.completed } : p
      ),
    }));
  };

  const handleAddProblem = (
    nodeId: string,
    title: string,
    difficulty: 'Easy' | 'Medium' | 'Hard',
    prompt: string
  ) => {
    const newId = `custom-${Date.now()}`;
    updateSingleNode(nodeId, (n) => ({
      ...n,
      problems: [
        ...n.problems,
        { id: newId, title, difficulty, prompt, hint: '', completed: false },
      ],
    }));
  };

  const handleDeleteProblem = (nodeId: string, problemId: string) => {
    updateSingleNode(nodeId, (n) => ({
      ...n,
      problems: n.problems.filter((p) => p.id !== problemId),
    }));
  };

  const handleUpdateNotes = (nodeId: string, notes: string) => {
    updateSingleNode(nodeId, (n) => ({
      ...n,
      personalNotes: notes,
    }));
  };

  const handleUpdateScratchpad = (nodeId: string, code: string) => {
    updateSingleNode(nodeId, (n) => ({
      ...n,
      codeScratchpad: code,
    }));
  };

  const handleUpdateLessonData = (
    nodeId: string,
    concepts: StudyConcept[],
    aptitude?: AptitudeQuestion[],
    coreCs?: CoreCsSnippet,
    lessonSource?: string,
    lessonLatencyMs?: number
  ) => {
    updateSingleNode(nodeId, (n) => ({
      ...n,
      concepts,
      aptitude: aptitude && aptitude.length > 0 ? aptitude : n.aptitude,
      coreCs: coreCs || n.coreCs,
      lessonSource: lessonSource || n.lessonSource,
      lessonLatencyMs: lessonLatencyMs ?? n.lessonLatencyMs,
    }));
  };

  const handleUpdateTutorMessages = (
    nodeId: string,
    tutorMessages: TutorMessage[]
  ) => {
    updateSingleNode(nodeId, (n) => ({
      ...n,
      tutorMessages,
    }));
  };

  const handleUpdateNodeTitle = (nodeId: string, title: string) => {
    updateSingleNode(nodeId, (n) => ({
      ...n,
      title,
    }));
  };

  const handleRecordWeakness = (weakConcepts: string[]) => {
    setState((prev) => {
      if (!prev) return prev;
      const existingTags = new Set(prev.weaknesses.map((w) => w.topicTag));
      const newItems: WeaknessItem[] = weakConcepts
        .filter((tag) => !existingTags.has(tag))
        .map((tag) => ({
          id:
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
              ? crypto.randomUUID()
              : `wk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          topicTag: tag,
          mistakeSummary: 'Flagged during readiness check',
          mastered: false,
          createdAt: new Date().toISOString(),
        }));
      if (authUser && newItems.length > 0) {
        void insertWeaknessesToSupabase(authUser, newItems);
      }
      return {
        ...prev,
        weaknesses: [...newItems, ...prev.weaknesses],
      };
    });
  };

  const handleAddManualWeakness = (topicTag: string, mistakeSummary: string) => {
    const item: WeaknessItem = {
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `wk-${Date.now()}`,
      topicTag,
      mistakeSummary,
      mastered: false,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => {
      if (!prev) return prev;
      if (authUser) void insertWeaknessesToSupabase(authUser, [item]);
      return { ...prev, weaknesses: [item, ...prev.weaknesses] };
    });
  };

  const handleToggleWeaknessMastered = (id: string) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        weaknesses: prev.weaknesses.map((w) =>
          w.id === id ? { ...w, mastered: !w.mastered } : w
        ),
      };
    });
    if (authUser) {
      void markWeaknessesMasteredInSupabase(authUser, [id]);
    }
  };

  const handleDeleteWeakness = (id: string) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        weaknesses: prev.weaknesses.filter((w) => w.id !== id),
      };
    });
  };

  const handleUnlockNode = (
    nodeId: string,
    score: number,
    weakConcepts: string[]
  ) => {
    setState((prev) => {
      if (!prev) return prev;
      const idx = prev.nodes.findIndex((n) => n.id === nodeId);
      if (idx === -1) return prev;

      const updatedNodes = prev.nodes.map((n, i) => {
        if (i === idx) {
          return {
            ...n,
            status: 'completed' as const,
            gateScore: score,
            unlockedAt: new Date().toISOString(),
          };
        }
        if (i === idx + 1 && n.status === 'locked') {
          return {
            ...n,
            status: 'active' as const,
          };
        }
        return n;
      });

      const nextNode = updatedNodes[idx + 1];
      if (nextNode) {
        setTimeout(() => setSelectedNodeId(nextNode.id), 250);
      } else {
        setSelectedNodeId(null);
      }

      const masteredIds: string[] = [];
      const updatedWeaknesses = prev.weaknesses.map((w) => {
        if (weakConcepts.includes(w.topicTag)) return w;
        if (!w.mastered) masteredIds.push(w.id);
        return { ...w, mastered: true };
      });

      const nextStreak = prev.currentStreak + 1;
      if (authUser) {
        void syncNodeUpdateToSupabase(authUser, updatedNodes[idx]);
        if (nextNode) void syncNodeUpdateToSupabase(authUser, nextNode);
        void syncUserMetricsToSupabase(authUser, nextStreak, prev.skipsUsedThisWeek);
        void markWeaknessesMasteredInSupabase(authUser, masteredIds);
        void trackActivity(authUser, 'gate_evaluated', {
          dayNumber: updatedNodes[idx].nodeNumber,
          nodeTitle: updatedNodes[idx].title,
          score,
          passed: true,
        });
      }

      return {
        ...prev,
        nodes: updatedNodes,
        currentStreak: nextStreak,
        weaknesses: updatedWeaknesses,
        lastActivityAt: new Date().toISOString(),
      };
    });

    showToast(
      'Day Completed',
      `Marked complete (${score}%). Next day unlocked.`,
      'success'
    );
  };

  const handleFreezeToday = () => {
    setMenuOpen(false);
    if (!state) return;
    const frozenNodes = freezeActiveNodeAndRecalculate(state.nodes);
    setState({
      ...state,
      currentStreak: 0,
      nodes: frozenNodes,
    });
    const frozen = frozenNodes.find((n) => n.status === 'frozen');
    if (frozen) {
      setSelectedNodeId(frozen.id);
      if (authUser) {
        void syncNodeUpdateToSupabase(authUser, frozen);
        void syncUserMetricsToSupabase(authUser, 0, state.skipsUsedThisWeek);
      }
    }
    showToast(
      'Day Frozen',
      'Recovery sprint generated so your interview timeline stays on track.',
      'warning'
    );
  };

  const handleRecoverFrozenNode = (nodeId: string) => {
    updateSingleNode(nodeId, (n) => ({
      ...n,
      status: 'active',
      recoveryChallenge: undefined,
    }));
    showToast('Session Resumed', 'Today is active again.', 'success');
  };

  const handleRescheduleSkip = () => {
    setMenuOpen(false);
    if (!state) return;
    if (state.config.strictnessMode === 'hardcore') {
      showToast(
        'Strict Mode Active',
        'Reschedules are disabled in Strict mode.',
        'warning'
      );
      return;
    }
    if (state.skipsUsedThisWeek >= 1) {
      showToast(
        'Weekly Limit Reached',
        'Balanced mode allows 1 reschedule per week.',
        'warning'
      );
      return;
    }
    const nextSkips = state.skipsUsedThisWeek + 1;
    setState({ ...state, skipsUsedThisWeek: nextSkips });
    if (authUser) {
      void syncUserMetricsToSupabase(authUser, state.currentStreak, nextSkips);
    }
    showToast(
      'Rescheduled (+24h)',
      'Today’s session pushed by 24h without freezing (1/1 weekly skip used).',
      'info'
    );
  };

  const handleReset = () => {
    setMenuOpen(false);
    if (authUser) {
      localStorage.removeItem(stateStorageKey(authUser.id));
    }
    setState(null);
    setSelectedNodeId(null);
  };

  const handleSignOut = async () => {
    setMenuOpen(false);
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setAuthUser(null);
    setState(null);
    setSelectedNodeId(null);
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[var(--bg-app)] flex items-center justify-center text-[var(--text-muted)] text-xs">
        Loading workspace...
      </div>
    );
  }

  if (!authUser) {
    return <AuthGate onAuthenticated={(user) => setAuthUser(user)} />;
  }

  if (!state || !state.onboarded) {
    return (
      <OnboardingFlow
        user={authUser}
        onComplete={handleOnboardingComplete}
        onSignOut={handleSignOut}
      />
    );
  }

  const unmasteredCount = state.weaknesses.filter((w) => !w.mastered).length;

  return (
    <div className="h-screen w-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col overflow-hidden">
      {/* Top Bar */}
      <header className="h-15 px-4 md:px-6 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-4 shrink-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          {activeTab === 'roadmap' && (
            <button
              type="button"
              onClick={() => setRailOpen((v) => !v)}
              className="p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              title={railOpen ? 'Hide sidebar' : 'Show sidebar'}
            >
              {railOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>
          )}

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-md bg-[var(--text-primary)] text-[var(--bg-app)] flex items-center justify-center font-mono font-bold text-xs tracking-tighter shrink-0">
              N/
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight truncate">
                {state.config.targetCompany} — {state.config.targetRole}
              </div>
              <div className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                {authUser.name} • {state.config.totalDays}-day sprint
              </div>
            </div>
          </div>
        </div>

        {/* Center Spring-Animated Floating Pill View Switcher */}
        <nav className="hidden md:flex items-center bg-[var(--bg-elevated)] p-1 rounded-full text-xs font-semibold border border-[var(--border-hairline)]">
          {(
            [
              { id: 'roadmap', label: 'Roadmap', icon: Map },
              { id: 'schedule', label: 'Schedule', icon: ListTodo },
              { id: 'revision', label: 'Revision Log', icon: BookMarked },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const isTabActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-colors cursor-pointer ${
                  isTabActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isTabActive && (
                  <motion.span
                    layoutId="nexnode-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[var(--bg-surface)]"
                    style={{ boxShadow: 'var(--card-shadow)' }}
                  />
                )}
                <Icon className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">{item.label}</span>
                {item.id === 'revision' && unmasteredCount > 0 && (
                  <span className="relative z-10 px-1.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand)] font-mono text-[10px]">
                    {unmasteredCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-xs">
            <div className="w-16 h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]">
              <AnimatedNumber value={completedCount} />/{state.nodes.length}
            </span>
          </div>

          <div className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] font-mono text-xs font-semibold tabular-nums">
            <Flame className="w-3.5 h-3.5 text-[var(--brand)]" />
            <AnimatedNumber value={state.currentStreak} suffix="d" />
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5" />
            ) : (
              <Moon className="w-3.5 h-3.5" />
            )}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <ChevronDown className="w-3 h-3" />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setMenuOpen(false)}
                />
                <div
                  className="absolute right-0 mt-2 w-52 rounded-2xl bg-[var(--bg-surface)] py-1.5 z-40"
                  style={{ boxShadow: 'var(--card-shadow)' }}
                >
                  <button
                    type="button"
                    onClick={handleRescheduleSkip}
                    className="w-full px-3.5 py-2 text-left text-xs hover:bg-[var(--bg-elevated)] flex items-center gap-2.5 cursor-pointer"
                  >
                    <CalendarClock className="w-3.5 h-3.5 text-[var(--brand)]" />
                    Reschedule Today (+24h)
                  </button>
                  <button
                    type="button"
                    onClick={handleFreezeToday}
                    className="w-full px-3.5 py-2 text-left text-xs hover:bg-[var(--bg-elevated)] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Snowflake className="w-3.5 h-3.5 text-sky-500" />
                    Mark Missed / Freeze
                  </button>
                  <div className="my-1 border-t border-[var(--border-hairline)]" />
                  <button
                    type="button"
                    onClick={handleReset}
                    className="w-full px-3.5 py-2 text-left text-xs text-rose-500 hover:bg-[var(--bg-elevated)] flex items-center gap-2.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    New Study Plan
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full px-3.5 py-2 text-left text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] flex items-center gap-2.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </>
            )}
          </div>

          {activeNode && (
            <button
              type="button"
              onClick={() => setSelectedNodeId(activeNode.id)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
            >
              <span>
                Open Day {String(activeNode.nodeNumber).padStart(2, '0')}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Mobile Tab Bar */}
      <div className="md:hidden flex border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-semibold">
        {(['roadmap', 'schedule', 'revision'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2.5 capitalize border-b-2 cursor-pointer ${
              activeTab === tab
                ? 'border-[var(--brand)] text-[var(--brand)]'
                : 'border-transparent text-[var(--text-secondary)]'
            }`}
          >
            {tab === 'roadmap' ? 'Roadmap' : tab === 'schedule' ? 'Schedule' : 'Revision Log'}
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex min-h-0 relative">
        {activeTab === 'roadmap' && railOpen && (
          <aside className="hidden md:flex w-72 shrink-0 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] flex-col min-h-0">
            <div className="p-4 border-b border-[var(--border-hairline)]">
              {activeNode ? (
                <div
                  className="p-4 rounded-2xl bg-[var(--bg-app)] space-y-2.5"
                  style={{ boxShadow: 'var(--card-shadow)' }}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[var(--brand)]">
                    <span>
                      Today • Day {String(activeNode.nodeNumber).padStart(2, '0')}
                    </span>
                    <span className="text-[var(--text-muted)] font-medium">
                      {state.config.dailyStartTime}
                    </span>
                  </div>
                  <div className="text-xs font-bold line-clamp-2 leading-snug">
                    {activeNode.title}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedNodeId(activeNode.id)}
                    className="w-full py-2 px-3 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {activeNode.status === 'frozen'
                      ? 'Resume Recovery'
                      : 'Open Session'}
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-700 dark:text-emerald-400">
                  All days completed for {state.config.targetCompany}!
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-0.5">
              <div className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Roadmap Days
              </div>
              {state.nodes.map((n) => {
                const isSelected = selectedNodeId === n.id;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setSelectedNodeId(n.id)}
                    className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--brand-soft)] text-[var(--brand)] font-semibold'
                        : 'hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {n.status === 'completed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      ) : n.status === 'active' ? (
                        <span className="w-2 h-2 mx-0.5 rounded-full bg-[var(--brand)] shrink-0" />
                      ) : n.status === 'frozen' ? (
                        <Snowflake className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                      ) : (
                        <Lock className="w-3 h-3 mx-0.5 text-[var(--text-muted)] shrink-0" />
                      )}
                      <span className="text-xs truncate">
                        <span className="font-mono text-[10px] opacity-60 mr-1.5">
                          {String(n.nodeNumber).padStart(2, '0')}
                        </span>
                        {n.title}
                      </span>
                    </div>
                    {n.isBossNode && (
                      <Crown className="w-3 h-3 text-amber-500 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        <main className="flex-1 relative min-w-0 overflow-hidden">
          {activeTab === 'roadmap' && (
            <NodeMapCanvas
              nodes={state.nodes}
              selectedNodeId={selectedNodeId}
              onSelectNode={(id) => setSelectedNodeId(id)}
            />
          )}

          {activeTab === 'schedule' && (
            <ScheduleListView
              nodes={state.nodes}
              onSelectNode={(id) => setSelectedNodeId(id)}
              onUpdateNodeTitle={handleUpdateNodeTitle}
            />
          )}

          {activeTab === 'revision' && (
            <RevisionLogView
              items={state.weaknesses}
              onAdd={handleAddManualWeakness}
              onToggleMastered={handleToggleWeaknessMastered}
              onDelete={handleDeleteWeakness}
            />
          )}

          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="absolute top-4 right-4 z-30 max-w-sm rounded-2xl p-4 bg-[var(--bg-surface)]"
                style={{ boxShadow: 'var(--card-shadow)' }}
              >
                <div className="text-xs font-bold mb-0.5">{toast.title}</div>
                <div className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  {toast.body}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Dedicated Full-Screen Study Room */}
      <FocusStudyRoom
        node={selectedNode}
        targetCompany={state.config.targetCompany}
        targetRole={state.config.targetRole}
        weaknesses={state.weaknesses}
        onClose={() => setSelectedNodeId(null)}
        onToggleProblem={handleToggleProblem}
        onAddProblem={handleAddProblem}
        onDeleteProblem={handleDeleteProblem}
        onUpdateNotes={handleUpdateNotes}
        onUpdateScratchpad={handleUpdateScratchpad}
        onUpdateLessonData={handleUpdateLessonData}
        onUpdateTutorMessages={handleUpdateTutorMessages}
        onUnlockNode={handleUnlockNode}
        onRecordWeakness={handleRecordWeakness}
        onRecoverFrozenNode={handleRecoverFrozenNode}
      />
    </div>
  );
}
