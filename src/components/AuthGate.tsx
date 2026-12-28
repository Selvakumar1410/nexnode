'use client';

import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lock,
  Mail,
  Moon,
  Sun,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { AuthUser } from '@/types/nexnode';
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
  const [previewSlot, setPreviewSlot] = useState('7:30 PM');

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
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col">
      {/* Clean Cal-style Header */}
      <header className="h-16 px-6 md:px-12 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[var(--brand)] text-white flex items-center justify-center font-extrabold text-sm">
            N
          </div>
          <span className="font-extrabold text-base tracking-tight">
            NexNode
          </span>
        </div>

        <div className="hidden md:flex items-center gap-7 text-xs font-medium text-[var(--text-secondary)]">
          <span>Visual Roadmap</span>
          <span>Daily Schedule</span>
          <span>Practice Tracker</span>
          <span>Revision Log</span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setGuestMode(true)}
            className="hidden sm:inline-flex px-4 py-2 rounded-full text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Guest Access
          </button>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="px-4 py-2 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            Get Started
          </button>
        </div>
      </header>

      {/* Split Hero */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 md:px-10 py-12 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left CTA Column */}
        <div className="lg:col-span-6 space-y-6">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
            Structured prep,{' '}
            <span className="text-[var(--brand)]">
              built for focused candidates.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-lg">
            Turn your target company and interview date into a clear day-by-day
            roadmap. Lock in daily study windows, track solved problems, and
            verify concepts before moving forward.
          </p>

          {!guestMode ? (
            <div className="space-y-3 max-w-sm pt-1">
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleLogin}
                className="w-full py-3 px-5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white font-semibold text-sm flex items-center justify-center gap-3 shadow-md transition-colors cursor-pointer"
              >
                <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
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
                <Mail className="w-4 h-4 text-[var(--text-secondary)]" />
                Continue without signing in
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
            </div>
          ) : (
            <form onSubmit={handleGuestConfirm} className="space-y-3 max-w-sm pt-1">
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

        {/* Right Interactive Floating Widget Preview (Cal ID aesthetic) */}
        <div className="lg:col-span-6 relative flex justify-center">
          <div className="relative w-full max-w-md flex flex-col">
            {/* Main Floating Roadmap Card */}
            <div
              className="rounded-2xl bg-[var(--bg-surface)] p-6 pb-8 space-y-4"
              style={{ boxShadow: 'var(--card-shadow)' }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    21-Day Sprint • Sample Plan
                  </div>
                  <div className="text-base font-bold mt-0.5">
                    Daily Milestone Path
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[var(--brand-soft)] text-[var(--brand)] text-[11px] font-semibold">
                  On Track
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="p-3.5 rounded-xl bg-[var(--bg-app)] border border-[var(--border-hairline)] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold">
                        Day 01 • Arrays &amp; Hashing
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        2/2 problems solved • Verified 92%
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    Done
                  </span>
                </div>

                <div
                  className="p-3.5 rounded-xl bg-[var(--bg-surface)] flex items-center justify-between"
                  style={{ boxShadow: 'var(--card-shadow-active)' }}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--brand)] shrink-0" />
                    <div>
                      <div className="text-xs font-bold">
                        Day 02 • Sliding Window
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        Active today • 90 min focus
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[var(--brand)] text-white text-[10px] font-semibold">
                    Today
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--bg-app)] border border-dashed border-[var(--border-strong)] flex items-center justify-between opacity-75">
                  <div className="flex items-center gap-3">
                    <Lock className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                    <div className="text-xs font-medium text-[var(--text-secondary)]">
                      Day 03 • Trees &amp; BFS/DFS
                    </div>
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)]">
                    Locked
                  </span>
                </div>
              </div>
            </div>

            {/* Floating Study Slot Card (offset cleanly below without covering badges) */}
            <div
              className="-mt-4 ml-auto mr-2 w-60 rounded-2xl bg-[var(--bg-surface)] p-4 space-y-2 relative z-10"
              style={{ boxShadow: 'var(--card-shadow)' }}
            >
              <div className="text-xs font-bold">Daily Study Window</div>
              {['7:00 PM', '7:30 PM', '9:00 PM'].map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setPreviewSlot(slot)}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    previewSlot === slot
                      ? 'bg-[var(--brand)] text-white'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {slot} IST
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
