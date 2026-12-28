/**
 * Shared helper for calling Groq's OpenAI-compatible Chat Completions API
 * with automatic model fallback and JSON parsing.
 */
const GROQ_MODEL_CHAIN = [
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-20b',
];

function extractJson(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

export async function callGroqJson<T>(
  systemPrompt: string,
  userPrompt: string,
  preferredModel?: string
): Promise<T> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured.');
  }

  const models = preferredModel
    ? [preferredModel, ...GROQ_MODEL_CHAIN.filter((m) => m !== preferredModel)]
    : GROQ_MODEL_CHAIN;

  let lastError: Error | null = null;

  for (const model of models) {
    try {
      const response = await fetch(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature: 0.35,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
          }),
        }
      );

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        lastError = new Error(
          `Groq API (${model}) error ${response.status}: ${errText}`
        );
        continue;
      }

      const data = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };

      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        lastError = new Error(`Groq API (${model}) returned empty content.`);
        continue;
      }

      return JSON.parse(extractJson(content)) as T;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastError || new Error('All Groq models failed.');
}
