'use client';

import { motion } from 'framer-motion';
import { AICoreState } from '@/types/nexnode';

interface AICoreAvatarProps {
  state: AICoreState;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

const STATE_CONFIG: Record<
  AICoreState,
  {
    ringColor: string;
    dotColor: string;
    coreBg: string;
    badge: string;
    duration: number;
  }
> = {
  idle: {
    ringColor: 'border-indigo-400/40',
    dotColor: 'bg-emerald-500',
    coreBg: 'bg-[var(--bg-elevated)] border-[var(--border-strong)]',
    badge: 'Mentor Ready',
    duration: 4,
  },
  listening: {
    ringColor: 'border-indigo-500/60',
    dotColor: 'bg-indigo-500',
    coreBg: 'bg-indigo-500/10 border-indigo-500/40',
    badge: 'Listening',
    duration: 1.8,
  },
  analyzing: {
    ringColor: 'border-violet-500/80',
    dotColor: 'bg-violet-500',
    coreBg: 'bg-violet-500/10 border-violet-500/50',
    badge: 'Personalizing...',
    duration: 1,
  },
  strict_warning: {
    ringColor: 'border-amber-500/70',
    dotColor: 'bg-amber-500',
    coreBg: 'bg-amber-500/10 border-amber-500/40',
    badge: 'Action Required',
    duration: 1.4,
  },
  celebrating: {
    ringColor: 'border-emerald-500/80',
    dotColor: 'bg-emerald-500',
    coreBg: 'bg-emerald-500/10 border-emerald-500/50',
    badge: 'Unlocked',
    duration: 1,
  },
};

export function AICoreAvatar({ state, size = 'md', label }: AICoreAvatarProps) {
  const cfg = STATE_CONFIG[state];
  const dims =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-14 h-14' : 'w-10 h-10';
  const dotDims =
    size === 'sm' ? 'w-2 h-2' : size === 'lg' ? 'w-3 h-3' : 'w-2.5 h-2.5';

  return (
    <div className="flex items-center gap-2.5">
      <div className={`relative flex items-center justify-center ${dims}`}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{
            repeat: Infinity,
            ease: 'linear',
            duration: state === 'analyzing' ? 2.4 : 14,
          }}
          className={`absolute inset-0 rounded-full border border-dashed ${cfg.ringColor}`}
        />
        <div
          className={`w-[78%] h-[78%] rounded-full border flex items-center justify-center ${cfg.coreBg}`}
        >
          <motion.div
            animate={{ scale: [1, 1.25, 1], opacity: [0.85, 1, 0.85] }}
            transition={{
              repeat: Infinity,
              ease: 'easeInOut',
              duration: cfg.duration,
            }}
            className={`${dotDims} rounded-full ${cfg.dotColor}`}
          />
        </div>
      </div>
      {label !== undefined && (
        <div className="leading-tight">
          <div className="text-xs font-semibold text-[var(--text-primary)]">
            {label}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {cfg.badge}
          </div>
        </div>
      )}
    </div>
  );
}
