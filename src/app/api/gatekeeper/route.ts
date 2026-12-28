import { NextRequest, NextResponse } from 'next/server';
import { evaluateGateLocally } from '@/lib/curriculum';
import { callFreeLlmJson, LlmClientPreference } from '@/lib/llmRouter';
import {
  GateEvaluationResult,
  GateQuestion,
  RoadmapNodeData,
} from '@/types/nexnode';

interface GatekeeperRequestBody {
  targetCompany: string;
  targetRole: string;
  node: RoadmapNodeData;
  questions: GateQuestion[];
  answers: Record<string, string>;
  llmPreference?: LlmClientPreference;
}

interface RawGateJson {
  passed?: boolean;
  score?: number;
  weak_concepts?: string[];
  mentor_message?: string;
  micro_revision_note?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GatekeeperRequestBody;
    const { targetCompany, targetRole, node, questions, answers, llmPreference } =
      body;

    if (!node || !questions || !answers) {
      return NextResponse.json(
        { error: 'Missing required evaluation payload.' },
        { status: 400 }
      );
    }

    const qaBlock = questions
      .map(
        (q, i) =>
          `Q${i + 1} (${q.label}): ${q.prompt}\nCandidate Answer: ${
            answers[q.id] || '(no answer)'
          }`
      )
      .join('\n\n');

    const systemPrompt =
      'You are a strict yet encouraging technical interview coach. Always respond with valid JSON only.';

    const userPrompt = `Evaluate the candidate preparing for ${targetCompany} (${targetRole}) on today's topic: "${node.title}".
Grade on conceptual clarity, edge-case awareness, and practical reasoning.

${qaBlock}

Output valid JSON containing:
- "passed": boolean (true only if score >= 70)
- "score": number (0-100)
- "weak_concepts": array of strings (specific missed concepts, empty if none)
- "mentor_message": string (max 3 concise sentences explaining why the next day is unlocked or what exact concept they must review before retrying)
- "micro_revision_note": string (optional 5-minute revision note if failed)`;

    try {
      const llmRes = await callFreeLlmJson<RawGateJson>(
        systemPrompt,
        userPrompt,
        llmPreference
      );
      const parsed = llmRes.data;
      const score = Math.max(
        0,
        Math.min(100, Math.round(Number(parsed.score) || 0))
      );
      return NextResponse.json({
        passed: Boolean(parsed.passed) && score >= 70,
        score,
        weak_concepts: Array.isArray(parsed.weak_concepts)
          ? parsed.weak_concepts
          : [],
        mentor_message:
          parsed.mentor_message ||
          'Evaluation complete. Review your concept breakdown below.',
        micro_revision_note: parsed.micro_revision_note,
        providerName: llmRes.providerName,
        latencyMs: llmRes.latencyMs,
        source: llmRes.providerId,
      } satisfies GateEvaluationResult);
    } catch (err) {
      console.warn('Free LLM gatekeeper fallback:', err);
    }

    const localResult = evaluateGateLocally(
      node,
      questions,
      answers,
      targetCompany
    );
    return NextResponse.json(localResult);
  } catch (error) {
    console.error('Gatekeeper API error:', error);
    return NextResponse.json(
      { error: 'Failed to evaluate submission.' },
      { status: 500 }
    );
  }
}
