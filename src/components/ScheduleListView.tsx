'use client';

import { useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Crown,
  Edit3,
  Lock,
  Snowflake,
} from 'lucide-react';
import { RoadmapNodeData } from '@/types/nexnode';

interface ScheduleListViewProps {
  nodes: RoadmapNodeData[];
  onSelectNode: (nodeId: string) => void;
  onUpdateNodeTitle: (nodeId: string, title: string) => void;
}

export function ScheduleListView({
  nodes,
  onSelectNode,
  onUpdateNodeTitle,
}: ScheduleListViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'locked'>('all');

  const filtered = nodes.filter((n) => {
    if (filter === 'all') return true;
    if (filter === 'active') return n.status === 'active' || n.status === 'frozen';
    return n.status === filter;
  });

  const startEdit = (n: RoadmapNodeData) => {
    setEditingId(n.id);
    setDraftTitle(n.title);
  };

  const commitEdit = (nodeId: string) => {
    if (draftTitle.trim()) {
      onUpdateNodeTitle(nodeId, draftTitle.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="h-full overflow-y-auto p-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-bold tracking-tight">Study Schedule</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Click any topic title to rename it, or enter today’s active session.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-xs">
          {(['all', 'active', 'completed', 'locked'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1 rounded-full capitalize transition-colors cursor-pointer ${
                filter === tab
                  ? 'bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div
        className="bg-[var(--bg-surface)] rounded-2xl overflow-x-auto"
        style={{ boxShadow: 'var(--card-shadow)' }}
      >
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-app)] font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              <th className="py-3 px-4 w-24 whitespace-nowrap">Day</th>
              <th className="py-3 px-4 w-24 whitespace-nowrap">Date</th>
              <th className="py-3 px-4">Topic</th>
              <th className="py-3 px-4 w-28 whitespace-nowrap">Tasks</th>
              <th className="py-3 px-4 w-36 whitespace-nowrap">Status</th>
              <th className="py-3 px-4 w-44 text-right whitespace-nowrap">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {filtered.map((n) => {
              const solved = n.problems.filter((p) => p.completed).length;
              const isEditing = editingId === n.id;
              return (
                <tr
                  key={n.id}
                  className="hover:bg-[var(--bg-app)]/70 transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-[11px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      Day {String(n.nodeNumber).padStart(2, '0')}
                      {n.isBossNode && (
                        <Crown className="w-3 h-3 text-amber-500 shrink-0" />
                      )}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                    {n.scheduledDateLabel}
                  </td>
                  <td className="py-3 px-4">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          autoFocus
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit(n.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          className="flex-1 bg-[var(--bg-app)] border border-[var(--brand)] rounded-lg px-2 py-1 text-xs focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitEdit(n.id)}
                          className="p-1 rounded-lg bg-[var(--brand)] text-white cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 group">
                        <button
                          type="button"
                          onClick={() => onSelectNode(n.id)}
                          className="font-medium text-left hover:underline cursor-pointer"
                        >
                          {n.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(n)}
                          className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          title="Rename topic"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                    {solved}/{n.problems.length} done
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {n.status === 'completed' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono text-[11px] font-medium whitespace-nowrap">
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        Done {n.gateScore ? `(${n.gateScore}%)` : ''}
                      </span>
                    ) : n.status === 'active' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand)] font-mono text-[11px] font-semibold whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand)] animate-pulse shrink-0" />
                        Active
                      </span>
                    ) : n.status === 'frozen' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400 font-mono text-[11px] font-medium whitespace-nowrap">
                        <Snowflake className="w-3 h-3 shrink-0" />
                        Frozen
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)] font-mono text-[11px] whitespace-nowrap">
                        <Lock className="w-3 h-3 shrink-0" />
                        Locked
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {n.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => onSelectNode(n.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        Enter Study Room
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    ) : n.status === 'completed' ? (
                      <button
                        type="button"
                        onClick={() => onSelectNode(n.id)}
                        className="px-3 py-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-app)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] text-[11px] font-semibold cursor-pointer"
                      >
                        Review
                      </button>
                    ) : n.status === 'frozen' ? (
                      <button
                        type="button"
                        onClick={() => onSelectNode(n.id)}
                        className="px-3 py-1 rounded-full border border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-300 text-[11px] font-semibold cursor-pointer"
                      >
                        Recover
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectNode(n.id)}
                        className="px-2.5 py-1 rounded-full text-[var(--text-muted)] hover:text-[var(--text-secondary)] font-mono text-[11px] cursor-pointer"
                      >
                        Locked
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
