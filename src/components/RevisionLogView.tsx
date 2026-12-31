'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { WeaknessItem } from '@/types/nexnode';
import { EXPO_OUT } from './MotionPrimitives';

interface RevisionLogViewProps {
  items: WeaknessItem[];
  onAdd: (topicTag: string, mistakeSummary: string) => void;
  onToggleMastered: (id: string) => void;
  onDelete: (id: string) => void;
}

export function RevisionLogView({
  items,
  onAdd,
  onToggleMastered,
  onDelete,
}: RevisionLogViewProps) {
  const [topicTag, setTopicTag] = useState('');
  const [mistakeSummary, setMistakeSummary] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicTag.trim()) return;
    onAdd(
      topicTag.trim(),
      mistakeSummary.trim() || 'Added manually for revision'
    );
    setTopicTag('');
    setMistakeSummary('');
  };

  return (
    <div className="h-full overflow-y-auto p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-base font-bold tracking-tight">
          Revision &amp; Mistake Log
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Track weak topics manually or from Mentor Gate feedback. Unmastered
          items are re-tested automatically until mastered.
        </p>
      </div>

      {/* Add Manual Revision Item */}
      <form
        onSubmit={handleSubmit}
        className="bg-[var(--bg-surface)] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3"
        style={{ boxShadow: 'var(--card-shadow)' }}
      >
        <input
          type="text"
          value={topicTag}
          onChange={(e) => setTopicTag(e.target.value)}
          placeholder="Topic (e.g. Sliding Window Edge Case)"
          className="sm:col-span-4 bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand)]"
        />
        <input
          type="text"
          value={mistakeSummary}
          onChange={(e) => setMistakeSummary(e.target.value)}
          placeholder="What to remember or fix next time..."
          className="sm:col-span-6 bg-[var(--bg-app)] border border-[var(--border-hairline)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand)]"
        />
        <button
          type="submit"
          disabled={!topicTag.trim()}
          className="sm:col-span-2 py-2 px-4 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-40 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </form>

      {/* List */}
      {items.length === 0 ? (
        <div
          className="bg-[var(--bg-surface)] rounded-2xl p-10 text-center text-xs text-[var(--text-muted)]"
          style={{ boxShadow: 'var(--card-shadow)' }}
        >
          No revision items logged yet. Add one above or complete a Mentor
          Gate check.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.25,
                delay: Math.min(idx * 0.03, 0.24),
                ease: EXPO_OUT,
              }}
              className="bg-[var(--bg-surface)] rounded-2xl p-4 flex items-center justify-between gap-4"
              style={{ boxShadow: 'var(--card-shadow)' }}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`text-xs font-semibold ${
                      item.mastered
                        ? 'line-through text-[var(--text-muted)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {item.topicTag}
                  </span>
                  <span
                    className={`font-mono text-[10px] px-2 py-0.5 rounded-full font-medium ${
                      item.mastered
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-[var(--brand-soft)] text-[var(--brand)]'
                    }`}
                  >
                    {item.mastered ? 'Mastered' : 'Needs Review'}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {item.mistakeSummary}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleMastered(item.id)}
                  className="px-3 py-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[11px] font-medium inline-flex items-center gap-1 hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  {item.mastered ? (
                    <>
                      <RotateCcw className="w-3 h-3" />
                      Reopen
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      Mark Mastered
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                  title="Delete entry"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
