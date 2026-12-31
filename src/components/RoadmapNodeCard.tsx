'use client';

import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  Lock,
  Snowflake,
} from 'lucide-react';
import { RoadmapNodeData } from '@/types/nexnode';

export interface FlowNodePayload extends Record<string, unknown> {
  nodeData: RoadmapNodeData;
  isSelected: boolean;
  onSelect: (nodeId: string) => void;
}

const hiddenHandle =
  '!opacity-0 !w-1 !h-1 !min-w-0 !min-h-0 !border-0 !pointer-events-none';

export function RoadmapNodeCard({ data }: NodeProps) {
  const payload = data as unknown as FlowNodePayload;
  const { nodeData, isSelected, onSelect } = payload;
  const {
    status,
    isBossNode,
    isFinalNode,
    nodeNumber,
    title,
    subtitle,
    gateScore,
    scheduledDateLabel,
    problems,
    estimatedMins,
  } = nodeData;

  const isLocked = status === 'locked';
  const isCompleted = status === 'completed';
  const isActive = status === 'active';
  const isFrozen = status === 'frozen';

  const solvedCount = problems.filter((p) => p.completed).length;

  return (
    <div
      onClick={() => onSelect(nodeData.id)}
      className={`group relative w-[272px] rounded-2xl p-4 transition-all duration-150 cursor-pointer select-none ${
        isActive || isCompleted
          ? 'bg-[var(--bg-surface)]'
          : isFrozen
          ? 'bg-[var(--bg-surface)] ring-1 ring-sky-400/70'
          : 'bg-[var(--bg-card-locked)] hover:bg-[var(--bg-surface)]'
      } ${isSelected && !isActive ? 'ring-1 ring-[var(--brand)]' : ''}`}
      style={{
        boxShadow: isActive ? 'var(--card-shadow-active)' : 'var(--card-shadow)',
      }}
    >
      <Handle id="left-t" type="target" position={Position.Left} className={hiddenHandle} />
      <Handle id="right-t" type="target" position={Position.Right} className={hiddenHandle} />
      <Handle id="top-t" type="target" position={Position.Top} className={hiddenHandle} />
      <Handle id="left-s" type="source" position={Position.Left} className={hiddenHandle} />
      <Handle id="right-s" type="source" position={Position.Right} className={hiddenHandle} />
      <Handle id="bottom-s" type="source" position={Position.Bottom} className={hiddenHandle} />

      {/* Top row */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          <span
            className={`font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 ${
              isActive
                ? 'bg-[var(--brand)] text-white'
                : isCompleted
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : isFrozen
                ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            {isActive && (
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            )}
            {isActive
              ? `TODAY • ${String(nodeNumber).padStart(2, '0')}`
              : `DAY ${String(nodeNumber).padStart(2, '0')}`}
          </span>
          {isBossNode && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300">
              <Crown className="w-2.5 h-2.5" />
              {isFinalNode ? 'FINAL' : 'MOCK'}
            </span>
          )}
        </div>

        {isCompleted && (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {gateScore ?? 100}%
          </span>
        )}
        {isFrozen && (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-sky-500">
            <Snowflake className="w-3.5 h-3.5" />
            Frozen
          </span>
        )}
        {isLocked && (
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)]">
            {scheduledDateLabel}
            <Lock className="w-3 h-3" />
          </span>
        )}
      </div>

      {/* Title & Subtitle — crisp contrast even on locked nodes */}
      <h3
        className={`text-[13px] font-bold leading-snug line-clamp-1 ${
          isLocked ? 'text-[var(--text-primary)]/85' : 'text-[var(--text-primary)]'
        }`}
      >
        {title}
      </h3>
      <p
        className={`text-[11px] mt-0.5 line-clamp-1 ${
          isLocked ? 'text-[var(--text-secondary)]' : 'text-[var(--text-muted)]'
        }`}
      >
        {subtitle}
      </p>

      {/* Footer */}
      <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px]">
        <span className="font-mono text-[10px] text-[var(--text-muted)]">
          {isLocked
            ? `${estimatedMins}m planned`
            : isFrozen
            ? '20m Recovery'
            : `${solvedCount}/${problems.length} tasks • ${estimatedMins}m`}
        </span>
        {!isLocked ? (
          <span className="inline-flex items-center gap-1 font-semibold text-[var(--brand)] group-hover:translate-x-0.5 transition-transform">
            {isActive ? 'Open' : isFrozen ? 'Recover' : 'Review'}
            <ArrowRight className="w-3 h-3" />
          </span>
        ) : (
          <span className="font-mono text-[10px] font-medium text-[var(--text-muted)]">
            Locked
          </span>
        )}
      </div>
    </div>
  );
}
