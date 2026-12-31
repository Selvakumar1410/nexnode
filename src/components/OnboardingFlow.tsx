'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Clock,
  Compass,
  Crown,
  Edit3,
  Loader2,
  Moon,
  Sun,
} from 'lucide-react';
import { generatePlannedDays } from '@/lib/curriculum';
import {
  AIRecommendedPlan,
  AuthUser,
  OnboardingConfig,
  PlannedDaySummary,
  PrepMode,
  StrictnessMode,
} from '@/types/nexnode';
import { EXPO_OUT, MaskedReveal } from './MotionPrimitives';
import { useTheme } from './ThemeProvider';

interface OnboardingFlowProps {
  user: AuthUser;
  onComplete: (config: OnboardingConfig) => void;
  onSignOut: () => void;
}

const EXPERIENCE_LEVELS = [
  'Beginner (Starting Fresh)',
  'Intermediate (50+ DSA Solved)',
  'Advanced (Polishing & Mocks)',
];

const QUICK_COMPANIES = ['Zoho', 'Amazon', 'Flipkart', 'Razorpay', 'TCS', 'Infosys'];
const QUICK_ROLES = [
  'Software Developer',
  'SDE-1',
  'Full-Stack Engineer',
  'Frontend Developer',
  'Backend Engineer',
];

export function OnboardingFlow({
  user,
  onComplete,
  onSignOut,
}: OnboardingFlowProps) {
  const { theme, toggleTheme } = useTheme();
  const [prepMode, setPrepMode] = useState<PrepMode>('company');
  const [targetCompany, setTargetCompany] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [focusNotes, setFocusNotes] = useState('');
  const [totalDays, setTotalDays] = useState(14);
  const [interviewDate, setInterviewDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [experienceLevel, setExperienceLevel] = useState(EXPERIENCE_LEVELS[1]);
  const [dailyStartTime, setDailyStartTime] = useState('19:00');
  const [dailyDurationMins, setDailyDurationMins] = useState(90);
  const [strictnessMode, setStrictnessMode] =
    useState<StrictnessMode>('balanced');

  const [loadingPlan, setLoadingPlan] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [aiPlan, setAiPlan] = useState<AIRecommendedPlan | null>(null);
  const [editedTitles, setEditedTitles] = useState<Record<number, string>>({});
  const [editingDay, setEditingDay] = useState<number | null>(null);
  const [adjustmentNote, setAdjustmentNote] = useState('');

  const handleDateChange = (dateStr: string) => {
    setInterviewDate(dateStr);
    if (!dateStr) return;
    const target = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.max(
      7,
      Math.min(45, Math.ceil((target.getTime() - now.getTime()) / 86400000))
    );
    setTotalDays(diffDays);
    setAiPlan(null);
    setEditedTitles({});
  };

  const handleDaysQuickSelect = (days: number) => {
    setTotalDays(days);
    const d = new Date();
    d.setDate(d.getDate() + days);
    setInterviewDate(d.toISOString().split('T')[0]);
    setAiPlan(null);
    setEditedTitles({});
  };

  const isValid =
    (prepMode === 'general' || targetCompany.trim().length >= 2) &&
    targetRole.trim().length >= 2;

  const liveDraftDays: PlannedDaySummary[] = useMemo(() => {
    const baseConfig: OnboardingConfig = {
      userName: user.name,
      prepMode,
      targetGoal:
        prepMode === 'general'
          ? 'General Placement Prep'
          : `${targetCompany.trim() || 'Target Company'} Prep`,
      targetCompany:
        prepMode === 'general'
          ? 'General Prep'
          : targetCompany.trim() || 'Target Company',
      targetRole: targetRole.trim() || 'Software Engineer',
      totalDays,
      interviewDate,
      dailyStartTime,
      dailyDurationMins,
      strictnessMode,
      experienceLevel,
      focusNotes: focusNotes.trim() || undefined,
      timezone: 'Asia/Kolkata',
      whatsappOptIn: true,
    };

    const sourceDays =
      aiPlan?.dailyPlan && aiPlan.dailyPlan.length > 0
        ? aiPlan.dailyPlan
        : generatePlannedDays(baseConfig);

    return sourceDays.map((d) => ({
      ...d,
      title: editedTitles[d.dayNumber] ?? d.title,
    }));
  }, [
    user.name,
    prepMode,
    targetCompany,
    targetRole,
    totalDays,
    interviewDate,
    dailyStartTime,
    dailyDurationMins,
    strictnessMode,
    experienceLevel,
    focusNotes,
    aiPlan,
    editedTitles,
  ]);

  const fetchPlanFromApi = async (note?: string): Promise<AIRecommendedPlan | null> => {
    const res = await fetch('/api/recommend-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userName: user.name,
        prepMode,
        targetCompany:
          prepMode === 'general'
            ? 'General Placement'
            : targetCompany.trim(),
        targetRole: targetRole.trim(),
        totalDays,
        interviewDate,
        dailyDurationMins,
        experienceLevel,
        focusNotes: focusNotes.trim() || undefined,
        adjustmentNote: note,
      }),
    });
    if (!res.ok) return null;
    return (await res.json()) as AIRecommendedPlan;
  };

  const handleGenerateSuggestion = async (note?: string) => {
    if (!isValid) return;
    setLoadingPlan(true);
    try {
      const plan = await fetchPlanFromApi(note);
      if (plan) {
        setAiPlan(plan);
        setEditedTitles({});
        setAdjustmentNote('');
      }
    } catch (err) {
      console.error('Failed to fetch plan suggestion:', err);
    } finally {
      setLoadingPlan(false);
    }
  };

  const handleCreateRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || launching) return;
    setLaunching(true);

    let resolvedPlan = aiPlan;
    let resolvedDays = liveDraftDays;

    if (!resolvedPlan) {
      try {
        const fetched = await fetchPlanFromApi();
        if (fetched) {
          resolvedPlan = fetched;
          if (fetched.dailyPlan && fetched.dailyPlan.length > 0) {
            resolvedDays = fetched.dailyPlan.map((d) => ({
              ...d,
              title: editedTitles[d.dayNumber] ?? d.title,
            }));
          }
        }
      } catch {
        // fallback cleanly to liveDraftDays
      }
    }

    onComplete({
      userName: user.name,
      prepMode,
      targetGoal:
        prepMode === 'general'
          ? 'General Tech Placement Prep'
          : `${targetCompany.trim()} Interview Prep`,
      targetCompany:
        prepMode === 'general' ? 'General Prep' : targetCompany.trim(),
      targetRole: targetRole.trim(),
      totalDays,
      interviewDate,
      dailyStartTime,
      dailyDurationMins,
      strictnessMode,
      experienceLevel,
      focusNotes: focusNotes.trim() || undefined,
      aiPlan: resolvedPlan || undefined,
      customDays: resolvedDays,
      timezone: 'Asia/Kolkata',
      whatsappOptIn: true,
    });
  };

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col bg-editorial-grid">
      <header className="sticky top-0 z-30 h-16 px-6 md:px-10 border-b border-[var(--border-hairline)] bg-[var(--bg-app)]/85 backdrop-blur-md flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-[var(--text-primary)] text-[var(--bg-app)] flex items-center justify-center font-mono font-bold text-xs tracking-tighter">
            N/
          </div>
          <span className="font-bold text-sm tracking-tight">NexNode</span>
          <span className="font-mono text-[11px] text-[var(--text-muted)] hidden sm:inline border-l border-[var(--border-hairline)] pl-2.5 ml-0.5">
            Study Planner
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          <span className="text-xs font-medium text-[var(--text-secondary)] hidden sm:inline">
            {user.name}
          </span>
          <button
            type="button"
            onClick={onSignOut}
            className="px-3.5 py-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 md:py-10 space-y-6">
        <div className="space-y-1.5">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--brand)] font-semibold">
            SPRINT CONFIGURATION
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            <MaskedReveal>
              Build Your{' '}
              <span className="font-serif-editorial font-normal text-[var(--brand)]">
                Study Roadmap
              </span>
            </MaskedReveal>
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Configure your target company, role, and timeline — every day locks
            behind a Mentor verification gate until mastered.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Configuration Form */}
          <form
            onSubmit={handleCreateRoadmap}
            className="lg:col-span-6 bg-[var(--bg-surface)] rounded-2xl p-6 space-y-5 flex flex-col justify-between"
            style={{ boxShadow: 'var(--card-shadow)' }}
          >
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">
                  Preparation Track
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPrepMode('company');
                      setAiPlan(null);
                    }}
                    className={`py-2.5 px-3.5 rounded-xl border text-xs font-semibold text-left transition-colors cursor-pointer ${
                      prepMode === 'company'
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-secondary)]'
                    }`}
                  >
                    Company-Specific Interview
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPrepMode('general');
                      setAiPlan(null);
                    }}
                    className={`py-2.5 px-3.5 rounded-xl border text-xs font-semibold text-left transition-colors cursor-pointer ${
                      prepMode === 'general'
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-secondary)]'
                    }`}
                  >
                    General Placement Prep
                  </button>
                </div>
              </div>

              {prepMode === 'company' && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Target Company <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={targetCompany}
                    onChange={(e) => {
                      setTargetCompany(e.target.value);
                      setAiPlan(null);
                    }}
                    placeholder="Enter company name (e.g. Razorpay, Zoho, Amazon...)"
                    className="w-full bg-[var(--bg-app)] border border-[var(--border-strong)] rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand)]"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {QUICK_COMPANIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setTargetCompany(c);
                          setAiPlan(null);
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                          targetCompany.toLowerCase() === c.toLowerCase()
                            ? 'bg-[var(--brand)] text-white'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Target Role <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={targetRole}
                  onChange={(e) => {
                    setTargetRole(e.target.value);
                    setAiPlan(null);
                  }}
                  placeholder="Enter role (e.g. Full-Stack Engineer, SDE-1, Backend...)"
                  className="w-full bg-[var(--bg-app)] border border-[var(--border-strong)] rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand)]"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {QUICK_ROLES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setTargetRole(r);
                        setAiPlan(null);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                        targetRole.toLowerCase() === r.toLowerCase()
                          ? 'bg-[var(--brand)] text-white'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Key Topics / Tech Stack{' '}
                  <span className="font-normal text-[var(--text-muted)]">
                    (optional — prioritizes these days first)
                  </span>
                </label>
                <input
                  type="text"
                  value={focusNotes}
                  onChange={(e) => {
                    setFocusNotes(e.target.value);
                    setAiPlan(null);
                  }}
                  placeholder="e.g. DSA, React, Node.js, SQL, System Design"
                  className="w-full bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-xl px-3.5 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Duration
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[14, 21, 30].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => handleDaysQuickSelect(d)}
                        className={`py-2 rounded-xl border font-mono text-xs font-semibold transition-colors cursor-pointer ${
                          totalDays === d
                            ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {d} Days
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Target Interview Date
                  </label>
                  <input
                    type="date"
                    value={interviewDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="w-full bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-xl px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    Daily Study Slot
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="time"
                      value={dailyStartTime}
                      onChange={(e) => setDailyStartTime(e.target.value)}
                      className="bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-xl px-2.5 py-2 font-mono text-xs text-[var(--text-primary)]"
                    />
                    <select
                      value={dailyDurationMins}
                      onChange={(e) =>
                        setDailyDurationMins(Number(e.target.value))
                      }
                      className="flex-1 bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-xl px-2.5 py-2 text-xs text-[var(--text-primary)]"
                    >
                      <option value={60}>60 mins / day</option>
                      <option value={90}>90 mins / day</option>
                      <option value={120}>120 mins / day</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Current Level
                  </label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => {
                      setExperienceLevel(e.target.value);
                      setAiPlan(null);
                    }}
                    className="w-full bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-xl px-2.5 py-2 text-xs text-[var(--text-primary)]"
                  >
                    {EXPERIENCE_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Schedule Mode
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStrictnessMode('balanced')}
                    className={`p-3 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                      strictnessMode === 'balanced'
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-app)]'
                    }`}
                  >
                    <div className="font-semibold">Balanced</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      1 weekly reschedule allowed
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStrictnessMode('hardcore')}
                    className={`p-3 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                      strictnessMode === 'hardcore'
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-app)]'
                    }`}
                  >
                    <div className="font-semibold">Strict</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Missed day triggers recovery
                    </div>
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={!isValid || loadingPlan}
                onClick={() => handleGenerateSuggestion()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--bg-elevated)] text-xs font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                {loadingPlan ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--brand)]" />
                ) : (
                  <Compass className="w-3.5 h-3.5 text-[var(--brand)]" />
                )}
                {aiPlan ? 'Regenerate Plan' : 'Auto-Tailor with AI'}
              </button>

              <button
                type="submit"
                disabled={!isValid || launching}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white font-semibold text-xs disabled:opacity-40 transition-colors cursor-pointer"
              >
                {launching ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Building Roadmap...
                  </>
                ) : (
                  <>
                    Create Study Roadmap
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Right Live Editable Day-by-Day Plan Preview — matched height & sticky alignment */}
          <div
            className="lg:col-span-6 bg-[var(--bg-surface)] rounded-2xl p-6 flex flex-col gap-4 lg:sticky lg:top-20 lg:max-h-[710px]"
            style={{ boxShadow: 'var(--card-shadow)' }}
          >
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div>
                <h2 className="text-sm font-bold">
                  {aiPlan ? aiPlan.headline : 'Live Day-by-Day Plan Preview'}
                </h2>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Click any day title to customize it before launching.
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand)] font-mono text-[11px] font-semibold shrink-0 whitespace-nowrap">
                {totalDays} days{aiPlan ? ' • AI Tailored' : ''}
              </span>
            </div>

            {aiPlan && (
              <div className="p-4 rounded-xl bg-[var(--bg-app)] border border-[var(--border-hairline)] space-y-3 shrink-0">
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {aiPlan.strategySummary}
                </p>

                {/* Visual Daily Time-Boxing Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="font-mono">
                      Daily {dailyDurationMins}m Split
                    </span>
                    <span className="text-[var(--brand)] font-mono">
                      {aiPlan.dailyRoutine}
                    </span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden flex bg-[var(--bg-elevated)]">
                    <div
                      className="bg-[var(--brand)]"
                      style={{ width: '35%' }}
                      title="Core Concepts & Visuals (35%)"
                    />
                    <div
                      className="bg-emerald-500"
                      style={{ width: '50%' }}
                      title="Targeted Coding Practice (50%)"
                    />
                    <div
                      className="bg-amber-500"
                      style={{ width: '15%' }}
                      title="Readiness Check (15%)"
                    />
                  </div>
                  <div className="flex items-center gap-4 text-[10px] font-mono text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[var(--brand)]" />
                      Lesson 35%
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Practice 50%
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      Gate 15%
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Day-by-Day Editable Syllabus filling vertical column cleanly */}
            <div className="flex-1 min-h-[360px] overflow-y-auto pr-1 space-y-1.5">
              {liveDraftDays.map((day, idx) => {
                const isEditing = editingDay === day.dayNumber;
                return (
                  <motion.div
                    key={day.dayNumber}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.25,
                      delay: Math.min(idx * 0.02, 0.28),
                      ease: EXPO_OUT,
                    }}
                    className="p-2.5 rounded-xl bg-[var(--bg-app)] border border-[var(--border-hairline)] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap ${
                          day.isBossNode
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                        }`}
                      >
                        D{String(day.dayNumber).padStart(2, '0')}
                      </span>

                      {isEditing ? (
                        <input
                          type="text"
                          autoFocus
                          value={editedTitles[day.dayNumber] ?? day.title}
                          onChange={(e) =>
                            setEditedTitles((prev) => ({
                              ...prev,
                              [day.dayNumber]: e.target.value,
                            }))
                          }
                          onBlur={() => setEditingDay(null)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === 'Escape') {
                              setEditingDay(null);
                            }
                          }}
                          className="flex-1 bg-[var(--bg-surface)] border border-[var(--brand)] rounded-lg px-2 py-1 text-xs"
                        />
                      ) : (
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold truncate">
                            {day.title}
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)] truncate">
                            {day.subtitle}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {day.isBossNode && (
                        <Crown className="w-3.5 h-3.5 text-amber-500" />
                      )}
                      <button
                        type="button"
                        onClick={() => setEditingDay(day.dayNumber)}
                        className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        title="Rename day topic"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Optional quick adjust input */}
            {isValid && (
              <div className="pt-2 border-t border-[var(--border-hairline)] flex gap-2 shrink-0">
                <input
                  type="text"
                  value={adjustmentNote}
                  onChange={(e) => setAdjustmentNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (adjustmentNote.trim()) {
                        void handleGenerateSuggestion(adjustmentNote.trim());
                      }
                    }
                  }}
                  placeholder="Optional tweak (e.g. 'Focus more on System Design & SQL')..."
                  className="flex-1 bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-full px-3.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand)]"
                />
                <button
                  type="button"
                  disabled={!adjustmentNote.trim() || loadingPlan}
                  onClick={() => handleGenerateSuggestion(adjustmentNote.trim())}
                  className="px-3.5 py-1.5 rounded-full bg-[var(--bg-elevated)] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Apply
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
