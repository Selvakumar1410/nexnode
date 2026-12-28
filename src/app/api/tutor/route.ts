import { NextRequest, NextResponse } from 'next/server';
import { callFreeLlmJson, LlmClientPreference } from '@/lib/llmRouter';
import {
  AptitudeQuestion,
  CoreCsSnippet,
  RoadmapNodeData,
  StudyConcept,
  TutorMessage,
} from '@/types/nexnode';

interface TutorRequestBody {
  mode: 'deep_guide' | 'chat';
  targetCompany: string;
  targetRole: string;
  node: RoadmapNodeData;
  question?: string;
  history?: TutorMessage[];
  llmPreference?: LlmClientPreference;
}

function buildFallbackDeepGuide(
  node: RoadmapNodeData,
  company: string,
  role: string
): StudyConcept[] {
  const base = node.concepts[0] || {
    title: node.title,
    summary: node.subtitle,
    keyTakeaway:
      'Break down the problem, prove complexity, and verify edge cases.',
  };
  const topicText = `${node.title} ${node.subtitle}`.toLowerCase();

  // Topic-specific fallback visuals so Day 1, Day 2, etc. are never identical
  if (
    topicText.includes('system') ||
    topicText.includes('lld') ||
    topicText.includes('design') ||
    topicText.includes('backend') ||
    topicText.includes('api')
  ) {
    return [
      {
        title: base.title,
        summary: base.summary,
        keyTakeaway: base.keyTakeaway,
        flowSteps: [
          { title: 'Client Request', detail: 'Validate payload & auth token at gateway.', kind: 'start' },
          { title: 'Domain Service', detail: 'Apply business rules & idempotency checks.', kind: 'process' },
          { title: 'Cache Hit?', detail: 'Serve hot reads from Redis; miss goes to DB.', kind: 'decision' },
          { title: 'Persist & Emit', detail: 'Commit transaction & return clean DTO.', kind: 'end' },
        ],
        dryRunSteps: [
          {
            stepLabel: 'Step 1 • Request enters API Gateway',
            arrayValues: ['Client', 'Gateway', 'Service', 'Cache', 'DB'],
            pointers: [{ index: 1, label: 'req', color: 'blue' }],
            variables: { auth: 'valid', rateLimit: 'ok', latency: '2ms' },
            explanation: 'API Gateway validates JWT, enforces rate limiting, and routes to the domain service.',
          },
          {
            stepLabel: 'Step 2 • Service checks Cache / Invariant',
            arrayValues: ['Client', 'Gateway', 'Service', 'Cache', 'DB'],
            pointers: [
              { index: 2, label: 'svc', color: 'blue' },
              { index: 3, label: 'miss', color: 'amber' },
            ],
            variables: { cacheHit: 'false', lockKey: 'order_42' },
            explanation: 'Cache miss triggers a guarded DB read/write with idempotency key protection.',
          },
          {
            stepLabel: 'Step 3 • Persist & Populate Cache',
            arrayValues: ['Client', 'Gateway', 'Service', 'Cache', 'DB'],
            pointers: [
              { index: 4, label: 'write', color: 'emerald' },
              { index: 3, label: 'set', color: 'emerald' },
            ],
            variables: { status: '200 OK', ttl: '300s' },
            explanation: 'Database commits atomically, cache is warmed for future reads, and response returns.',
          },
        ],
        detailedExplanation: `1. Architecture Scope for ${company} (${role}): Separate transport (controllers/routes) from core domain entities and persistence repositories.\n\n2. Scalability & Reliability: Identify read vs write bottlenecks, add caching for hot keys, and guard mutations with idempotency keys.\n\n3. Edge Cases: Handle duplicate retries, partial failures, and invalid state transitions cleanly.`,
        codeSnippet: `// Modular Service Pattern (${node.title})
class ServiceHandler {
  async execute(req) {
    this.validate(req);
    if (await this.cache.has(req.idempotencyKey)) {
      return this.cache.get(req.idempotencyKey);
    }
    const result = await this.repo.saveTransactional(req);
    await this.cache.set(req.idempotencyKey, result, 300);
    return result;
  }
}`,
        commonMistakes: [
          'Mixing database queries directly inside HTTP route handlers.',
          'Ignoring concurrent duplicate requests (missing idempotency or transactions).',
          'Forgetting cache invalidation when underlying data updates.',
        ],
      },
      ...node.concepts.slice(1),
    ];
  }

  if (topicText.includes('window') || topicText.includes('monotonic') || topicText.includes('stack')) {
    return [
      {
        title: base.title,
        summary: base.summary,
        keyTakeaway: base.keyTakeaway,
        flowSteps: [
          { title: 'Expand Right', detail: 'Include next element into active window/stack.', kind: 'start' },
          { title: 'Check Rule', detail: 'Does window violate constraint or monotonic order?', kind: 'decision' },
          { title: 'Shrink / Pop', detail: 'Advance left pointer or pop stale elements.', kind: 'process' },
          { title: 'Record Best', detail: 'Update max/min length or next greater answer.', kind: 'end' },
        ],
        dryRunSteps: [
          {
            stepLabel: 'Step 1 • Expand window right',
            arrayValues: ['a', 'b', 'c', 'a', 'b'],
            pointers: [
              { index: 0, label: 'L', color: 'blue' },
              { index: 2, label: 'R', color: 'emerald' },
            ],
            variables: { window: 'abc', maxLen: '3' },
            explanation: 'All characters in [L..R] are distinct, so expand R and update maxLen = 3.',
          },
          {
            stepLabel: 'Step 2 • Duplicate detected, shrink L',
            arrayValues: ['a', 'b', 'c', 'a', 'b'],
            pointers: [
              { index: 1, label: 'L', color: 'amber' },
              { index: 3, label: 'R', color: 'emerald' },
            ],
            variables: { seen: 'a@3', window: 'bca', maxLen: '3' },
            explanation: 'Second "a" appears at index 3; jump L past index 0 to index 1.',
          },
        ],
        detailedExplanation: `1. Why Sliding Window / Monotonic Stack Works: Each element enters and leaves the window/stack at most once, turning O(N²) scans into O(N).\n\n2. Invariant: Maintain a strict property inside the active structure before updating your result.\n\n3. Edge Cases: Empty string/array, all identical elements, and strictly increasing/decreasing inputs.`,
        codeSnippet: `// Sliding Window / Stack Template
let left = 0, best = 0;
const seen = new Map();
for (let right = 0; right < s.length; right++) {
  if (seen.has(s[right]) && seen.get(s[right]) >= left) {
    left = seen.get(s[right]) + 1;
  }
  seen.set(s[right], right);
  best = Math.max(best, right - left + 1);
}`,
        commonMistakes: [
          'Moving left pointer backward when a stale index is in the map.',
          'Forgetting to update the best answer after shrinking.',
        ],
      },
      ...node.concepts.slice(1),
    ];
  }

  return [
    {
      title: base.title,
      summary: base.summary,
      keyTakeaway: base.keyTakeaway,
      flowSteps: [
        { title: 'Clarify Input', detail: 'Check bounds, sorted order, and null/empty cases.', kind: 'start' },
        { title: 'Brute Force', detail: 'State naive O(N²) approach in 20s as baseline.', kind: 'process' },
        { title: 'Spot Bottleneck', detail: 'Remove repeated work using hash/pointers/state.', kind: 'decision' },
        { title: 'Optimal Pass', detail: 'Verify O(N) / O(N log N) time & edge cases.', kind: 'end' },
      ],
      dryRunSteps: [
        {
          stepLabel: 'Step 1 • Initialize pointers & state',
          arrayValues: [2, 7, 11, 15, 3],
          pointers: [
            { index: 0, label: 'L', color: 'blue' },
            { index: 1, label: 'R', color: 'emerald' },
          ],
          variables: { target: '9', sum: '2+7=9', best: '0' },
          explanation: 'Start with markers at the initial boundary and inspect the first state.',
        },
        {
          stepLabel: 'Step 2 • Adjust state on invariant check',
          arrayValues: [2, 7, 11, 15, 3],
          pointers: [
            { index: 0, label: 'L', color: 'blue' },
            { index: 2, label: 'R', color: 'amber' },
          ],
          variables: { target: '9', sum: '20', action: 'advance' },
          explanation: 'Update pointers or lookup map without rescanning already-visited indices.',
        },
        {
          stepLabel: 'Step 3 • Converge in single pass',
          arrayValues: [2, 7, 11, 15, 3],
          pointers: [{ index: 4, label: 'done', color: 'emerald' }],
          variables: { complexity: 'O(N)', space: 'O(1)', status: 'Verified' },
          explanation: 'Each element is processed at most once/twice, guaranteeing optimal runtime.',
        },
      ],
      detailedExplanation: `1. Intuition for ${company} (${role}): Interviewers check whether you spot the core invariant before coding.\n\n2. Optimal Mechanism: Replace nested loops with O(1) state updates per step.\n\n3. Dry-Run Strategy: Trace empty, single-element, and duplicate inputs before finalizing.`,
      codeSnippet: `// Optimal Pattern: ${node.title}
function solve(nums) {
  if (!nums || nums.length === 0) return 0;
  const seen = new Map();
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    // Update invariant & compute optimal result
  }
  return best;
}`,
      commonMistakes: [
        'Forgetting empty input, single-element, or negative/zero edge cases.',
        'Jumping into code before confirming constraints (N size, duplicates).',
      ],
    },
    ...node.concepts.slice(1),
  ];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TutorRequestBody;
    const { mode, targetCompany, targetRole, node, question, history, llmPreference } =
      body;

    if (!node) {
      return NextResponse.json(
        { error: 'Missing node payload.' },
        { status: 400 }
      );
    }

    if (mode === 'deep_guide') {
      try {
        const systemPrompt =
          'You are an elite technical interview coach teaching visually with unique flowcharts, interactive dry-run array traces, aptitude drills, and Core CS. Always return valid JSON.';
        const userPrompt = `Create a unique, topic-specific visual study lesson for Day ${node.nodeNumber}: "${node.title}" (${node.subtitle}) tailored for a ${targetCompany} (${targetRole}) interview.

Topic details: ${node.concepts
          .map((c) => `${c.title}: ${c.summary}`)
          .join(' | ')}
Practice problem: ${node.problems.map((p) => p.title).join(', ')}

IMPORTANT:
- Make the flowSteps, dryRunSteps, and codeSnippet 100% specific to "${node.title}" (for example, if it's System Design/LLD trace architecture stages like ["Client", "Gateway", "Service", "Cache", "DB"]; if it's Variables/Types trace memory slots like ["int age=21", "str role=SDE", "bool ok=true"]; if it's Sliding Window trace characters/subarrays).
- NEVER leave "arrayValues" empty in dryRunSteps — always include 3 to 6 concise string or number tokens so the visual box renders populated cells!

Output valid JSON:
{
  "concepts": [
    {
      "title": "Core Concept Title",
      "summary": "Crisp 1-2 sentence overview",
      "keyTakeaway": "1-sentence interview rule of thumb",
      "flowSteps": [
        { "title": "Step 1", "detail": "short detail", "kind": "start" },
        { "title": "Step 2", "detail": "short detail", "kind": "process" },
        { "title": "Step 3", "detail": "short detail", "kind": "decision" },
        { "title": "Step 4", "detail": "short detail", "kind": "end" }
      ],
      "dryRunSteps": [
        {
          "stepLabel": "Step 1 • Initialize",
          "arrayValues": [3, 1, 4, 2, 5],
          "pointers": [{ "index": 0, "label": "i", "color": "blue" }],
          "variables": { "best": "0" },
          "explanation": "1 concise sentence explaining this exact step"
        }
      ],
      "detailedExplanation": "Clear 3-part breakdown (1. Intuition, 2. Step-by-step dry run, 3. Complexity proof)",
      "codeSnippet": "Clean annotated code snippet (8-16 lines)",
      "commonMistakes": ["Specific trap 1", "Specific trap 2", "Specific trap 3"]
    }
  ],
  "aptitude": [
    {
      "id": "apt-1",
      "topic": "Quantitative / Logical topic",
      "question": "Realistic placement aptitude question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Clear step-by-step math/logic explanation"
    }
  ],
  "coreCs": {
    "topic": "DBMS / OS / OOPs / SQL / Networking",
    "summary": "2-sentence crisp refresher",
    "interviewQuestion": "1 common interview question",
    "answerKey": "1-2 sentence crisp answer"
  }
}`;

        const llmRes = await callFreeLlmJson<{
          concepts?: StudyConcept[];
          aptitude?: AptitudeQuestion[];
          coreCs?: CoreCsSnippet;
        }>(systemPrompt, userPrompt, llmPreference);

        if (
          llmRes.data &&
          Array.isArray(llmRes.data.concepts) &&
          llmRes.data.concepts.length > 0
        ) {
          return NextResponse.json({
            concepts: llmRes.data.concepts,
            aptitude: llmRes.data.aptitude,
            coreCs: llmRes.data.coreCs,
            providerName: llmRes.providerName,
            latencyMs: llmRes.latencyMs,
            source: llmRes.providerId,
          });
        }
      } catch (err) {
        console.warn('Free LLM deep_guide fallback:', err);
      }

      return NextResponse.json({
        concepts: buildFallbackDeepGuide(node, targetCompany, targetRole),
        source: 'local_guide',
      });
    }

    // mode === 'chat'
    const q = (question || '').trim();
    if (!q) {
      return NextResponse.json(
        { error: 'Question is required.' },
        { status: 400 }
      );
    }

    try {
      const recentHistory = (history || [])
        .slice(-6)
        .map(
          (m) => `${m.role === 'user' ? 'Candidate' : 'Mentor'}: ${m.content}`
        )
        .join('\n');

      const systemPrompt =
        'You are a clear, visual technical interview tutor. Always return valid JSON with a "reply" string.';
      const userPrompt = `Candidate is preparing for ${targetCompany} (${targetRole}), currently studying Day ${node.nodeNumber}: "${node.title}".
Practice problems today: ${node.problems
        .map((p) => `${p.title} (${p.prompt})`)
        .join(' | ')}

${recentHistory ? `Recent conversation:\n${recentHistory}\n` : ''}
Candidate question: "${q}"

Respond clearly with structure, a quick dry-run example if helpful, exact Big-O complexity, and zero fluff.
Return valid JSON: { "reply": "your clear formatted response" }`;

      const llmRes = await callFreeLlmJson<{ reply?: string }>(
        systemPrompt,
        userPrompt,
        llmPreference
      );
      if (llmRes.data?.reply) {
        return NextResponse.json({
          reply: llmRes.data.reply,
          providerName: llmRes.providerName,
          latencyMs: llmRes.latencyMs,
          source: llmRes.providerId,
        });
      }
    } catch (err) {
      console.warn('Free LLM tutor chat fallback:', err);
    }

    return NextResponse.json({
      reply: `For "${node.title}" (${targetCompany} — ${targetRole}):\n\n• Step 1: Clarify constraints and trace a small dry run.\n• Step 2: Maintain the core invariant (${
        node.concepts[0]?.keyTakeaway || 'single-pass O(N) state'
      }).\n• Step 3: Verify empty, single-element, and duplicate edge cases.`,
      source: 'local_guide',
    });
  } catch (error) {
    console.error('Tutor API error:', error);
    return NextResponse.json(
      { error: 'Failed to generate tutor response.' },
      { status: 500 }
    );
  }
}
