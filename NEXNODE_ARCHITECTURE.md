# NexNode — Complete Application & System Architecture

> **Tagline:** Lock in today. Unlock your next node.  
> **Live Production App:** https://nexnode-two.vercel.app  
> **GitHub Repository:** https://github.com/Selvakumar1410/nexnode (`main` branch)

---

## 1. System Overview & Core Purpose

**NexNode** is an AI-enforced, visual technical interview preparation platform built for final-year engineering students and software engineers preparing for company-specific or general placement interviews.

Unlike passive to-do checklists or open-ended chatbots where learners jump ahead without retention, NexNode enforces **structured daily progression**:
- Each day of the sprint (`7–45` days) is a visual node on a React Flow roadmap graph.
- Future days stay **locked** until the user completes the active day's **Visual Lesson** (flowchart + interactive dry-run trace), **Practice & Aptitude** (coding tasks, aptitude MCQs, Core CS, Code & Logic Pad), and passes the **Mentor Gatekeeper** (`score >= 70%`).
- Missed concepts are recorded in **Weakness Memory / Revision Log** and re-injected into future Gatekeeper checks via spaced repetition.
- Missing a day or triggering a freeze turns the node **Frozen** and unlocks a 20-minute recovery flow.

---

## 2. Technology Stack Breakdown (Frontend / Backend / Database)

### A. Frontend Stack
| Layer | Technology / Library | Purpose in NexNode |
|---|---|---|
| **Framework** | **Next.js `15.5.31`** (App Router + Turbopack) | Renders the React client workspace, static `/` shell, and hosts `/api/*` route handlers. |
| **UI Runtime & Language** | **React `19.1.0`** + **TypeScript `5`** | Component architecture and end-to-end strict type safety (`src/types/nexnode.ts`). |
| **Styling & Design System** | **Tailwind CSS `4`** + CSS Custom Properties (`src/app/globals.css`) | **Obsidian Carbon** (`#09090b` / `#111114`) dark mode and **Warm Paper** (`#faf9f6` / `#ffffff`) light mode with `1px` hairlines, `64px` background grid, and `#e8714a` vermilion accent. |
| **Typography** | `next/font/google`: `Plus Jakarta Sans`, `Instrument Serif` (italic), `JetBrains Mono` | Clean UI sans-serif, editorial italic display accents, and monospace day/timer/trace badges (`src/app/layout.tsx`). |
| **Interactive Node Map** | **`@xyflow/react` `13.1.0`** (React Flow) | Zoom/pan 2D roadmap canvas (`NodeMapCanvas.tsx`), custom node cards (`RoadmapNodeCard.tsx`), 4-column snake layout, and animated step edges. |
| **Motion & Micro-Interactions** | **`framer-motion` `15.0.3`** | `ScrollProgressRule`, `MaskedReveal`, mouse-tilted 3D hero card, scroll-linked convergence/split stage, `SpotlightBentoCard`, `AnimatedNumber`, `layoutId` spring tabs, and `AnimatePresence` step transitions (`MotionPrimitives.tsx`). |
| **Icons** | **`lucide-react` `1.96.0`** | Minimal monochrome UI iconography across workspace, planner, and study tools. |
| **Client State & Offline Sync** | React hooks + Browser `localStorage` / `sessionStorage` | Immediate offline persistence for Guest mode (`nexnode_auth_user_v1`, `nexnode_mvp_state_v1_<id>`, `nexnode_visitor_id_v1`) and instant state hydration for Google users. |

---

### B. Backend Stack (Next.js Route Handlers + Server Services)
All backend logic lives as serverless/Fluid Compute Next.js App Router API routes deployed on Vercel (`iad1`, Node.js `26.x`):

| Endpoint / Module | File Path | Responsibility |
|---|---|---|
| **AI Study Plan Generator** | `src/app/api/recommend-plan/route.ts` | `POST /api/recommend-plan` — Generates a personalized `7–45` day curriculum (`headline`, `strategySummary`, `dailyRoutine`, `phases`, `dailyPlan`) tailored to company, role, tech stack, and level. Pads/deduplicates any missing days cleanly. |
| **Visual Lesson & Mentor Tutor** | `src/app/api/tutor/route.ts` | `POST /api/tutor` — Dual mode: `deep_guide` generates topic-specific `flowSteps`, `dryRunSteps`, `codeSnippet`, `aptitude`, and `coreCs`; `chat` powers the slide-over **Ask NexNode Mentor** Q&A scoped to the active day. |
| **Verification Gate Grader** | `src/app/api/gatekeeper/route.ts` | `POST /api/gatekeeper` — Grades candidate explanations and pseudocode (`0–100` score, `passed: score >= 70`, `weak_concepts`, `mentor_message`, `micro_revision_note`). |
| **User Tracking & Alert Dispatcher** | `src/app/api/track/route.ts` | `POST /api/track` — Logs both **Google Sign-In** and **Guest (No Sign-In)** sessions (`session_start`, `roadmap_created`, `gate_evaluated`) into Supabase `activity_events` and optionally dispatches instant Discord/Slack, Telegram, or Resend Email alerts. |
| **Provider Status Endpoint** | `src/app/api/providers/route.ts` | `GET /api/providers` — Server-side environment readiness check (booleans only, never exposes secrets). |
| **Multi-Provider LLM Failover Router** | `src/lib/llmRouter.ts` | Server-only `callFreeLlmJson()` routing requests across OpenAI-compatible free/developer LLM endpoints with `18s` timeouts and JSON extraction: **Groq** (primary via `GROQ_API_KEY`: `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, `openai/gpt-oss-20b`), with optional automatic failover to **Cerebras**, **SambaNova**, **OpenRouter**, **NVIDIA NIM**, **Mistral AI**, **GitHub Models**, and **Google Gemini**, plus deterministic local curriculum/rubric fallbacks (`src/lib/curriculum.ts`). |
| **Supabase Client & Data Sync** | `src/lib/supabase.ts`, `src/lib/supabaseStore.ts` | Authenticated CRUD persistence for user profiles, roadmaps, nodes, metrics, and weakness memory using `@supabase/supabase-js` `2.121.0`. |

---

### C. Database Stack & Complete Table Reference (Supabase)

- **Database Engine:** **Supabase PostgreSQL `17`** (`ACTIVE_HEALTHY`, project `nexnode`, ref `kclikgcdfrzlclpvuwad`, region **`ap-south-1`**).
- **Vector Extension:** `extensions.vector` (`pgvector`) enabled for `1536`-dimension concept embeddings.
- **Authentication:** Supabase Auth (Google OAuth) + anonymous/guest browser tracking via `activity_events`.
- **Security:** Row Level Security (**RLS**) enabled on **every `public.*` table**. Triggers that update aggregate rollups live in a non-exposed **`private`** schema (`private.sync_usage_session()`).

#### Database Tables, Keys & Columns (`supabase/schema.sql`)

##### 1. `public.users` — Authenticated User Profiles & Streak State
- **Primary Key:** `id` (`uuid`, references `auth.users(id) on delete cascade`)
- **Columns:** `name` (`text`), `email` (`text`), `whatsapp_number` (`text`), `whatsapp_opt_in` (`boolean`), `timezone` (`text`, default `'Asia/Kolkata'`), `strictness_mode` (`'balanced' | 'hardcore'`), `current_streak` (`integer`), `skips_used_this_week` (`integer`), `created_at` (`timestamptz`)
- **RLS:** `authenticated` users can `SELECT`, `INSERT`, and `UPDATE` only where `(select auth.uid()) = id`.

##### 2. `public.roadmaps` — Interview Sprint Configurations & AI Blueprints
- **Primary Key:** `id` (`uuid`, `default gen_random_uuid()`)
- **Foreign Keys:** `user_id` -> `public.users(id) on delete cascade`
- **Columns:** `prep_mode` (`text`, default `'company'`), `target_company` (`text`), `target_role` (`text`), `total_days` (`integer`), `interview_date` (`date`), `daily_start_time` (`time`), `daily_duration_mins` (`integer`), `experience_level` (`text`), `focus_notes` (`text`), `ai_plan_json` (`jsonb`), `status` (`'active' | 'completed' | 'paused'`), `created_at` (`timestamptz`)
- **Index:** `idx_roadmaps_user (user_id)`
- **RLS:** `ALL` for `authenticated` where `(select auth.uid()) = user_id`.

##### 3. `public.roadmap_nodes` — Day-by-Day Study Nodes
- **Primary Key:** `id` (`uuid`, `default gen_random_uuid()`)
- **Foreign Keys:**
  - `roadmap_id` -> `public.roadmaps(id) on delete cascade`
  - `user_id` -> `public.users(id) on delete cascade`
- **Unique Constraint:** `(roadmap_id, node_number)`
- **Columns:** `node_number` (`integer`), `title` (`text`), `subtitle` (`text`), `concepts_json` (`jsonb`), `problems_json` (`jsonb`), `is_boss_node` (`boolean`), `is_final_node` (`boolean`), `estimated_mins` (`integer`), `scheduled_date_label` (`text`), `recovery_challenge_json` (`jsonb`), `status` (`'locked' | 'active' | 'completed' | 'frozen'`), `scheduled_start` (`timestamptz`), `scheduled_end` (`timestamptz`), `gate_score` (`integer`), `unlocked_at` (`timestamptz`)
- **Indexes:** `idx_roadmap_nodes_roadmap (roadmap_id, node_number)`, `idx_roadmap_nodes_user (user_id)`
- **RLS:** `ALL` for `authenticated` where `(select auth.uid()) = user_id`.

##### 4. `public.gate_evaluations` — Gatekeeper Submission & Grading History
- **Primary Key:** `id` (`uuid`, `default gen_random_uuid()`)
- **Foreign Keys:**
  - `node_id` -> `public.roadmap_nodes(id) on delete cascade`
  - `user_id` -> `public.users(id) on delete cascade`
- **Columns:** `questions_json` (`jsonb`), `user_answers_json` (`jsonb`), `ai_feedback` (`jsonb`), `passed` (`boolean`), `score` (`integer`), `attempt_number` (`integer`), `created_at` (`timestamptz`)
- **Indexes:** `idx_gate_evaluations_node (node_id)`, `idx_gate_evaluations_user (user_id)`
- **RLS:** `ALL` for `authenticated` where `(select auth.uid()) = user_id`.

##### 5. `public.weakness_memory` — Revision Log & Spaced Repetition Memory
- **Primary Key:** `id` (`uuid`, `default gen_random_uuid()`)
- **Foreign Keys:** `user_id` -> `public.users(id) on delete cascade`
- **Columns:** `topic_tag` (`text`), `mistake_summary` (`text`), `embedding` (`extensions.vector(1536)`), `mastered` (`boolean`), `created_at` (`timestamptz`)
- **Index:** `idx_weakness_memory_user (user_id, mastered)`
- **RLS:** `ALL` for `authenticated` where `(select auth.uid()) = user_id`.

##### 6. `public.activity_events` — Unified Google & Guest Activity Stream
- **Primary Key:** `id` (`uuid`, `default gen_random_uuid()`)
- **Foreign Keys:** `auth_user_id` -> `auth.users(id) on delete set null` (nullable for Guest mode)
- **Columns:** `visitor_id` (`text` — `'google:<uid>'` or `'guest:<browser-uuid>'`), `auth_mode` (`'google' | 'guest'`), `event_type` (`'session_start' | 'roadmap_created' | 'gate_evaluated'`), `display_name` (`text`), `email` (`text`), `metadata_json` (`jsonb`), `created_at` (`timestamptz`)
- **Indexes:** `idx_activity_events_created (created_at desc)`, `idx_activity_events_visitor (visitor_id, created_at desc)`
- **RLS:** `INSERT` allowed for `anon, authenticated` with bounded string checks; **`SELECT` blocked for `anon`** so visitors cannot read other users' activity.
- **Trigger:** `trg_sync_usage_session` -> calls `private.sync_usage_session()` after each insert to update `public.usage_sessions`.

##### 7. `public.usage_sessions` — Unique Member Roll-Up (Google + Guest Counts)
- **Primary Key:** `id` (`uuid`, `default gen_random_uuid()`)
- **Unique Key:** `visitor_id` (`text not null unique`)
- **Foreign Keys:** `auth_user_id` -> `auth.users(id) on delete set null`
- **Columns:** `auth_mode` (`'google' | 'guest'`), `display_name` (`text`), `email` (`text`), `target_company` (`text`), `target_role` (`text`), `total_days` (`integer`), `roadmaps_created` (`integer`), `gates_passed` (`integer`), `first_seen_at` (`timestamptz`), `last_seen_at` (`timestamptz`)
- **Index:** `idx_usage_sessions_mode (auth_mode, last_seen_at desc)`
- **RLS:** `authenticated` can `SELECT` only their own row (`(select auth.uid()) = auth_user_id`); `anon` cannot read rows. Full table visible to project owner in **Supabase Dashboard -> Table Editor**.

---

## 3. Data & Request Flow Diagram

```text
+------------------------------------------------------------------------+
|                         Browser (Next.js App)                          |
|  AuthGate (Google OAuth / Guest)                                       |
|    -> OnboardingFlow (Planner)                                         |
|    -> NexNodeWorkspace (NodeMapCanvas / Schedule / Revision / Room)    |
+-------+-------------------------+-------------------------+------------+
        |                         |                         |
        | /api/recommend-plan     | /api/track              | Supabase JS
        | /api/tutor              | (Google + Guest logs)   | (Google OAuth
        | /api/gatekeeper         |                         |  & RLS sync)
        v                         v                         v
+-------------------------+  +----------------------+  +-----------------+
| Next.js API Routes      |  | POST /api/track      |  | Supabase (AWS   |
| (Vercel iad1, Node 26)  |  |  1. Insert into      |  | ap-south-1)     |
| -> llmRouter.ts         |  |     activity_events  |  | - Auth (Google) |
|    Groq (primary)       |  |  2. Trigger updates  |  | - PostgreSQL 17 |
|    + Cerebras/Gemini/.. |  |     usage_sessions   |  |   (7 tables)    |
|    + Local fallbacks    |  |  3. Optional Alerts  |  | - pgvector      |
+-------------------------+  |     (Discord/TG/Mail)|  | - RLS Policies  |
                             +----------------------+  +-----------------+
```

---

## 4. How to View Member Counts & Enable Instant Notifications

### Checking Total Users (Google vs. Guest) in Supabase
Open **Supabase Dashboard -> SQL Editor** (`nexnode` / `kclikgcdfrzlclpvuwad`) and run:
```sql
-- Total unique members split by Google vs Guest
select auth_mode, count(*) as unique_members, sum(roadmaps_created) as total_roadmaps
from public.usage_sessions
group by auth_mode;

-- Latest members (name, mode, target company, role, activity)
select auth_mode, display_name, email, target_company, target_role, total_days, roadmaps_created, gates_passed, last_seen_at
from public.usage_sessions
order by last_seen_at desc
limit 50;
```

### Enabling Instant Alerts (Zero Code Changes Needed)
Add any of the following optional environment variables in **Vercel Project Settings -> Environment Variables** (and `.env.local` locally), then redeploy:
- **Discord or Slack Webhook:** `NOTIFY_WEBHOOK_URL`
- **Telegram Bot:** `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`
- **Email (Resend):** `RESEND_API_KEY` + `NOTIFY_TO_EMAIL` (optional `NOTIFY_FROM_EMAIL`)

---

## 5. Deployment & Hosting Infrastructure

- **Source Control:** GitHub `https://github.com/Selvakumar1410/nexnode` (`main` branch; `.env*` and `oauth.json` excluded via `.gitignore`).
- **Frontend & Serverless Hosting:** **Vercel**
  - Project Name / ID: `nexnode` / `prj_L0KopZ2FvaaCvUU6G1VvjIiR2PZ7`
  - Team: `selvakumar1410` (`team_PZngS8r9ZgHmvKkjxRt6wIF3`)
  - Runtime: Next.js, Node.js `26.x`, Fluid Compute, Region `iad1`, GitHub `main` auto-deploy enabled, **Vercel Web Analytics enabled**
  - Live URLs:
    - https://nexnode-two.vercel.app
    - https://nexnode-selvakumar1410s-projects.vercel.app
- **Database & Auth:** **Supabase** (`nexnode`, ref `kclikgcdfrzlclpvuwad`, region `ap-south-1`, PostgreSQL `17`, 7 tables with RLS).
- **Configured Vercel Env Vars (Names Only):**
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `GROQ_API_KEY` *(encrypted)*

---

## 6. Repository File Inventory

```text
nexnode/
├── NEXNODE_ARCHITECTURE.md             # System architecture, stack & table docs
├── next.config.ts                      # Next.js configuration
├── package.json                        # Dependencies & scripts
├── supabase/
│   └── schema.sql                      # Complete PostgreSQL + pgvector + RLS schema
└── src/
    ├── types/nexnode.ts                # Shared TypeScript domain interfaces
    ├── lib/
    │   ├── curriculum.ts               # Company presets, track ordering & local fallbacks
    │   ├── groq.ts                     # Groq helper wrapper
    │   ├── llmRouter.ts                # Multi-provider server LLM router & JSON parser
    │   ├── supabase.ts                 # Supabase client initialization
    │   ├── supabaseStore.ts            # Authenticated roadmap/node/weakness sync
    │   └── trackActivity.ts            # Browser visitor ID & telemetry helper
    ├── app/
    │   ├── layout.tsx                  # Google Fonts & ThemeProvider root
    │   ├── globals.css                 # Obsidian Carbon / Warm Paper theme tokens & grid
    │   ├── page.tsx                    # Workspace entry
    │   └── api/
    │       ├── recommend-plan/route.ts # AI study plan API
    │       ├── tutor/route.ts          # Visual lesson & Mentor Q&A API
    │       ├── gatekeeper/route.ts     # Rubric verification grader API
    │       ├── track/route.ts          # Google/Guest usage tracking & webhook alerts
    │       └── providers/route.ts      # Server provider env check
    └── components/
        ├── MotionPrimitives.tsx        # ScrollProgressRule, MaskedReveal, SpotlightBentoCard, AnimatedNumber
        ├── AuthGate.tsx                # Landing page, 3D hero card, scroll stage & auth entry
        ├── OnboardingFlow.tsx          # Study planner config & live editable syllabus
        ├── NexNodeWorkspace.tsx        # Main workspace shell, sidebar, tabs & tracking hooks
        ├── NodeMapCanvas.tsx           # React Flow node canvas
        ├── RoadmapNodeCard.tsx         # Visual roadmap node cards
        ├── FocusStudyRoom.tsx          # 3-step Focus Study Room & Ask Mentor drawer
        ├── InteractiveVisuals.tsx      # Flowchart, Dry-Run Visualizer & Aptitude drills
        ├── GatekeeperPanel.tsx         # Gatekeeper assessment & scoring UI
        ├── ScheduleListView.tsx        # Tabular daily schedule
        ├── RevisionLogView.tsx         # Revision & weakness log tracker
        ├── FocusDrawer.tsx             # Drawer primitive
        ├── AICoreAvatar.tsx            # AI state indicator
        └── ThemeProvider.tsx           # Light/Dark theme context
```
