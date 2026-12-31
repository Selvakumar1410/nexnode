'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
} from 'lucide-react';
import { generateGateQuestions } from '@/lib/curriculum';
import {
  GateEvaluationResult,
  RoadmapNodeData,
  WeaknessItem,
} from '@/types/nexnode';

interface GatekeeperPanelProps {
  node: RoadmapNodeData;
  targetCompany: string;
  targetRole: string;
  weaknesses: WeaknessItem[];
  onBack: () => void;
  onUnlockSuccess: (score: number, weakConcepts: string[]) => void;
  onRecordWeakness: (weakConcepts: string[]) => void;
}

export function GatekeeperPanel({
  node,
  targetCompany,
  targetRole,
  weaknesses,
  onBack,
  onUnlockSuccess,
  onRecordWeakness,
}: GatekeeperPanelProps) {
  const questions = useMemo(
    () => generateGateQuestions(node, weaknesses, targetCompany),
    [node, weaknesses, targetCompany]
  );

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<GateEvaluationResult | null>(null);

  const allAnswered = questions.every(
    (q) => (answers[q.id] || '').trim().length >= 8
  );

  const handleSubmit = async () => {
    setSubmitting(true);
    setResult(null);

    try {
      const res = await fetch('/api/gatekeeper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetCompany,
          targetRole,
          node,
          questions,
          answers,
        }),
      });
      const data = (await res.json()) as GateEvaluationResult;
      setResult(data);

      if (!data.passed && data.weak_concepts?.length) {
        onRecordWeakness(data.weak_concepts);
      }
    } catch {
      setResult({
        passed: false,
        score: 0,
        weak_concepts: ['Evaluation Error'],
        mentor_message:
          'Could not reach evaluation service. Please try again or mark completed manually.',
        source: 'local_rubric',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Study
        </button>
        <span className="text-[11px] font-medium text-[var(--text-muted)]">
          Pass threshold: ≥ 70%
        </span>
      </div>

      <div>
        <h3 className="text-sm font-bold">
          Day <span className="font-mono">{String(node.nodeNumber).padStart(2, '0')}</span> Readiness Check
        </h3>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Answer in plain English or pseudocode to verify your understanding before unlocking the next day.
        </p>
      </div>

      <div className="space-y-3.5">
        {questions.map((q, idx) => (
          <div
            key={q.id}
            className="bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-xl p-4"
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                Q{idx + 1} • {q.label}
              </span>
              {q.isWeaknessRepetition && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  Revision Check
                </span>
              )}
            </div>
            <p className="text-xs mb-3 leading-relaxed">{q.prompt}</p>
            <textarea
              rows={3}
              value={answers[q.id] || ''}
              onChange={(e) =>
                setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
              }
              placeholder="Write your explanation, Big-O complexity, and edge cases..."
              className="w-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand)]"
            />
          </div>
        ))}
      </div>

      {result && (
        <div
          className={`rounded-xl border p-4 ${
            result.passed
              ? 'bg-emerald-500/10 border-emerald-500/35'
              : 'bg-amber-500/10 border-amber-500/35'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              {result.passed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              )}
              <span className="font-semibold text-xs">
                {result.passed ? 'Check Passed' : 'Needs Review'}
              </span>
            </div>
            <span className="text-xs font-mono font-bold">
              {result.score}/100
            </span>
          </div>

          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {result.mentor_message}
          </p>

          {result.weak_concepts.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {result.weak_concepts.map((wc) => (
                <span
                  key={wc}
                  className="text-[11px] px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-amber-500/25 text-amber-700 dark:text-amber-300"
                >
                  {wc}
                </span>
              ))}
            </div>
          )}

          {result.micro_revision_note && !result.passed && (
            <div className="mt-3 p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)] block mb-1">
                Revision Note:
              </strong>
              {result.micro_revision_note}
            </div>
          )}

          {result.passed && (
            <button
              type="button"
              onClick={() =>
                onUnlockSuccess(result.score, result.weak_concepts)
              }
              className="mt-4 w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              Unlock Next Day
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {(!result || !result.passed) && (
        <button
          type="button"
          disabled={!allAnswered || submitting}
          onClick={handleSubmit}
          className="w-full py-3 px-5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Grading Verification Gate...
            </>
          ) : (
            <>
              <ClipboardCheck className="w-3.5 h-3.5" />
              {result ? 'Re-Submit Verification Gate' : 'Submit Verification Gate (>= 70% Required)'}
            </>
          )}
        </button>
      )}
    </div>
  );
}
