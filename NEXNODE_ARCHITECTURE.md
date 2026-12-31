# NexNode — Complete Application & Architecture Documentation

> **Tagline:** Lock in today. Unlock your next node.  
> **Live Production URL:** https://nexnode-two.vercel.app  
> **GitHub Repository:** https://github.com/Selvakumar1410/nexnode (`main` branch)

---

## 1. What NexNode Is About

**NexNode** is a structured, AI-gated technical interview preparation web application designed for final-year engineering students and early-career developers preparing for campus placements and product-company interviews (such as Zoho, Amazon, Flipkart, Razorpay, TCS, Infosys, and startups).

### The Problem It Solves
- Generic AI chatbots give detailed study material, but they act **passively**: nothing enforces daily discipline or stops a learner from skipping Day 1 straight to Day 5 without mastering fundamentals.
- Static to-do checklists cause procrastination and overwhelm.

### How NexNode Solves It
NexNode combines **personalized AI curriculum planning**, **interactive visual learning**, and **enforced verification gates**:
1. **Visual Node Roadmap:** Every study day is a node on an interactive zoom/pan graph (`active`, `locked`, `completed`, `frozen`). Future days stay locked until today's node is verified.
2. **Interactive Concept & Dry-Run Lessons:** Instead of plain text walls, each active day teaches through a step-by-step execution flowchart, an animated dry-run state/array visualizer, code examples, and common interview traps.
3. **Strict Mentor Gatekeeper:** To unlock Day `N + 1`, the candidate must explain concepts, walk through pseudocode/logic, and handle edge cases. The AI Mentor grades the responses (`>= 70%` required to unlock).
4. **Spaced Repetition Weakness Memory:** Missed concepts from failed Gatekeeper attempts (and user-added weak areas) are recorded in the Revision Log and re-injected into future Gatekeeper checks.
5. **Freeze & Recovery Protocol:** Missing a deadline or triggering a freeze locks the current node (`frozen`) and generates a recovery challenge while keeping the interview timeline intact.

---

## 2. Core User Flows & Features

| Stage | Component / Route | Behavior |
|---|---|---|
| **1. Authentication** | `AuthGate.tsx` | Supports **Continue with Google** (Supabase Auth OAuth or Google Identity Services) for cloud persistence across sessions, or **Continue without signing in** (local browser workspace keyed by user name). |
| **2. Study Planner & AI Tailoring** | `OnboardingFlow.tsx` + `POST /api/recommend-plan` | User chooses **Company-Specific Interview** or **General Prep**, enters target company/role, optional stack focus (`DSA, React, System Design`, etc.), duration (`7–45` days) or target interview date, daily start time & session minutes, experience level, and strictness (`Balanced` vs `Hardcore`). Clicking **Auto-Tailor with AI** builds a unique day-by-day plan with Milestone Mock Reviews every 7th day and an Interview Day simulation on the final day. Every day title can also be customized inline before launching. |
| **3. Spatial Node Roadmap** | `NodeMapCanvas.tsx`, `RoadmapNodeCard.tsx` | Renders all days on a React Flow (`@xyflow/react`) 4-column snake layout with smooth step edges, zoom/pan controls, and Light/Dark mode support. |
| **4. Focus Study Room** | `FocusStudyRoom.tsx` + `POST /api/tutor` | Clicking an active day opens a 3-step workspace with a live countdown timer and a slide-over **Ask NexNode Mentor** Q&A chat:<br>**Step 1 — Visual Lesson:** Execution flowchart (`VisualFlowchart`), interactive `DryRunVisualizer`, detailed breakdown, annotated code, and common mistakes.<br>**Step 2 — Practice & Aptitude:** Targeted coding problems, interactive placement Aptitude MCQs with explanations, Core CS refresher, auto-saved **Code & Logic Pad**, and **Personal Revision Notes**.<br>**Step 3 — Mentor Gate:** 3-question verification assessment (`conceptual`, `code_logic`, `edge_cases` / weakness repetition). |
| **5. Gatekeeper Evaluation** | `GatekeeperPanel.tsx` + `POST /api/gatekeeper` | Grades plain-English explanations and pseudocode on conceptual clarity, complexity, and edge cases. Score `>= 70` unlocks the next day (`completed` + `gateScore` recorded); `< 70` outputs specific weak concepts, a micro-revision note, and adds missed concepts to the Revision Log. |
| **6. Schedule & Revision Log** | `ScheduleListView.tsx`, `RevisionLogView.tsx` | **Schedule tab** displays all planned days, filters (`All`, `Active`, `Completed`, `Locked`), and allows entering the active Study Room (with no manual bypass button). **Revision Log tab** tracks unmastered/mastered concepts with manual add and mastery toggles. |

---

## 3. System Architecture

```text
+-------------------------------------------------------------------+
|                        Browser Client (Next.js App)               |
|  AuthGate -> OnboardingFlow -> NexNodeWorkspace                   |
|    |-- NodeMapCanvas (@xyflow/react) + RoadmapNodeCard            |
|    |-- ScheduleListView & RevisionLogView                         |
|    '-- FocusStudyRoom -> InteractiveVisuals + GatekeeperPanel     |
+---------------+-------------------------------+-------------------+
                |                               |
                | HTTPS JSON API calls          | Supabase Auth + RLS Queries
                v                               v
+-----------------------------------+   +---------------------------+
|   Next.js App Router API Routes   |   |  Supabase (ap-south-1)    |
|   - POST /api/recommend-plan      |   |  - PostgreSQL 17 + vector |
|   - POST /api/tutor               |   |  - Google OAuth           |
|   - POST /api/gatekeeper          |   |  - Tables:                |
|   - GET  /api/providers           |   |    users, roadmaps,       |
+---------------+-------------------+   |    roadmap_nodes,         |
                |                       |    gate_evaluations,      |
                v                       |    weakness_memory        |
+-----------------------------------+   +---------------------------+
|   Server LLM Router (llmRouter)   |
|   Auto-failover + JSON extraction |
|   Groq (Primary via .env)         |
|   -> Cerebras / SambaNova /       |
|      OpenRouter / NVIDIA /        |
|      Mistral / GitHub / Gemini    |
|   -> Local deterministic fallback |
+-----------------------------------+
```

### Architectural Highlights
- **Frontend Stack:** Next.js `15.5.31` (App Router with Turbopack), React `19.1.0`, TypeScript `5`, Tailwind CSS `4`, `@xyflow/react` `13.1.0`, `framer-motion` `15.0.3`, `lucide-react` `1.96.0`.
- **Theme System:** Custom CSS variables in `src/app/globals.css` paired with `ThemeProvider.tsx` supporting instant Light (`#f8fafc`) and Dark (`#0b0e14`) theme switching across UI panels and the React Flow canvas.
- **Server-Side AI Routing (`src/lib/llmRouter.ts`):**
  - Cleanly hidden from end users (no user-facing API switcher or client API keys).
  - Automatically runs in `auto` mode using server-side environment credentials (`.env.local` locally, encrypted Vercel env vars in production) with 18s request timeouts and automatic provider/model fallback across OpenAI-compatible endpoints (Groq primary with `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, `openai/gpt-oss-20b`, plus optional Cerebras, SambaNova, OpenRouter, NVIDIA NIM, Mistral AI, GitHub Models, and Google Gemini).
  - Every API route (`/api/recommend-plan`, `/api/tutor`, `/api/gatekeeper`) includes a deterministic local fallback (`buildLocalPlan`, `buildFallbackDeepGuide`, `evaluateGateLocally`) so the app remains functional even if external LLM providers are unavailable.
- **Hybrid Persistence (`src/lib/supabaseStore.ts` + `localStorage`):**
  - Guest users persist progress locally per profile key (`nexnode_mvp_state_v1_<userId>`).
  - Authenticated Google users sync roadmaps, node status updates, gate scores, streaks, and weakness memory to Supabase PostgreSQL (`supabase/schema.sql`), protected by Row Level Security (`(select auth.uid()) = user_id`).

---

## 4. Database Schema (`supabase/schema.sql`)

PostgreSQL 17 with `extensions.vector` (`pgvector`) and Row Level Security enabled on all 5 tables:

1. `public.users` — `id` (FK to `auth.users`), `name`, `email`, `whatsapp_number`, `whatsapp_opt_in`, `timezone`, `strictness_mode` (`balanced` | `hardcore`), `current_streak`, `skips_used_this_week`, `created_at`.
2. `public.roadmaps` — `id`, `user_id`, `prep_mode`, `target_company`, `target_role`, `total_days`, `interview_date`, `daily_start_time`, `daily_duration_mins`, `experience_level`, `focus_notes`, `ai_plan_json`, `status` (`active` | `completed` | `paused`), `created_at`.
3. `public.roadmap_nodes` — `id`, `roadmap_id`, `user_id`, `node_number`, `title`, `subtitle`, `concepts_json`, `problems_json`, `is_boss_node`, `is_final_node`, `estimated_mins`, `scheduled_date_label`, `recovery_challenge_json`, `status` (`locked` | `active` | `completed` | `frozen`), `scheduled_start`, `scheduled_end`, `gate_score`, `unlocked_at`.
4. `public.gate_evaluations` — `id`, `node_id`, `user_id`, `questions_json`, `user_answers_json`, `ai_feedback`, `passed`, `score`, `attempt_number`, `created_at`.
5. `public.weakness_memory` — `id`, `user_id`, `topic_tag`, `mistake_summary`, `embedding` (`vector(1536)`), `mastered`, `created_at`.

---

## 5. Repository File Structure

```text
nexnode/
├── next.config.ts                       # Next.js config (devIndicators: false)
├── package.json                         # Dependencies & build scripts
├── supabase/
│   └── schema.sql                       # PostgreSQL + pgvector schema & RLS policies
└── src/
    ├── types/
    │   └── nexnode.ts                   # Shared TypeScript interfaces
    ├── lib/
    │   ├── curriculum.ts                # Presets (Zoho, Amazon, TCS, Infosys, Startup), ordered tracks & fallback rubric
    │   ├── groq.ts                      # Groq helper wrapper
    │   ├── llmRouter.ts                 # Multi-provider LLM router & JSON extractor
    │   ├── supabase.ts                  # Browser Supabase client initialization
    │   └── supabaseStore.ts             # Authenticated CRUD sync to Supabase tables
    ├── app/
    │   ├── layout.tsx                   # Root HTML, metadata & ThemeProvider
    │   ├── globals.css                  # Light/Dark CSS theme variables & styles
    │   ├── page.tsx                     # Renders NexNodeWorkspace
    │   └── api/
    │       ├── recommend-plan/route.ts  # Generates full multi-day personalized study plan
    │       ├── tutor/route.ts           # Deep visual guide generator + scoped Mentor Q&A chat
    │       ├── gatekeeper/route.ts      # Rubric-based Day unlock evaluation endpoint
    │       └── providers/route.ts       # Internal provider env configuration status check
    └── components/
        ├── AuthGate.tsx                 # Landing screen, Google OAuth & Guest entry
        ├── OnboardingFlow.tsx           # Study Planner form, AI blueprint & inline day editor
        ├── NexNodeWorkspace.tsx         # Main workspace shell, header, sidebar, tabs & state sync
        ├── NodeMapCanvas.tsx            # React Flow interactive roadmap canvas
        ├── RoadmapNodeCard.tsx          # Custom visual node card for active/locked/completed/frozen states
        ├── FocusStudyRoom.tsx           # 3-step Study Room, timer & Ask Mentor slide-over chat
        ├── InteractiveVisuals.tsx       # VisualFlowchart, DryRunVisualizer, Aptitude & Core CS widgets
        ├── GatekeeperPanel.tsx          # Verification Gate submission & score feedback UI
        ├── FocusDrawer.tsx              # Focus drawer component
        ├── AICoreAvatar.tsx             # Expressive AI Core visual state indicator
        ├── ScheduleListView.tsx         # Tabular daily schedule with filters
        ├── RevisionLogView.tsx          # Weakness memory / revision checklist tracker
        └── ThemeProvider.tsx            # Light/Dark mode context & class toggle
```

---

## 6. Deployment & Infrastructure Details

### Source Control (GitHub)
- **Repository:** https://github.com/Selvakumar1410/nexnode
- **Branch:** `main` (deployed commit `e3f2402`)
- **Security Hygiene:** `.env*` and `oauth.json` are excluded in `.gitignore` so credentials and OAuth secrets stay out of source control.

### Application Hosting (Vercel)
- **Platform:** Vercel
- **Project Name / ID:** `nexnode` / `prj_L0KopZ2FvaaCvUU6G1VvjIiR2PZ7`
- **Team / Account:** `selvakumar1410` (`team_PZngS8r9ZgHmvKkjxRt6wIF3`)
- **Deployment Target:** Production (`target: "production"`, deployment ID `dpl_C2Ed6mvyb6FUCfKPYYYt6ba8W6Vg`, state `READY`)
- **Runtime & Compute:** Next.js (`nextjs` framework preset), Node.js `26.x`, Fluid Compute enabled, Default Region `iad1`, automatic deployments connected to `Selvakumar1410/nexnode` (`main`).
- **Live URLs:**
  - Primary Alias: https://nexnode-two.vercel.app
  - Project Alias: https://nexnode-selvakumar1410s-projects.vercel.app
  - Branch Alias: https://nexnode-git-main-selvakumar1410s-projects.vercel.app

### Database & Auth Backend (Supabase)
- **Platform:** Supabase
- **Project Name / Ref:** `nexnode` / `kclikgcdfrzlclpvuwad`
- **Region:** `ap-south-1`
- **Engine:** PostgreSQL `17` (`ACTIVE_HEALTHY`) with all 5 tables (`users`, `roadmaps`, `roadmap_nodes`, `gate_evaluations`, `weakness_memory`) created and RLS enabled.

### Configured Vercel Environment Variables (Names Only)
Configured across `production`, `preview`, and `development` targets on Vercel:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `GROQ_API_KEY` *(stored as encrypted variable on Vercel)*

*(Optional future additions if needed: `GEMINI_API_KEY`, `CEREBRAS_API_KEY`, `OPENROUTER_API_KEY`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.)*

### Production OAuth Checklist (For Google Login on Live URL)
- Guest mode (**Continue without signing in**) works immediately out of the box on https://nexnode-two.vercel.app.
- For **Continue with Google** on production, ensure `https://nexnode-two.vercel.app` and `https://nexnode-two.vercel.app/**` are added to:
  1. Supabase Dashboard (`kclikgcdfrzlclpvuwad`) -> **Authentication -> URL Configuration** (`Site URL` & `Redirect URLs`).
  2. Google Cloud Console -> OAuth 2.0 Client -> **Authorized JavaScript origins**.

---

## 7. Verification Record

- **TypeScript & ESLint:** `pnpm exec tsc --noEmit` and `pnpm run lint` passed cleanly with exit code `0`.
- **Production Build:** `pnpm run build` (`next build --turbopack`) built all `9/9` routes cleanly (`0` errors).
- **Playwright E2E Verification (`http://localhost:3000`):** Verified Light/Dark themes, Study Planner AI tailoring (`14` unique days, no manual API switcher controls exposed), Focus Study Room Visual Lesson + Dry-Run Visualizer, Ask Mentor Q&A, Practice & Aptitude, Gatekeeper unlocking Day 02 (`0/14 -> 1/14`) with distinct Day 02 content, Schedule (no manual bypass), Revision Log, and Mobile layout (`390x844`, `0px` horizontal overflow) with `0` console errors and `0` failed requests.
- **Production Smoke Test (`https://nexnode-two.vercel.app`):** Verified `HTTP/1.1 200 OK`, landing page rendering, guest entry, and live `POST /api/recommend-plan` returning `200` (`source: "groq"`, `days: 14`).

