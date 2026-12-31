'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Cpu,
  Eye,
  HelpCircle,
  Loader2,
  Lock,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Snowflake,
  Trash2,
  X,
} from 'lucide-react';
import { EXPO_OUT } from './MotionPrimitives';
import { buildDayAptitude, buildDayCoreCs } from '@/lib/curriculum';
import {
  AptitudeQuestion,
  CoreCsSnippet,
  RoadmapNodeData,
  StudyConcept,
  TutorMessage,
  WeaknessItem,
} from '@/types/nexnode';
import { GatekeeperPanel } from './GatekeeperPanel';
import {
  AptitudeMiniDrill,
  InteractiveDryRun,
  VisualFlowchart,
} from './InteractiveVisuals';

interface FocusStudyRoomProps {
  node: RoadmapNodeData | null;
  targetCompany: string;
  targetRole: string;
  weaknesses: WeaknessItem[];
  onClose: () => void;
  onToggleProblem: (nodeId: string, problemId: string) => void;
  onAddProblem: (
    nodeId: string,
    title: string,
    difficulty: 'Easy' | 'Medium' | 'Hard',
    prompt: string
  ) => void;
  onDeleteProblem: (nodeId: string, problemId: string) => void;
  onUpdateNotes: (nodeId: string, notes: string) => void;
  onUpdateScratchpad: (nodeId: string, code: string) => void;
  onUpdateLessonData: (
    nodeId: string,
    concepts: StudyConcept[],
    aptitude?: AptitudeQuestion[],
    coreCs?: CoreCsSnippet,
    lessonSource?: string,
    lessonLatencyMs?: number
  ) => void;
  onUpdateTutorMessages: (nodeId: string, messages: TutorMessage[]) => void;
  onUnlockNode: (nodeId: string, score: number, weakConcepts: string[]) => void;
  onRecordWeakness: (weakConcepts: string[]) => void;
  onRecoverFrozenNode: (nodeId: string) => void;
}

const TUTOR_QUICK_PROMPTS = [
  'Explain this with a simple real-world analogy',
  'Walk through a dry run on edge cases',
  'What does this company test most here?',
];

export function FocusStudyRoom({
  node,
  targetCompany,
  targetRole,
  weaknesses,
  onClose,
  onToggleProblem,
  onAddProblem,
  onDeleteProblem,
  onUpdateNotes,
  onUpdateScratchpad,
  onUpdateLessonData,
  onUpdateTutorMessages,
  onUnlockNode,
  onRecordWeakness,
  onRecoverFrozenNode,
}: FocusStudyRoomProps) {
  const [step, setStep] = useState<'lesson' | 'practice' | 'gate'>('lesson');
  const [mentorOpen, setMentorOpen] = useState(false);
  const [revealCoreCs, setRevealCoreCs] = useState(false);
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  const [loadingGuide, setLoadingGuide] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const [showAddProblem, setShowAddProblem] = useState(false);
  const [newProbTitle, setNewProbTitle] = useState('');
  const [newProbDiff, setNewProbDiff] = useState<'Easy' | 'Medium' | 'Hard'>(
    'Medium'
  );
  const [newProbPrompt, setNewProbPrompt] = useState('');

  const nodeId = node?.id;
  const nodeStatus = node?.status;
  const nodeMins = node?.estimatedMins ?? 90;
  const hasVisualGuide = Boolean(
    node?.concepts?.[0]?.flowSteps &&
      node?.concepts?.[0]?.dryRunSteps &&
      node?.lessonSource &&
      node.lessonSource !== 'local_guide'
  );

  const handleGenerateDeepGuide = useCallback(async () => {
    if (!node || loadingGuide) return;
    setLoadingGuide(true);
    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'deep_guide',
          targetCompany,
          targetRole,
          node,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          concepts?: StudyConcept[];
          aptitude?: AptitudeQuestion[];
          coreCs?: CoreCsSnippet;
          providerName?: string;
          latencyMs?: number;
          source?: string;
        };
        if (data.concepts && data.concepts.length > 0) {
          onUpdateLessonData(
            node.id,
            data.concepts,
            data.aptitude,
            data.coreCs,
            data.providerName || data.source || 'local_guide',
            data.latencyMs
          );
        }
      }
    } catch (err) {
      console.error('Failed to load deep visual lesson:', err);
    } finally {
      setLoadingGuide(false);
    }
  }, [node, loadingGuide, targetCompany, targetRole, onUpdateLessonData]);

  useEffect(() => {
    setStep('lesson');
    setMentorOpen(false);
    setRevealCoreCs(false);
    setOpenHints({});
    setTimerRunning(false);
    setShowAddProblem(false);
    setChatInput('');
    if (nodeId) {
      setSecondsLeft((nodeStatus === 'frozen' ? 20 : nodeMins) * 60);
    }
  }, [nodeId, nodeStatus, nodeMins]);

  useEffect(() => {
    if (
      node &&
      (node.status === 'active' || node.status === 'completed') &&
      !hasVisualGuide &&
      !loadingGuide
    ) {
      void handleGenerateDeepGuide();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeId]);

  useEffect(() => {
    if (!timerRunning || !nodeId) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [timerRunning, nodeId]);

  if (!node) return null;

  // 1. Locked Node Modal (Strict Mentor Enforcement)
  if (node.status === 'locked') {
    return (
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
        <div
          className="max-w-md w-full rounded-2xl bg-[var(--bg-surface)] p-6 text-center space-y-4"
          style={{ boxShadow: 'var(--card-shadow)' }}
        >
          <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5 text-[var(--text-muted)]" />
          </div>
          <div>
            <h2 className="text-base font-bold">
              Day {String(node.nodeNumber).padStart(2, '0')} is Strictly Locked
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
              Unlike open chatbots, NexNode enforces your daily schedule. Pass
              your active day’s Verification Gate (≥ 70%) to unlock this
              session.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-full bg-[var(--brand)] text-white text-xs font-semibold cursor-pointer"
          >
            Back to Roadmap
          </button>
        </div>
      </div>
    );
  }

  // 2. Frozen Node Recovery Modal
  if (node.status === 'frozen') {
    return (
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
        <div
          className="max-w-md w-full rounded-2xl bg-[var(--bg-surface)] p-6 space-y-4"
          style={{ boxShadow: 'var(--card-shadow)' }}
        >
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 text-sky-600 dark:text-sky-400 font-bold text-sm">
              <Snowflake className="w-4 h-4" />
              Missed Day Recovery
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-full hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {node.recoveryChallenge?.taskPrompt ||
              'Complete this condensed 20-minute review to unfreeze your roadmap and stay on track for your interview date.'}
          </p>
          <button
            type="button"
            onClick={() => onRecoverFrozenNode(node.id)}
            className="w-full py-2.5 px-4 rounded-full bg-[var(--brand)] text-white font-semibold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            Complete 20m Recovery &amp; Unfreeze
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(
    2,
    '0'
  )}`;

  const aptitudeQuestions =
    node.aptitude && node.aptitude.length > 0
      ? node.aptitude
      : buildDayAptitude(node.nodeNumber);
  const coreCs = node.coreCs || buildDayCoreCs(node.nodeNumber);

  const handleCopyCode = (code: string, idx: number) => {
    navigator.clipboard?.writeText(code);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  const handleSendTutorQuestion = async (text: string) => {
    if (!text.trim() || chatLoading) return;
    const userMsg: TutorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text.trim(),
    };
    const nextHistory = [...(node.tutorMessages || []), userMsg];
    onUpdateTutorMessages(node.id, nextHistory);
    setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'chat',
          targetCompany,
          targetRole,
          node,
          question: userMsg.content,
          history: nextHistory,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { reply?: string };
        if (data.reply) {
          onUpdateTutorMessages(node.id, [
            ...nextHistory,
            {
              id: `a-${Date.now()}`,
              role: 'assistant',
              content: data.reply,
            },
          ]);
        }
      }
    } catch (err) {
      console.error('Tutor chat error:', err);
    } finally {
      setChatLoading(false);
    }
  };

  const handleCreateProblem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProbTitle.trim()) return;
    onAddProblem(
      node.id,
      newProbTitle.trim(),
      newProbDiff,
      newProbPrompt.trim() || 'Custom practice problem'
    );
    setNewProbTitle('');
    setNewProbPrompt('');
    setShowAddProblem(false);
  };

  // 3. Dedicated Full-Screen Focus Study Room
  return (
    <div className="fixed inset-0 z-50 bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col">
      {/* Studio Top Bar */}
      <header className="h-16 px-4 md:px-6 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Roadmap
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase text-[var(--brand)]">
              <span>DAY {String(node.nodeNumber).padStart(2, '0')}</span>
              <span>•</span>
              <span className="truncate">{targetCompany}</span>
            </div>
            <h1 className="text-sm font-bold truncate">{node.title}</h1>
          </div>
        </div>

        {/* 3-Step Spring Focus Stepper */}
        <nav className="hidden lg:flex items-center bg-[var(--bg-elevated)] p-1 rounded-full text-xs font-semibold border border-[var(--border-hairline)]">
          {(
            [
              { id: 'lesson', label: '1. Visual Lesson', icon: BookOpen, show: true },
              { id: 'practice', label: '2. Practice & Aptitude', icon: Code2, show: true },
              { id: 'gate', label: '3. Mentor Gate', icon: ShieldCheck, show: node.status === 'active' },
            ] as const
          )
            .filter((s) => s.show)
            .map((s) => {
              const Icon = s.icon;
              const isStepActive = step === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-colors cursor-pointer ${
                    isStepActive
                      ? 'text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isStepActive && (
                    <motion.span
                      layoutId="nexnode-study-step"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-[var(--brand)]"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">{s.label}</span>
                </button>
              );
            })}
        </nav>

        {/* Timer + Ask Mentor */}
        <div className="flex items-center gap-2 shrink-0">
          {node.status === 'active' && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-app)] border border-[var(--border-hairline)] font-mono text-xs tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[var(--brand)]" />
              <span>{formattedTime}</span>
              <button
                type="button"
                onClick={() => setTimerRunning((v) => !v)}
                className="p-0.5 rounded hover:bg-[var(--bg-elevated)] cursor-pointer"
                title={timerRunning ? 'Pause timer' : 'Start timer'}
              >
                {timerRunning ? (
                  <Pause className="w-3 h-3" />
                ) : (
                  <Play className="w-3 h-3" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(node.estimatedMins * 60);
                }}
                className="p-0.5 rounded hover:bg-[var(--bg-elevated)] cursor-pointer"
                title="Reset timer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMentorOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
              mentorOpen
                ? 'bg-[var(--brand)] text-white'
                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ask Mentor</span>
          </button>
        </div>
      </header>

      {/* Mobile Stepper */}
      <div className="lg:hidden flex border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-semibold">
        <button
          type="button"
          onClick={() => setStep('lesson')}
          className={`flex-1 py-2.5 border-b-2 cursor-pointer ${
            step === 'lesson'
              ? 'border-[var(--brand)] text-[var(--brand)]'
              : 'border-transparent text-[var(--text-secondary)]'
          }`}
        >
          1. Visual Lesson
        </button>
        <button
          type="button"
          onClick={() => setStep('practice')}
          className={`flex-1 py-2.5 border-b-2 cursor-pointer ${
            step === 'practice'
              ? 'border-[var(--brand)] text-[var(--brand)]'
              : 'border-transparent text-[var(--text-secondary)]'
          }`}
        >
          2. Practice &amp; Aptitude
        </button>
        {node.status === 'active' && (
          <button
            type="button"
            onClick={() => setStep('gate')}
            className={`flex-1 py-2.5 border-b-2 cursor-pointer ${
              step === 'gate'
                ? 'border-[var(--brand)] text-[var(--brand)]'
                : 'border-transparent text-[var(--text-secondary)]'
            }`}
          >
            3. Mentor Gate
          </button>
        )}
      </div>

      {/* Main Content + Optional Ask Mentor Side Chat */}
      <div className="flex-1 flex min-h-0 relative">
        <div className="flex-1 overflow-y-auto p-5 md:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EXPO_OUT }}
              className="max-w-5xl mx-auto space-y-6"
            >
            {/* STEP 1: VISUAL LESSON */}
            {step === 'lesson' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold tracking-tight">
                      Step 1: Visual Concept &amp; Dry-Run
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Study the execution flow and step through the interactive
                      array trace before practicing.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={loadingGuide}
                      onClick={() => void handleGenerateDeepGuide()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    >
                      {loadingGuide ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--brand)]" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5 text-[var(--brand)]" />
                      )}
                      {loadingGuide ? 'Generating Lesson...' : 'Refresh Lesson'}
                    </button>
                  </div>
                </div>

                {loadingGuide && !hasVisualGuide ? (
                  <div
                    className="p-12 rounded-2xl bg-[var(--bg-surface)] text-center space-y-3"
                    style={{ boxShadow: 'var(--card-shadow)' }}
                  >
                    <Loader2 className="w-6 h-6 animate-spin text-[var(--brand)] mx-auto" />
                    <div className="text-sm font-bold">
                      Preparing interactive visual lesson for {node.title}...
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      Building execution flowchart, live dry-run trace, code
                      template, and aptitude drills
                    </div>
                  </div>
                ) : (
                  node.concepts.map((c, idx) => (
                    <div key={`${c.title}-${idx}`} className="space-y-4">
                      <div
                        className="rounded-2xl bg-[var(--bg-surface)] p-5 space-y-2"
                        style={{ boxShadow: 'var(--card-shadow)' }}
                      >
                        <h3 className="text-base font-bold">{c.title}</h3>
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {c.summary}
                        </p>
                        <div className="text-xs px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                            Interview Rule:
                          </span>{' '}
                          {c.keyTakeaway}
                        </div>
                      </div>

                      {c.flowSteps && <VisualFlowchart steps={c.flowSteps} />}

                      {c.dryRunSteps && (
                        <InteractiveDryRun steps={c.dryRunSteps} />
                      )}

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        {c.detailedExplanation && (
                          <div
                            className="lg:col-span-6 rounded-2xl bg-[var(--bg-surface)] p-5 space-y-2"
                            style={{ boxShadow: 'var(--card-shadow)' }}
                          >
                            <div className="text-xs font-bold">
                              Step-by-Step Explanation
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                              {c.detailedExplanation}
                            </p>
                          </div>
                        )}

                        {c.codeSnippet && (
                          <div className="lg:col-span-6 rounded-2xl bg-[var(--bg-code)] border border-[var(--border-hairline)] text-zinc-100 p-5 flex flex-col">
                            <div className="flex items-center justify-between mb-2.5">
                              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                                Reference Pattern
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyCode(c.codeSnippet!, idx)
                                }
                                className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                              >
                                {copiedIdx === idx ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-400" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    Copy
                                  </>
                                )}
                              </button>
                            </div>
                            <pre className="text-[11px] font-mono leading-relaxed overflow-x-auto flex-1">
                              {c.codeSnippet}
                            </pre>
                          </div>
                        )}
                      </div>

                      {c.commonMistakes && c.commonMistakes.length > 0 && (
                        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-4 space-y-1.5">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-300">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Common Interview Traps
                          </div>
                          <ul className="space-y-1 text-xs text-[var(--text-secondary)] list-disc list-inside">
                            {c.commonMistakes.map((m) => (
                              <li key={m}>{m}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setStep('practice')}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white font-semibold text-xs shadow-sm cursor-pointer"
                  >
                    Next: Practice &amp; Aptitude
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            )}

            {/* STEP 2: PRACTICE, APTITUDE & CORE CS */}
            {step === 'practice' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold tracking-tight">
                      Step 2: Aptitude, Core CS &amp; Coding Pad
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Solve today’s Round 1 Aptitude, Core CS check, and write
                      your code approach before facing the Mentor Gate.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left: Aptitude + Core CS + Problems */}
                  <div className="lg:col-span-6 space-y-5">
                    <section className="space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        Round 1 • Quantitative &amp; Logical Aptitude
                      </h3>
                      <AptitudeMiniDrill questions={aptitudeQuestions} />
                    </section>

                    <section className="space-y-2.5">
                      <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        <Cpu className="w-3.5 h-3.5" />
                        Core CS Rapid Check • {coreCs.topic}
                      </h3>
                      <div
                        className="rounded-2xl bg-[var(--bg-surface)] p-4 space-y-3"
                        style={{ boxShadow: 'var(--card-shadow)' }}
                      >
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {coreCs.summary}
                        </p>
                        <div className="p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-hairline)] space-y-2">
                          <div className="text-xs font-semibold">
                            {coreCs.interviewQuestion}
                          </div>
                          <button
                            type="button"
                            onClick={() => setRevealCoreCs((v) => !v)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--brand)] cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            {revealCoreCs ? 'Hide Answer' : 'Reveal Answer'}
                          </button>
                          {revealCoreCs && (
                            <p className="text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed">
                              {coreCs.answerKey}
                            </p>
                          )}
                        </div>
                      </div>
                    </section>

                    <section className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          Coding Practice Tasks
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowAddProblem((v) => !v)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--brand)] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          Add Problem
                        </button>
                      </div>

                      {showAddProblem && (
                        <form
                          onSubmit={handleCreateProblem}
                          className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] space-y-2.5"
                        >
                          <div className="flex gap-2">
                            <input
                              type="text"
                              required
                              value={newProbTitle}
                              onChange={(e) => setNewProbTitle(e.target.value)}
                              placeholder="Problem title"
                              className="flex-1 bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-xl px-3 py-1.5 text-xs"
                            />
                            <select
                              value={newProbDiff}
                              onChange={(e) =>
                                setNewProbDiff(
                                  e.target.value as 'Easy' | 'Medium' | 'Hard'
                                )
                              }
                              className="bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-xl px-2.5 py-1.5 text-xs"
                            >
                              <option value="Easy">Easy</option>
                              <option value="Medium">Medium</option>
                              <option value="Hard">Hard</option>
                            </select>
                          </div>
                          <input
                            type="text"
                            value={newProbPrompt}
                            onChange={(e) => setNewProbPrompt(e.target.value)}
                            placeholder="Description (optional)"
                            className="w-full bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-xl px-3 py-1.5 text-xs"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setShowAddProblem(false)}
                              className="px-3 py-1 text-xs text-[var(--text-secondary)] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-1 rounded-full bg-[var(--brand)] text-white text-xs font-semibold cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        </form>
                      )}

                      {node.problems.map((p) => (
                        <div
                          key={p.id}
                          className={`rounded-2xl border p-4 ${
                            p.completed
                              ? 'bg-emerald-500/10 border-emerald-500/35'
                              : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-semibold text-xs">
                                  {p.title}
                                </span>
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] font-medium">
                                  {p.difficulty}
                                </span>
                              </div>
                              <p className="text-xs text-[var(--text-secondary)]">
                                {p.prompt}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onToggleProblem(node.id, p.id)}
                                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer ${
                                  p.completed
                                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-400'
                                    : 'bg-[var(--bg-app)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
                                }`}
                              >
                                {p.completed && <Check className="w-3 h-3" />}
                                {p.completed ? 'Solved' : 'Mark Solved'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteProblem(node.id, p.id)}
                                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          {p.hint && (
                            <div className="mt-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenHints((prev) => ({
                                    ...prev,
                                    [p.id]: !prev[p.id],
                                  }))
                                }
                                className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                              >
                                <HelpCircle className="w-3 h-3" />
                                {openHints[p.id] ? 'Hide Hint' : 'Show Hint'}
                              </button>
                              {openHints[p.id] && (
                                <p className="mt-1.5 text-xs text-[var(--text-secondary)] bg-[var(--bg-app)] rounded-xl p-2.5">
                                  {p.hint}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </section>
                  </div>

                  {/* Right: Built-in Code & Logic Scratchpad + Notes */}
                  <div className="lg:col-span-6 space-y-5 lg:sticky lg:top-4">
                    <div
                      className="rounded-2xl bg-[var(--bg-surface)] p-4 space-y-2.5"
                      style={{ boxShadow: 'var(--card-shadow)' }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold">
                          Code &amp; Logic Pad
                        </span>
                        <span className="text-[10px] font-mono text-[var(--text-muted)]">
                          Auto-saved
                        </span>
                      </div>
                      <textarea
                        rows={11}
                        value={node.codeScratchpad || ''}
                        onChange={(e) =>
                          onUpdateScratchpad(node.id, e.target.value)
                        }
                        placeholder={`// Write your pseudocode, dry run, or solution for ${
                          node.problems[0]?.title || node.title
                        }...`}
                        className="w-full rounded-xl bg-[var(--bg-code)] border border-[var(--border-hairline)] text-zinc-100 p-3.5 font-mono text-xs leading-relaxed placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
                      />
                    </div>

                    <div
                      className="rounded-2xl bg-[var(--bg-surface)] p-4 space-y-2"
                      style={{ boxShadow: 'var(--card-shadow)' }}
                    >
                      <label className="block text-xs font-bold">
                        Personal Revision Notes
                      </label>
                      <textarea
                        rows={4}
                        value={node.personalNotes || ''}
                        onChange={(e) => onUpdateNotes(node.id, e.target.value)}
                        placeholder="Key formulas, edge cases, or mistakes to remember..."
                        className="w-full rounded-xl bg-[var(--bg-app)] border border-[var(--border-hairline)] p-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand)]"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep('lesson')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-semibold cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to Lesson
                  </button>

                  {node.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => setStep('gate')}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white font-semibold text-xs shadow-sm cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Proceed to Verification Gate
                    </button>
                  )}
                </div>
              </>
            )}

            {/* STEP 3: STRICT MENTOR VERIFICATION GATE */}
            {step === 'gate' && (
              <div
                className="max-w-3xl mx-auto rounded-2xl bg-[var(--bg-surface)] p-6"
                style={{ boxShadow: 'var(--card-shadow)' }}
              >
                <GatekeeperPanel
                  node={node}
                  targetCompany={targetCompany}
                  targetRole={targetRole}
                  weaknesses={weaknesses}
                  onBack={() => setStep('practice')}
                  onUnlockSuccess={(score, weakConcepts) =>
                    onUnlockNode(node.id, score, weakConcepts)
                  }
                  onRecordWeakness={onRecordWeakness}
                />
              </div>
            )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Slide-Over Ask Mentor Q&A Panel */}
        <AnimatePresence>
          {mentorOpen && (
            <motion.aside
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.22, ease: EXPO_OUT }}
              className="w-full sm:w-96 border-l border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col shrink-0"
            >
            <div className="p-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
              <div>
                <div className="text-xs font-bold">Ask NexNode Mentor</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  Scoped to Day {String(node.nodeNumber).padStart(2, '0')}
                </div>
              </div>
              <button
                type="button"
                aria-label="Close mentor panel"
                onClick={() => setMentorOpen(false)}
                className="p-1.5 rounded-full hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-[var(--border-hairline)] flex flex-wrap gap-1.5">
              {TUTOR_QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => void handleSendTutorQuestion(qp)}
                  className="px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {qp}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {(!node.tutorMessages || node.tutorMessages.length === 0) && (
                <div className="text-center text-xs text-[var(--text-muted)] py-8">
                  Stuck on a dry-run step or edge case? Ask a question below.
                </div>
              )}

              {(node.tutorMessages || []).map((msg) => (
                <div
                  key={msg.id}
                  className={`p-3 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'ml-6 bg-[var(--brand)] text-white'
                      : 'mr-3 bg-[var(--bg-app)] border border-[var(--border-hairline)]'
                  }`}
                >
                  {msg.content}
                </div>
              ))}

              {chatLoading && (
                <div className="p-3 rounded-2xl bg-[var(--bg-app)] border border-[var(--border-hairline)] inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--brand)]" />
                  Thinking...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendTutorQuestion(chatInput);
              }}
              className="p-3 border-t border-[var(--border-hairline)] flex gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask anything about today..."
                className="flex-1 bg-[var(--bg-app)] border border-[var(--border-strong)] rounded-full px-3.5 py-2 text-xs focus:outline-none focus:border-[var(--brand)]"
              />
              <button
                type="submit"
                aria-label="Send"
                disabled={!chatInput.trim() || chatLoading}
                className="px-3.5 py-2 rounded-full bg-[var(--brand)] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {node.status === 'completed' && (
        <div className="px-6 py-3 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 shrink-0">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            Day Completed • Gate Score: {node.gateScore ?? 100}%
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-[var(--brand)] cursor-pointer"
          >
            Back to Roadmap
          </button>
        </div>
      )}
    </div>
  );
}

