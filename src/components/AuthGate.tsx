'use client';

import { useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  Terminal,
  User,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { AuthUser } from '@/types/nexnode';
import {
  EXPO_OUT,
  MaskedReveal,
  ScrollProgressRule,
  SpotlightBentoCard,
} from './MotionPrimitives';
import { useTheme } from './ThemeProvider';

interface AuthGateProps {
  onAuthenticated: (user: AuthUser) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (cfg: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: () => void };
        };
      };
    };
  }
}

const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const { theme, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [oauthNotice, setOauthNotice] = useState<string | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [previewSlot, setPreviewSlot] = useState('19:00');

  // 3D interactive hero perspective springs
  const cardRef = useRef<HTMLDivElement>(null);
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 180, damping: 24 });
  const rotateY = useSpring(rawRotateY, { stiffness: 180, damping: 24 });

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rawRotateX.set(-py * 12);
    rawRotateY.set(px * 14);
  };

  const handleHeroMouseLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  // Scroll-driven 3D convergence & split stage
  const stageRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start end', 'end start'],
  });

  const leftChaosX = useTransform(scrollYProgress, [0.1, 0.45], [-56, 0]);
  const rightChaosX = useTransform(scrollYProgress, [0.1, 0.45], [56, 0]);
  const chaosOpacity = useTransform(
    scrollYProgress,
    [0.05, 0.35, 0.52, 0.65],
    [0.35, 1, 0.95, 0.25]
  );
  const leftChaosRotate = useTransform(scrollYProgress, [0.1, 0.45], [-5, 0]);
  const rightChaosRotate = useTransform(scrollYProgress, [0.1, 0.45], [5, 0]);
  const gateScale = useTransform(scrollYProgress, [0.22, 0.5, 0.72], [0.92, 1.03, 1]);
  const stagePillarsY = useTransform(scrollYProgress, [0.35, 0.68], [32, 0]);
  const stagePillarsOpacity = useTransform(scrollYProgress, [0.32, 0.6], [0.2, 1]);

  const handleGoogleLogin = async () => {
    setOauthNotice(null);

    if (isSupabaseConfigured && supabase) {
      setLoading(true);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (error) {
        setLoading(false);
        setOauthNotice(`Google sign-in error: ${error.message}`);
      }
      return;
    }

    if (googleClientId) {
      setLoading(true);
      try {
        await new Promise<void>((resolve, reject) => {
          if (window.google?.accounts?.oauth2) return resolve();
          const script = document.createElement('script');
          script.src = 'https://accounts.google.com/gsi/client';
          script.async = true;
          script.onload = () => resolve();
          script.onerror = () => reject(new Error('Failed to load Google GSI'));
          document.body.appendChild(script);
        });

        const client = window.google?.accounts?.oauth2?.initTokenClient({
          client_id: googleClientId,
          scope: 'openid email profile',
          callback: async (tokenResp) => {
            if (tokenResp.error || !tokenResp.access_token) {
              setLoading(false);
              setOauthNotice('Google sign-in was cancelled or failed.');
              return;
            }
            const res = await fetch(
              'https://www.googleapis.com/oauth2/v3/userinfo',
              {
                headers: { Authorization: `Bearer ${tokenResp.access_token}` },
              }
            );
            const profile = (await res.json()) as {
              sub: string;
              name?: string;
              email?: string;
              picture?: string;
            };
            onAuthenticated({
              id: profile.sub,
              name: profile.name || profile.email || 'Google User',
              email: profile.email || '',
              avatarUrl: profile.picture,
              provider: 'google',
            });
          },
        });
        client?.requestAccessToken();
      } catch {
        setLoading(false);
        setOauthNotice('Could not open Google OAuth popup.');
      }
      return;
    }

    setOauthNotice(
      'Google OAuth is not configured yet. Add Supabase keys or NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.local, or continue without signing in.'
    );
  };

  const handleGuestConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = guestName.trim();
    if (!cleanName) return;
    onAuthenticated({
      id: `guest-${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'user'}`,
      name: cleanName,
      email: 'Local Workspace',
      provider: 'guest',
    });
  };

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col bg-editorial-grid overflow-x-clip">
      <ScrollProgressRule />

      {/* Minimal Editorial Header — zero duplicate hero CTAs */}
      <header className="sticky top-0 z-40 h-16 px-6 md:px-12 border-b border-[var(--border-hairline)] bg-[var(--bg-app)]/85 backdrop-blur-md flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-[var(--text-primary)] text-[var(--bg-app)] flex items-center justify-center font-mono font-bold text-xs tracking-tighter">
            N/
          </div>
          <span className="font-bold text-sm tracking-tight">NexNode</span>
          <span className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)] border-l border-[var(--border-hairline)] pl-2.5 ml-1">
            v2.0
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-[var(--text-secondary)]">
          <a
            href="#convergence"
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            Workflow
          </a>
          <a
            href="#pillars"
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            System Architecture
          </a>
        </nav>

        <div className="flex items-center gap-2">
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
        </div>
      </header>

      {/* Split Editorial Hero */}
      <main className="max-w-6xl w-full mx-auto px-6 md:px-10 pt-14 pb-20 md:pt-20 md:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        {/* Left Kinetic Headline & Auth CTA Column */}
        <div className="lg:col-span-6 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EXPO_OUT }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[11px] font-mono text-[var(--text-secondary)]"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand)] animate-pulse" />
            COMPANY-TAILORED INTERVIEW ENGINE
          </motion.div>

          <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.03em] leading-[1.06]">
            <MaskedReveal>Lock in today.</MaskedReveal>
            <MaskedReveal delay={0.08}>
              <span>
                Unlock your{' '}
                <span className="font-serif-editorial font-normal text-[var(--brand)] tracking-normal">
                  next node.
                </span>
              </span>
            </MaskedReveal>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16, ease: EXPO_OUT }}
            className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-lg"
          >
            Turn your target company and interview date into a verified
            day-by-day engineering sprint. Master visual dry-runs, solve
            targeted drills, and clear the Mentor Gate before Day N+1 opens.
          </motion.p>

          {!guestMode ? (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24, ease: EXPO_OUT }}
              className="space-y-3 max-w-sm pt-2"
            >
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleLogin}
                className="w-full py-3 px-5 rounded-full bg-[var(--text-primary)] hover:opacity-90 text-[var(--bg-app)] font-semibold text-sm flex items-center justify-center gap-3 transition-opacity cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center shrink-0">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.91 6.72-4.91Z"
                    />
                  </svg>
                </span>
                {loading ? 'Connecting to Google...' : 'Sign in with Google'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setOauthNotice(null);
                  setGuestMode(true);
                }}
                className="w-full py-3 px-5 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                style={{ boxShadow: 'var(--card-shadow)' }}
              >
                <User className="w-4 h-4 text-[var(--text-secondary)]" />
                <span>Continue without signing in</span>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              </button>

              {oauthNotice && (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2 leading-relaxed">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p>{oauthNotice}</p>
                    <button
                      type="button"
                      onClick={() => setGuestMode(true)}
                      className="mt-1 font-semibold underline cursor-pointer"
                    >
                      Enter your name to continue →
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <form onSubmit={handleGuestConfirm} className="space-y-3 max-w-sm pt-2">
              <div
                className="p-4 rounded-2xl bg-[var(--bg-surface)] space-y-3"
                style={{ boxShadow: 'var(--card-shadow)' }}
              >
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Enter your name to open workspace
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Your name"
                  className="w-full bg-[var(--bg-app)] border border-[var(--border-strong)] rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand)]"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setGuestMode(false)}
                    className="px-4 py-2 rounded-full bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={!guestName.trim()}
                    className="flex-1 py-2 px-4 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] disabled:opacity-40 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Continue
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Right Interactive 3D Perspective Preview Card */}
        <div
          className="lg:col-span-6 flex justify-center"
          style={{ perspective: '1100px' }}
        >
          <motion.div
            ref={cardRef}
            onMouseMove={handleHeroMouseMove}
            onMouseLeave={handleHeroMouseLeave}
            style={{
              rotateX,
              rotateY,
              transformStyle: 'preserve-3d',
            }}
            className="w-full max-w-md cursor-default"
          >
            <div
              className="rounded-2xl bg-[var(--bg-surface)] p-6 space-y-5"
              style={{
                boxShadow: 'var(--card-shadow)',
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Header plane */}
              <div
                className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4"
                style={{ transform: 'translateZ(14px)' }}
              >
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                    LIVE SPRINT • 14 DAYS
                  </div>
                  <div className="text-sm font-bold mt-0.5">
                    Razorpay — Full-Stack Engineer
                  </div>
                </div>
                <span className="font-mono text-[10px] px-2.5 py-1 rounded-full bg-[var(--brand-soft)] text-[var(--brand)] font-semibold">
                  {previewSlot} IST
                </span>
              </div>

              {/* Layered Node Path Plane */}
              <div
                className="space-y-2.5"
                style={{ transform: 'translateZ(26px)' }}
              >
                <div className="p-3.5 rounded-xl bg-[var(--bg-app)] border border-[var(--border-hairline)] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <div>
                      <div className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                        DAY 01 • VERIFIED 92%
                      </div>
                      <div className="text-xs font-semibold">
                        Arrays, Prefix Sums &amp; Hashing
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    2/2
                  </span>
                </div>

                <div
                  className="p-3.5 rounded-xl bg-[var(--bg-surface)] flex items-center justify-between"
                  style={{ boxShadow: 'var(--card-shadow-active)' }}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-[var(--brand)] animate-pulse shrink-0" />
                    <div>
                      <div className="font-mono text-[10px] text-[var(--brand)] font-bold">
                        TODAY • DAY 02 • ACTIVE
                      </div>
                      <div className="text-xs font-bold">
                        Sliding Window &amp; Rate Limiter
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[var(--brand)] text-white font-mono text-[10px] font-semibold">
                    Gate Open
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--bg-card-locked)] border border-dashed border-[var(--border-strong)] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Lock className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                    <div>
                      <div className="font-mono text-[10px] text-[var(--text-muted)]">
                        DAY 03 • LOCKED
                      </div>
                      <div className="text-xs font-medium text-[var(--text-secondary)]">
                        System Design • Idempotent APIs
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    ≥70% req
                  </span>
                </div>
              </div>

              {/* Elevated Study Window Selector Plane */}
              <div
                className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2"
                style={{ transform: 'translateZ(34px)' }}
              >
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Study Window
                </span>
                <div className="flex items-center gap-1.5">
                  {['19:00', '20:30', '21:30'].map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setPreviewSlot(slot)}
                      className={`px-2.5 py-1 rounded-full font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
                        previewSlot === slot
                          ? 'bg-[var(--brand)] text-white'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      {/* Below-the-Fold Scroll-Driven 3D Convergence & Split Stage */}
      <section
        id="convergence"
        ref={stageRef}
        className="border-t border-[var(--border-hairline)] py-20 md:py-28 px-6 md:px-10 max-w-6xl w-full mx-auto space-y-16"
      >
        <div className="max-w-2xl space-y-3">
          <div className="font-mono text-[11px] uppercase tracking-widest text-[var(--brand)]">
            01 / THE PROBLEM WITH PASSIVE PREP
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Chaos converges into{' '}
            <span className="font-serif-editorial font-normal text-[var(--brand)]">
              verifiable discipline.
            </span>
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Most candidates drown in unranked YouTube playlists and ignore their
            own checklists. NexNode routes scattered prep into one enforced
            verification gate.
          </p>
        </div>

        {/* 3D Convergence Stage */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
          <motion.div
            style={{
              x: leftChaosX,
              rotateZ: leftChaosRotate,
              opacity: chaosOpacity,
            }}
            className="rounded-2xl bg-[var(--bg-surface)] p-5 space-y-2 border border-dashed border-[var(--border-strong)]"
          >
            <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              UNSTRUCTURED INPUT A
            </div>
            <div className="text-sm font-bold">Passive Tutorials</div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Watching hours of solutions without writing dry-runs or proving
              edge cases under interview conditions.
            </p>
          </motion.div>

          <motion.div
            style={{ scale: gateScale, boxShadow: 'var(--card-shadow-active)' }}
            className="rounded-2xl bg-[var(--bg-surface)] p-6 space-y-3 text-center relative z-10"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center mx-auto">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--brand)] font-bold">
              NEXNODE GATEKEEPER CORE
            </div>
            <div className="text-sm font-bold">
              Score ≥ 70% to Unlock Day N+1
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Plain-English concepts, pseudocode walkthroughs, and edge-case
              checks scored in real time.
            </p>
          </motion.div>

          <motion.div
            style={{
              x: rightChaosX,
              rotateZ: rightChaosRotate,
              opacity: chaosOpacity,
            }}
            className="rounded-2xl bg-[var(--bg-surface)] p-5 space-y-2 border border-dashed border-[var(--border-strong)]"
          >
            <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              UNSTRUCTURED INPUT B
            </div>
            <div className="text-sm font-bold">Static Checklists</div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Unchecked boxes with zero accountability, no weakness memory, and
              no deadline recovery loop.
            </p>
          </motion.div>
        </div>

        {/* 3 System Pillars Splitting Cleanly Below */}
        <motion.div
          id="pillars"
          style={{ y: stagePillarsY, opacity: stagePillarsOpacity }}
          className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4"
        >
          <SpotlightBentoCard className="p-6 space-y-3">
            <div className="font-mono text-[11px] text-[var(--brand)] font-bold">
              01 / ROADMAP
            </div>
            <h3 className="text-base font-bold">Company-Tailored Graph</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Generates day-by-day nodes aligned to your target company, role,
              and interview date with 7th-day mock checks.
            </p>
          </SpotlightBentoCard>

          <SpotlightBentoCard className="p-6 space-y-3">
            <div className="font-mono text-[11px] text-[var(--brand)] font-bold">
              02 / STUDY ROOM
            </div>
            <h3 className="text-base font-bold">
              Flowcharts, Dry-Runs &amp; Drills
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Step through interactive pointer traces, aptitude questions, Core
              CS checks, and the Code &amp; Logic Pad in one place.
            </p>
          </SpotlightBentoCard>

          <SpotlightBentoCard className="p-6 space-y-3">
            <div className="font-mono text-[11px] text-[var(--brand)] font-bold">
              03 / GATEKEEPER
            </div>
            <h3 className="text-base font-bold">Weakness Spaced Repetition</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Missed concepts are automatically logged into your Revision Log
              and re-tested in future daily gates until mastered.
            </p>
          </SpotlightBentoCard>
        </motion.div>
      </section>

      <footer className="border-t border-[var(--border-hairline)] py-6 px-6 md:px-12 text-xs text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-3 max-w-6xl w-full mx-auto">
        <span className="inline-flex items-center gap-2 font-mono text-[11px]">
          <Terminal className="w-3.5 h-3.5 text-[var(--brand)]" />
          NexNode • Structured Interview Engine
        </span>
        <span className="font-mono text-[11px]">
          Lock in today. Unlock your next node.
        </span>
      </footer>
    </div>
  );
}
