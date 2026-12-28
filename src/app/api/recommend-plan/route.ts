import { NextRequest, NextResponse } from 'next/server';
import { COMPANY_PRESETS, generatePlannedDays } from '@/lib/curriculum';
import { callFreeLlmJson, LlmClientPreference } from '@/lib/llmRouter';
import {
  AIRecommendedPlan,
  OnboardingConfig,
  PrepMode,
} from '@/types/nexnode';

interface RecommendPlanRequest {
  userName: string;
  prepMode: PrepMode;
  targetCompany: string;
  targetRole: string;
  totalDays: number;
  interviewDate?: string;
  dailyDurationMins: number;
  experienceLevel: string;
  focusNotes?: string;
  adjustmentNote?: string;
  llmPreference?: LlmClientPreference;
}

function buildLocalPlan(req: RecommendPlanRequest): AIRecommendedPlan {
  const isGeneral = req.prepMode === 'general';
  const companyLabel = isGeneral
    ? 'General Tech Placement'
    : req.targetCompany.trim() || 'Target Company';
  const matchedKey = Object.keys(COMPANY_PRESETS).find(
    (k) => k.toLowerCase() === req.targetCompany.trim().toLowerCase()
  );
  const preset = matchedKey ? COMPANY_PRESETS[matchedKey] : null;
  const days = Math.max(7, Math.min(45, req.totalDays || 21));
  const w1End = Math.min(7, days);
  const w2End = Math.min(14, days);
  const customFocus = req.focusNotes?.trim();

  const syntheticConfig: OnboardingConfig = {
    userName: req.userName || 'Candidate',
    prepMode: req.prepMode,
    targetGoal: isGeneral ? 'General Tech Placement' : `${companyLabel} Prep`,
    targetCompany: companyLabel,
    targetRole: req.targetRole || 'Software Engineer',
    totalDays: days,
    interviewDate: req.interviewDate || '',
    dailyStartTime: '19:00',
    dailyDurationMins: req.dailyDurationMins || 90,
    strictnessMode: 'balanced',
    experienceLevel: req.experienceLevel,
    focusNotes: customFocus,
    timezone: 'Asia/Kolkata',
    whatsappOptIn: true,
  };

  const dailyPlan = generatePlannedDays(syntheticConfig);

  const phases = [
    {
      phaseTitle: `Phase 1: ${companyLabel} Foundations & Core Patterns`,
      dayRange: `Days 1–${w1End}`,
      focusTopics: dailyPlan
        .slice(0, Math.min(3, dailyPlan.length))
        .map((d) => d.title.split(':')[0].trim()),
      outcome: `Build speed on ${companyLabel} Round 1 patterns & pass Week 1 Review.`,
    },
  ];

  if (days > 7) {
    phases.push({
      phaseTitle: isGeneral
        ? 'Phase 2: Trees, Graphs & Core CS'
        : `Phase 2: ${companyLabel} ${req.targetRole} Deep-Dive`,
      dayRange: `Days 8–${w2End}`,
      focusTopics: dailyPlan
        .slice(7, Math.min(10, dailyPlan.length))
        .map((d) => d.title.split(':')[0].trim()),
      outcome: `Master medium/hard ${companyLabel} problems & clear Week 2 Mock.`,
    });
  }

  if (days > 14) {
    phases.push({
      phaseTitle: `Phase 3: ${companyLabel} Mock Rounds & Gap Elimination`,
      dayRange: `Days 15–${days}`,
      focusTopics: dailyPlan
        .slice(14, Math.min(17, dailyPlan.length))
        .map((d) => d.title.split(':')[0].trim()),
      outcome: `Peak readiness by ${req.interviewDate || `Day ${days}`} with zero blind spots.`,
    });
  }

  const conceptMins = Math.round(req.dailyDurationMins * 0.35);
  const practiceMins = Math.round(req.dailyDurationMins * 0.5);
  const gateMins = Math.max(
    5,
    req.dailyDurationMins - conceptMins - practiceMins
  );

  return {
    headline: `${days}-Day ${companyLabel} Blueprint for ${req.userName}`,
    strategySummary: isGeneral
      ? `Calibrated for ${req.experienceLevel} general placement prep over ${days} days. Focuses on high-yield DSA, SQL/CS fundamentals, and daily readiness verification.`
      : `Tailored specifically for ${companyLabel} (${req.targetRole}) at ${req.experienceLevel} level.${
          customFocus ? ` Prioritizing your focus areas: ${customFocus}.` : ''
        }${preset ? ` ${preset.focusSummary}` : ''}${
          req.adjustmentNote ? ` Adjusted for: "${req.adjustmentNote}".` : ''
        }`,
    dailyRoutine: `${conceptMins}m Core Concepts → ${practiceMins}m Practice Problems → ${gateMins}m Readiness Check`,
    phases,
    highYieldFocus: customFocus
      ? customFocus
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : dailyPlan.slice(0, 4).map((d) => d.subtitle),
    dailyPlan,
    source: 'local_planner',
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as RecommendPlanRequest;
    const totalDays = Math.max(7, Math.min(45, body.totalDays || 21));

    const systemPrompt =
      'You are a technical interview curriculum strategist. Always output valid JSON matching the exact requested schema. Never repeat topics across days.';

    const userPrompt = `Create a personalized ${totalDays}-day study plan for:
- Candidate: ${body.userName}
- Mode: ${body.prepMode === 'general' ? 'General Tech Interview Prep' : `Target Company: ${body.targetCompany}`}
- Target Role: ${body.targetRole}
- Timeline: ${totalDays} days (Interview date: ${body.interviewDate || 'Flexible'})
- Daily Study Window: ${body.dailyDurationMins} mins/day
- Current Level: ${body.experienceLevel}
${body.focusNotes ? `- Specific Rounds / Tech Stack Focus: ${body.focusNotes}` : ''}
${body.adjustmentNote ? `- User requested adjustment: ${body.adjustmentNote}` : ''}

Rules for dailyPlan:
- CRITICAL: "dailyPlan" MUST contain EXACTLY ${totalDays} entries with every integer dayNumber from 1 to ${totalDays} (no gaps, no skipping days before ${totalDays}).
- Keep each entry concise (short title, 3-6 word subtitle, isBossNode, isFinalNode, 1 concept, 1 problem) so all ${totalDays} entries fit easily in one JSON response.
- Every day must have a UNIQUE, non-repeating title tailored to ${body.targetCompany} and ${body.targetRole}.
- Every 7th day (7, 14, 21...) is a cumulative Mock Review (isBossNode: true). Day ${totalDays} is Interview Day Simulation (isBossNode: true, isFinalNode: true).

Output valid JSON with this exact shape:
{
  "headline": "concise title",
  "strategySummary": "2-3 sentences tailored to their company/role/level",
  "dailyRoutine": "e.g. 30m Concepts -> 45m Problems -> 15m Readiness Check",
  "phases": [
    {
      "phaseTitle": "Phase 1: ...",
      "dayRange": "Days 1-7",
      "focusTopics": ["topic 1", "topic 2", "topic 3"],
      "outcome": "1 sentence outcome"
    }
  ],
  "highYieldFocus": ["3-4 specific high-yield areas"],
  "dailyPlan": [
    {
      "dayNumber": 1,
      "title": "Concise unique day title",
      "subtitle": "3-6 word focus subtitle",
      "isBossNode": false,
      "isFinalNode": false,
      "concepts": [
        {
          "title": "Core concept name",
          "summary": "1-2 sentences explaining why it matters for ${body.targetCompany}",
          "keyTakeaway": "1 actionable rule of thumb"
        }
      ],
      "problems": [
        {
          "title": "Specific practice problem name",
          "difficulty": "Easy",
          "prompt": "Clear 1-sentence task description",
          "hint": "1-sentence optimal approach hint"
        }
      ]
    }
  ]
}`;

    try {
      const llmRes = await callFreeLlmJson<Omit<AIRecommendedPlan, 'source'>>(
        systemPrompt,
        userPrompt,
        body.llmPreference
      );
      if (
        llmRes.data &&
        llmRes.data.headline &&
        Array.isArray(llmRes.data.phases) &&
        Array.isArray(llmRes.data.dailyPlan) &&
        llmRes.data.dailyPlan.length >= 3
      ) {
        const fallback = buildLocalPlan(body);
        const fallbackDays = fallback.dailyPlan || [];
        const byDayNum = new Map(
          llmRes.data.dailyPlan.map((d, idx) => [d.dayNumber || idx + 1, d])
        );
        const usedTitles = new Set(
          llmRes.data.dailyPlan
            .map((d) => d.title?.toLowerCase().trim())
            .filter(Boolean)
        );
        let nextFbIdx = 0;
        const pickUnusedFallback = (dayNum: number) => {
          const direct = fallbackDays[dayNum - 1];
          if (direct && !usedTitles.has(direct.title.toLowerCase().trim())) {
            usedTitles.add(direct.title.toLowerCase().trim());
            return direct;
          }
          while (nextFbIdx < fallbackDays.length) {
            const candidate = fallbackDays[nextFbIdx++];
            const key = candidate.title.toLowerCase().trim();
            if (!candidate.isBossNode && !usedTitles.has(key)) {
              usedTitles.add(key);
              return { ...candidate, dayNumber: dayNum };
            }
          }
          return direct;
        };

        const completeDailyPlan = Array.from({ length: totalDays }, (_, i) => {
          const dayNum = i + 1;
          const llmDay = byDayNum.get(dayNum);
          if (llmDay) {
            const isFinalNode = dayNum === totalDays;
            const isBossNode = isFinalNode || dayNum % 7 === 0;
            const fbDay = fallbackDays[i];
            return {
              ...fbDay,
              ...llmDay,
              dayNumber: dayNum,
              isBossNode: Boolean(llmDay.isBossNode ?? isBossNode),
              isFinalNode: Boolean(llmDay.isFinalNode ?? isFinalNode),
            };
          }
          return pickUnusedFallback(dayNum);
        });

        return NextResponse.json({
          ...llmRes.data,
          dailyPlan: completeDailyPlan,
          providerName: llmRes.providerName,
          latencyMs: llmRes.latencyMs,
          source: llmRes.providerId,
        } satisfies AIRecommendedPlan);
      }
    } catch (err) {
      console.warn('Free LLM plan recommendation fallback:', err);
    }

    return NextResponse.json(buildLocalPlan(body));
  } catch (error) {
    console.error('Recommend plan API error:', error);
    return NextResponse.json(
      { error: 'Failed to generate personalized study plan.' },
      { status: 500 }
    );
  }
}
