'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Code2,
  Copy,
  HelpCircle,
  Loader2,
  Lock,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  Snowflake,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  RoadmapNodeData,
  StudyConcept,
  TutorMessage,
  WeaknessItem,
} from '@/types/nexnode';
import { GatekeeperPanel } from './GatekeeperPanel';

interface FocusDrawerProps {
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
  onUpdateConcepts: (nodeId: string, concepts: StudyConcept[]) => void;
  onUpdateTutorMessages: (nodeId: string, messages: TutorMessage[]) => void;
  onUnlockNode: (nodeId: string, score: number, weakConcepts: string[]) => void;
  onRecordWeakness: (weakConcepts: string[]) => void;
  onRecoverFrozenNode: (nodeId: string) => void;
}

const TUTOR_QUICK_PROMPTS = [
  'Walk me through a step-by-step dry run example',
  'What edge cases do interviewers test here?',
  'Show the optimal code with time & space complexity',
];

export function FocusDrawer({
  node,
  targetCompany,
  targetRole,
  weaknesses,
  onClose,
  onToggleProblem,
  onAddProblem,
  onDeleteProblem,
  onUpdateNotes,
  onUpdateConcepts,
  onUpdateTutorMessages,
  onUnlockNode,
  onRecordWeakness,
  onRecoverFrozenNode,
}: FocusDrawerProps) {
  const [mode, setMode] = useState<'lesson' | 'practice' | 'tutor' | 'check'>(
    'lesson'
  );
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
  const hasVisualGuide = Boolean(node?.concepts?.[0]?.visualDiagram);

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
        const data = (await res.json()) as { concepts?: StudyConcept[] };
        if (data.concepts && data.concepts.length > 0) {
          onUpdateConcepts(node.id, data.concepts);
        }
      }
    } catch (err) {
      console.error('Failed to load deep visual lesson:', err);
    } finally {
      setLoadingGuide(false);
    }
  }, [node, loadingGuide, targetCompany, targetRole, onUpdateConcepts]);

  useEffect(() => {
    setMode('lesson');
    setOpenHints({});
    setTimerRunning(false);
    setShowAddProblem(false);
    setChatInput('');
    if (nodeId) {
      setSecondsLeft((nodeStatus === 'frozen' ? 20 : nodeMins) * 60);
    }
  }, [nodeId, nodeStatus, nodeMins]);

  // Auto-generate visual guide when opening an active or completed node without visuals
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

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(
    2,
    '0'
  )}`;

  const handleCopyCode = (code: string, idx: number) => {
    navigator.clipboard?.writeText(code);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  const handleSendTutorQuestion = async (text: string) => {
    if (!node || !text.trim() || chatLoading) return;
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
    if (!node || !newProbTitle.trim()) return;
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

  return (
    <AnimatePresence>
      {node && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-40"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            className="fixed top-0 right-0 h-full w-full lg:w-[60%] max-w-3xl bg-[var(--bg-surface)] text-[var(--text-primary)] border-l border-[var(--border-hairline)] z-50 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--text-muted)]">
                  <span>DAY {String(node.nodeNumber).padStart(2, '0')}</span>
                  <span>•</span>
                  <span>{node.scheduledDateLabel}</span>
                </div>
                <h2 className="text-base font-bold truncate mt-0.5">
                  {node.title}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {(node.status === 'active' || node.status === 'frozen') && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-app)] border border-[var(--border-hairline)] font-mono text-xs tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[var(--brand)]" />
                    <span>{formattedTime}</span>
                    <button
                      type="button"
                      onClick={() => setTimerRunning((v) => !v)}
                      className="ml-1 p-0.5 rounded hover:bg-[var(--bg-elevated)] cursor-pointer"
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
                        setSecondsLeft(
                          (node.status === 'frozen' ? 20 : node.estimatedMins) * 60
                        );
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
                  onClick={onClose}
                  className="p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                  aria-label="Close panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            {(node.status === 'active' || node.status === 'completed') && (
              <div className="px-6 py-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-app)] flex items-center gap-1.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setMode('lesson')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    mode === 'lesson'
                      ? 'bg-[var(--brand)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Visual Lesson
                </button>
                <button
                  type="button"
                  onClick={() => setMode('practice')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    mode === 'practice'
                      ? 'bg-[var(--brand)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  Practice &amp; Notes
                </button>
                <button
                  type="button"
                  onClick={() => setMode('tutor')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    mode === 'tutor'
                      ? 'bg-[var(--brand)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Ask AI Tutor
                </button>
                {node.status === 'active' && (
                  <button
                    type="button"
                    onClick={() => setMode('check')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      mode === 'check'
                        ? 'bg-[var(--brand)] text-white'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    Verify &amp; Unlock
                  </button>
                )}
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {node.status === 'locked' ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16 px-4">
                  <div className="w-11 h-11 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-center justify-center mb-3">
                    <Lock className="w-5 h-5 text-[var(--text-muted)]" />
                  </div>
                  <h3 className="text-sm font-bold mb-1">
                    Day {String(node.nodeNumber).padStart(2, '0')} is Locked
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] max-w-sm leading-relaxed">
                    Complete your current active day first to unlock this
                    session’s visual lesson and practice problems.
                  </p>
                </div>
              ) : node.status === 'frozen' ? (
                <div className="rounded-2xl bg-sky-500/10 border border-sky-500/30 p-5 space-y-4">
                  <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400 font-bold text-sm">
                    <Snowflake className="w-4 h-4" />
                    Missed Day Recovery
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {node.recoveryChallenge?.taskPrompt ||
                      'Complete this condensed 20-minute review to unfreeze your roadmap.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onRecoverFrozenNode(node.id)}
                    className="w-full py-2.5 px-4 rounded-full bg-[var(--brand)] text-white font-semibold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    Complete Recovery &amp; Resume
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : mode === 'lesson' ? (
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold">
                        Visual Concept Guide
                      </h3>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Step-by-step mental model, dry-run trace, code pattern,
                        and interview traps.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={loadingGuide}
                      onClick={() => void handleGenerateDeepGuide()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-elevated)] text-[11px] font-semibold hover:opacity-90 disabled:opacity-50 shrink-0 cursor-pointer"
                    >
                      {loadingGuide ? (
                        <Loader2 className="w-3 h-3 animate-spin text-[var(--brand)]" />
                      ) : (
                        <Sparkles className="w-3 h-3 text-[var(--brand)]" />
                      )}
                      {loadingGuide ? 'Generating...' : 'Regenerate Visuals'}
                    </button>
                  </div>

                  {loadingGuide && !hasVisualGuide ? (
                    <div className="p-8 rounded-2xl bg-[var(--bg-app)] border border-[var(--border-hairline)] text-center space-y-2">
                      <Loader2 className="w-5 h-5 animate-spin text-[var(--brand)] mx-auto" />
                      <div className="text-xs font-semibold">
                        Building detailed visual breakdown for {node.title}...
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        Generating trace diagram, dry-run steps, and code pattern
                      </div>
                    </div>
                  ) : (
                    node.concepts.map((c, idx) => (
                      <div
                        key={`${c.title}-${idx}`}
                        className="rounded-2xl bg-[var(--bg-app)] border border-[var(--border-hairline)] p-5 space-y-4"
                      >
                        <div>
                          <h4 className="font-bold text-sm mb-1">{c.title}</h4>
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                            {c.summary}
                          </p>
                        </div>

                        {c.visualDiagram && (
                          <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand)] mb-2">
                              Visual Flow / Trace Diagram
                            </div>
                            <pre className="text-[11px] font-mono leading-relaxed text-[var(--text-primary)] overflow-x-auto whitespace-pre-wrap">
                              {c.visualDiagram}
                            </pre>
                          </div>
                        )}

                        {c.detailedExplanation && (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-bold text-[var(--text-primary)]">
                              Step-by-Step Breakdown
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                              {c.detailedExplanation}
                            </p>
                          </div>
                        )}

                        {c.codeSnippet && (
                          <div className="rounded-xl bg-[#0f172a] text-slate-100 p-4 relative">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                                Reference Pattern
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyCode(c.codeSnippet!, idx)
                                }
                                className="inline-flex items-center gap-1 text-[10px] text-slate-300 hover:text-white cursor-pointer"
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
                            <pre className="text-[11px] font-mono leading-relaxed overflow-x-auto">
                              {c.codeSnippet}
                            </pre>
                          </div>
                        )}

                        {c.commonMistakes && c.commonMistakes.length > 0 && (
                          <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3.5 space-y-1.5">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-600 dark:text-amber-300">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Common Interview Traps
                            </div>
                            <ul className="space-y-1 text-[11px] text-[var(--text-secondary)] list-disc list-inside">
                              {c.commonMistakes.map((m) => (
                                <li key={m}>{m}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="text-[11px] px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                            Key takeaway:
                          </span>{' '}
                          {c.keyTakeaway}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : mode === 'practice' ? (
                <>
                  <section>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)]">
                        <Code2 className="w-3.5 h-3.5" />
                        Practice Problems
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowAddProblem((v) => !v)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--brand)] hover:underline cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        Add Problem
                      </button>
                    </div>

                    {showAddProblem && (
                      <form
                        onSubmit={handleCreateProblem}
                        className="mb-3 p-4 rounded-2xl bg-[var(--bg-app)] border border-[var(--border-strong)] space-y-2.5"
                      >
                        <div className="flex gap-2">
                          <input
                            type="text"
                            required
                            value={newProbTitle}
                            onChange={(e) => setNewProbTitle(e.target.value)}
                            placeholder="Problem title or LeetCode link"
                            className="flex-1 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl px-3 py-1.5 text-xs"
                          />
                          <select
                            value={newProbDiff}
                            onChange={(e) =>
                              setNewProbDiff(
                                e.target.value as 'Easy' | 'Medium' | 'Hard'
                              )
                            }
                            className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl px-2.5 py-1.5 text-xs"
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
                          placeholder="Short description or goal (optional)"
                          className="w-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl px-3 py-1.5 text-xs"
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

                    <div className="space-y-2.5">
                      {node.problems.map((p) => (
                        <div
                          key={p.id}
                          className={`rounded-2xl border p-4 transition-colors ${
                            p.completed
                              ? 'bg-emerald-500/10 border-emerald-500/35'
                              : 'bg-[var(--bg-app)] border-[var(--border-hairline)]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-semibold text-xs">
                                  {p.title}
                                </span>
                                <span
                                  className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                                    p.difficulty === 'Easy'
                                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                      : p.difficulty === 'Medium'
                                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                                      : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                                  }`}
                                >
                                  {p.difficulty}
                                </span>
                              </div>
                              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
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
                                    : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
                                }`}
                              >
                                {p.completed && <Check className="w-3 h-3" />}
                                {p.completed ? 'Done' : 'Mark Done'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteProblem(node.id, p.id)}
                                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                                title="Remove problem"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {p.hint && (
                            <div className="mt-2.5">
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
                                <p className="mt-2 text-xs text-[var(--text-secondary)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-2.5">
                                  {p.hint}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h3 className="text-xs font-bold text-[var(--text-secondary)] mb-2">
                      Personal Study Notes
                    </h3>
                    <textarea
                      rows={4}
                      value={node.personalNotes || ''}
                      onChange={(e) => onUpdateNotes(node.id, e.target.value)}
                      placeholder="Write your own summary, formulas, edge cases, or links for today..."
                      className="w-full bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-2xl p-3.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand)]"
                    />
                  </section>
                </>
              ) : mode === 'tutor' ? (
                <div className="flex flex-col h-full min-h-[380px] space-y-4">
                  <div>
                    <h3 className="text-sm font-bold">
                      Ask NexNode AI Tutor (ChatGPT-style)
                    </h3>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Ask anything about today’s concept, dry-run steps, or
                      practice problems.
                    </p>
                  </div>

                  {/* Quick prompts */}
                  <div className="flex flex-wrap gap-1.5">
                    {TUTOR_QUICK_PROMPTS.map((qp) => (
                      <button
                        key={qp}
                        type="button"
                        onClick={() => void handleSendTutorQuestion(qp)}
                        className="px-3 py-1.5 rounded-full bg-[var(--bg-elevated)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        {qp}
                      </button>
                    ))}
                  </div>

                  {/* Messages */}
                  <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                    {(!node.tutorMessages ||
                      node.tutorMessages.length === 0) && (
                      <div className="p-6 rounded-2xl bg-[var(--bg-app)] border border-[var(--border-hairline)] text-center text-xs text-[var(--text-muted)]">
                        Click a prompt above or ask a question below to start a
                        detailed visual walkthrough.
                      </div>
                    )}

                    {(node.tutorMessages || []).map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-3.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${
                          msg.role === 'user'
                            ? 'ml-8 bg-[var(--brand)] text-white'
                            : 'mr-4 bg-[var(--bg-app)] border border-[var(--border-hairline)] text-[var(--text-primary)]'
                        }`}
                      >
                        {msg.content}
                      </div>
                    ))}

                    {chatLoading && (
                      <div className="p-3.5 rounded-2xl mr-4 bg-[var(--bg-app)] border border-[var(--border-hairline)] inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--brand)]" />
                        Thinking...
                      </div>
                    )}
                  </div>

                  {/* Chat input */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleSendTutorQuestion(chatInput);
                    }}
                    className="flex gap-2 pt-2 border-t border-[var(--border-hairline)]"
                  >
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder={`Ask about ${node.title}...`}
                      className="flex-1 bg-[var(--bg-app)] border border-[var(--border-strong)] rounded-full px-4 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand)]"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim() || chatLoading}
                      className="px-4 py-2 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Ask
                    </button>
                  </form>
                </div>
              ) : (
                <GatekeeperPanel
                  node={node}
                  targetCompany={targetCompany}
                  targetRole={targetRole}
                  weaknesses={weaknesses}
                  onBack={() => setMode('lesson')}
                  onUnlockSuccess={(score, weakConcepts) =>
                    onUnlockNode(node.id, score, weakConcepts)
                  }
                  onRecordWeakness={onRecordWeakness}
                />
              )}
            </div>

            {/* Footer CTA */}
            {node.status === 'active' && mode !== 'check' && (
              <div className="px-6 py-4 border-t border-[var(--border-hairline)] bg-[var(--bg-app)] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onUnlockNode(node.id, 100, [])}
                  className="px-4 py-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-semibold hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  Mark Done Manually
                </button>
                <button
                  type="button"
                  onClick={() => setMode('check')}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white font-semibold text-xs shadow-xs cursor-pointer"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  Verify &amp; Unlock Next
                </button>
              </div>
            )}

            {node.status === 'completed' && (
              <div className="px-6 py-3.5 border-t border-[var(--border-hairline)] bg-[var(--bg-app)] flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  Completed • Score: {node.gateScore ?? 100}%
                </span>
                <span className="text-[var(--text-muted)]">Unlocked</span>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
