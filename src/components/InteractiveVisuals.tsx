'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { AptitudeQuestion, DryRunStep, FlowStep } from '@/types/nexnode';

export function VisualFlowchart({ steps }: { steps: FlowStep[] }) {
  if (!steps || steps.length === 0) return null;

  return (
    <div
      className="rounded-2xl bg-[var(--bg-surface)] p-5"
      style={{ boxShadow: 'var(--card-shadow)' }}
    >
      <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--brand)] mb-4">
        Visual Execution Flow
      </div>

      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2 overflow-x-auto pb-1">
        {steps.map((step, idx) => {
          const badgeStyle =
            step.kind === 'start'
              ? 'bg-[var(--brand)] text-white'
              : step.kind === 'decision'
              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30'
              : step.kind === 'end'
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]';

          return (
            <div
              key={`${step.title}-${idx}`}
              className="flex flex-col md:flex-row items-center gap-2 flex-1 min-w-[150px]"
            >
              <div className="w-full rounded-xl bg-[var(--bg-app)] border border-[var(--border-hairline)] p-3.5 flex-1">
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeStyle}`}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {step.title}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  {step.detail}
                </p>
              </div>

              {idx < steps.length - 1 && (
                <>
                  <ArrowRight className="hidden md:block w-4 h-4 text-[var(--brand)] shrink-0" />
                  <ArrowDown className="md:hidden w-4 h-4 text-[var(--brand)] shrink-0" />
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function InteractiveDryRun({ steps }: { steps: DryRunStep[] }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [steps]);

  useEffect(() => {
    if (!playing || !steps || steps.length <= 1) return;
    const id = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= steps.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1500);
    return () => clearInterval(id);
  }, [playing, steps]);

  if (!steps || steps.length === 0) return null;
  const current = steps[Math.min(stepIdx, steps.length - 1)];

  return (
    <div
      className="rounded-2xl bg-[var(--bg-surface)] p-5 space-y-4"
      style={{ boxShadow: 'var(--card-shadow)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--brand)]">
            Interactive Dry-Run Visualizer
          </div>
          <div className="text-xs font-bold mt-0.5">{current.stepLabel}</div>
        </div>

        {/* Controls */}
        <div className="inline-flex items-center gap-1.5 bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-full p-1">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => {
              setPlaying(false);
              setStepIdx((i) => Math.max(0, i - 1));
            }}
            className="p-1.5 rounded-full hover:bg-[var(--bg-elevated)] disabled:opacity-30 cursor-pointer"
            title="Previous step"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (stepIdx >= steps.length - 1) setStepIdx(0);
              setPlaying((p) => !p);
            }}
            className="px-2.5 py-1 rounded-full bg-[var(--brand)] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            {playing ? (
              <>
                <Pause className="w-3 h-3" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-3 h-3" />
                Play
              </>
            )}
          </button>
          <button
            type="button"
            disabled={stepIdx >= steps.length - 1}
            onClick={() => {
              setPlaying(false);
              setStepIdx((i) => Math.min(steps.length - 1, i + 1));
            }}
            className="p-1.5 rounded-full hover:bg-[var(--bg-elevated)] disabled:opacity-30 cursor-pointer"
            title="Next step"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx(0);
            }}
            className="p-1.5 rounded-full hover:bg-[var(--bg-elevated)] cursor-pointer"
            title="Reset"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
          <span className="px-2 text-[11px] font-mono text-[var(--text-muted)]">
            {stepIdx + 1}/{steps.length}
          </span>
        </div>
      </div>

      {/* Visual Cells + Pointers (fallback to Variable State Cards if arrayValues is empty) */}
      <div className="p-4 rounded-xl bg-[var(--bg-app)] border border-[var(--border-hairline)] overflow-x-auto">
        {current.arrayValues && current.arrayValues.length > 0 ? (
          <div className="flex items-end gap-2.5 min-w-max py-2">
            {current.arrayValues.map((val, idx) => {
              const ptrs = (current.pointers || []).filter(
                (p) => p.index === idx
              );
              const isHighlighted = ptrs.length > 0;
              return (
                <div key={idx} className="flex flex-col items-center gap-1.5">
                  <div className="h-5 flex items-center gap-1">
                    {ptrs.map((p) => (
                      <span
                        key={p.label}
                        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                          p.color === 'emerald'
                            ? 'bg-emerald-500 text-white'
                            : p.color === 'amber'
                            ? 'bg-amber-500 text-white'
                            : 'bg-[var(--brand)] text-white'
                        }`}
                      >
                        {p.label}
                      </span>
                    ))}
                  </div>

                  <motion.div
                    layout
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className={`min-w-[48px] px-3 h-12 rounded-xl border-2 flex items-center justify-center font-mono text-sm font-bold transition-colors ${
                      isHighlighted
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)] scale-105'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    {val}
                  </motion.div>

                  <span className="text-[10px] font-mono text-[var(--text-muted)]">
                    [{idx}]
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3 py-1">
            {Object.entries(current.variables || {}).map(([k, v]) => (
              <div
                key={k}
                className="px-4 py-2.5 rounded-xl border-2 border-[var(--brand)] bg-[var(--brand-soft)] font-mono text-xs"
              >
                <div className="text-[10px] uppercase text-[var(--text-muted)]">
                  {k}
                </div>
                <div className="text-sm font-bold text-[var(--brand)] mt-0.5">
                  {v || '""'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Variables & Step Narration */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
        <div className="md:col-span-5 flex flex-wrap gap-1.5">
          {Object.entries(current.variables || {}).map(([k, v]) => (
            <div
              key={k}
              className="px-2.5 py-1 rounded-lg bg-[var(--bg-app)] border border-[var(--border-hairline)] text-[11px] font-mono"
            >
              <span className="text-[var(--text-muted)]">{k}:</span>{' '}
              <span className="font-bold text-[var(--text-primary)]">{v}</span>
            </div>
          ))}
        </div>
        <div className="md:col-span-7 text-xs text-[var(--text-secondary)] leading-relaxed bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-xl p-3">
          {current.explanation}
        </div>
      </div>
    </div>
  );
}

export function AptitudeMiniDrill({
  questions,
}: {
  questions: AptitudeQuestion[];
}) {
  const [selected, setSelected] = useState<Record<string, number>>({});

  if (!questions || questions.length === 0) return null;

  return (
    <div className="space-y-3">
      {questions.map((q, idx) => {
        const chosen = selected[q.id];
        const answered = chosen !== undefined;
        const isCorrect = chosen === q.correctIndex;

        return (
          <div
            key={q.id}
            className="rounded-2xl bg-[var(--bg-surface)] p-4 space-y-3"
            style={{ boxShadow: 'var(--card-shadow)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
                Aptitude Q{idx + 1} • {q.topic}
              </span>
              {answered && (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                    isCorrect
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-500'
                  }`}
                >
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Correct
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5" />
                      Review Answer
                    </>
                  )}
                </span>
              )}
            </div>

            <p className="text-xs font-medium leading-relaxed">{q.question}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {q.options.map((opt, optIdx) => {
                const picked = chosen === optIdx;
                const rightOpt = optIdx === q.correctIndex;
                let btnClass =
                  'bg-[var(--bg-app)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]';
                if (answered) {
                  if (rightOpt) {
                    btnClass =
                      'bg-emerald-500/10 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-semibold';
                  } else if (picked) {
                    btnClass =
                      'bg-rose-500/10 border-rose-500 text-rose-600 dark:text-rose-300';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setSelected((prev) => ({ ...prev, [q.id]: optIdx }))
                    }
                    className={`px-3 py-2 rounded-xl border text-left text-xs transition-colors cursor-pointer ${btnClass}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {answered && (
              <div className="p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-hairline)] text-[11px] text-[var(--text-secondary)] leading-relaxed">
                <strong className="text-[var(--text-primary)]">
                  Solution:{' '}
                </strong>
                {q.explanation}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

