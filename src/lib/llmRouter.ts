export type FreeProviderId =
  | 'auto'
  | 'groq'
  | 'cerebras'
  | 'sambanova'
  | 'openrouter'
  | 'nvidia'
  | 'mistral'
  | 'github'
  | 'gemini'
  | 'custom';

export interface ProviderConfigMeta {
  id: Exclude<FreeProviderId, 'auto'>;
  name: string;
  baseUrl: string;
  envVar: string;
  models: string[];
  freeTierNote: string;
  supportsJsonMode: boolean;
}

export const FREE_LLM_PROVIDERS: ProviderConfigMeta[] = [
  {
    id: 'groq',
    name: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
    envVar: 'GROQ_API_KEY',
    models: ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'],
    freeTierNote: 'Ultra-fast LPU inference, generous free daily limits',
    supportsJsonMode: true,
  },
  {
    id: 'cerebras',
    name: 'Cerebras',
    baseUrl: 'https://api.cerebras.ai/v1/chat/completions',
    envVar: 'CEREBRAS_API_KEY',
    models: ['llama-3.3-70b', 'llama3.1-8b', 'qwen-3-32b'],
    freeTierNote: '2,000+ tokens/sec wafer-scale free tier',
    supportsJsonMode: true,
  },
  {
    id: 'sambanova',
    name: 'SambaNova',
    baseUrl: 'https://api.sambanova.ai/v1/chat/completions',
    envVar: 'SAMBANOVA_API_KEY',
    models: ['Meta-Llama-3.3-70B-Instruct', 'Meta-Llama-3.1-8B-Instruct'],
    freeTierNote: 'Fast RDU inference with free developer tier',
    supportsJsonMode: true,
  },
  {
    id: 'openrouter',
    name: 'OpenRouter (Free)',
    baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
    envVar: 'OPENROUTER_API_KEY',
    models: [
      'meta-llama/llama-3.3-70b-instruct:free',
      'google/gemma-3-27b-it:free',
      'qwen/qwen3-32b:free',
    ],
    freeTierNote: 'Aggregator with :free models across multiple providers',
    supportsJsonMode: false,
  },
  {
    id: 'nvidia',
    name: 'NVIDIA NIM',
    baseUrl: 'https://integrate.api.nvidia.com/v1/chat/completions',
    envVar: 'NVIDIA_API_KEY',
    models: ['meta/llama-3.3-70b-instruct', 'qwen/qwen2.5-coder-32b-instruct'],
    freeTierNote: 'Free developer credits & fast NIM endpoints',
    supportsJsonMode: false,
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    baseUrl: 'https://api.mistral.ai/v1/chat/completions',
    envVar: 'MISTRAL_API_KEY',
    models: ['mistral-small-latest', 'open-mistral-nemo'],
    freeTierNote: 'La Plateforme free experiment tier',
    supportsJsonMode: true,
  },
  {
    id: 'github',
    name: 'GitHub Models',
    baseUrl: 'https://models.inference.ai.azure.com/chat/completions',
    envVar: 'GITHUB_TOKEN',
    models: ['gpt-4o-mini', 'Llama-3.3-70B-Instruct'],
    freeTierNote: 'Free prototyping with a GitHub PAT token',
    supportsJsonMode: true,
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    baseUrl:
      'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    envVar: 'GEMINI_API_KEY',
    models: ['gemini-2.5-flash', 'gemini-2.0-flash'],
    freeTierNote: 'Google AI Studio free tier via OpenAI-compatible API',
    supportsJsonMode: true,
  },
  {
    id: 'custom',
    name: 'Custom OpenAI-Compatible',
    baseUrl: '',
    envVar: 'CUSTOM_LLM_API_KEY',
    models: [],
    freeTierNote: 'Any endpoint from awesome-freellm-apis',
    supportsJsonMode: false,
  },
];

export interface LlmClientPreference {
  providerId?: FreeProviderId;
  model?: string;
  apiKeys?: Partial<Record<Exclude<FreeProviderId, 'auto'>, string>>;
  customBaseUrl?: string;
}

export interface LlmCallResult<T> {
  data: T;
  providerId: string;
  providerName: string;
  model: string;
  latencyMs: number;
}

function extractJson(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function resolveEnvKey(envVar: string): string | undefined {
  const val = process.env[envVar];
  return val && val.trim().length > 0 ? val.trim() : undefined;
}

export function getConfiguredProvidersStatus() {
  return FREE_LLM_PROVIDERS.map((p) => ({
    id: p.id,
    name: p.name,
    models: p.models,
    freeTierNote: p.freeTierNote,
    envConfigured: Boolean(resolveEnvKey(p.envVar)),
  }));
}

async function callSingleEndpoint<T>(opts: {
  providerId: string;
  providerName: string;
  url: string;
  apiKey: string;
  model: string;
  supportsJsonMode: boolean;
  systemPrompt: string;
  userPrompt: string;
}): Promise<LlmCallResult<T>> {
  const started = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);

  try {
    const body: Record<string, unknown> = {
      model: opts.model,
      temperature: 0.35,
      messages: [
        { role: 'system', content: opts.systemPrompt },
        { role: 'user', content: opts.userPrompt },
      ],
    };
    if (opts.supportsJsonMode) {
      body.response_format = { type: 'json_object' };
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${opts.apiKey}`,
    };
    if (opts.providerId === 'openrouter') {
      headers['HTTP-Referer'] = 'http://localhost:3000';
      headers['X-Title'] = 'NexNode';
    }

    const res = await fetch(opts.url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`${opts.providerName} (${opts.model}) ${res.status}: ${errText}`);
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = json.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error(`${opts.providerName} returned empty content`);
    }

    const parsed = JSON.parse(extractJson(content)) as T;
    return {
      data: parsed,
      providerId: opts.providerId,
      providerName: opts.providerName,
      model: opts.model,
      latencyMs: Date.now() - started,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function callFreeLlmJson<T>(
  systemPrompt: string,
  userPrompt: string,
  pref?: LlmClientPreference
): Promise<LlmCallResult<T>> {
  const chosen = pref?.providerId || 'auto';

  const candidates: {
    meta: ProviderConfigMeta;
    apiKey: string;
    url: string;
    models: string[];
  }[] = [];

  const pushCandidate = (meta: ProviderConfigMeta, forceCustomModel?: string) => {
    const clientKey = pref?.apiKeys?.[meta.id]?.trim();
    const envKey = resolveEnvKey(meta.envVar);
    const apiKey = clientKey || envKey;
    if (!apiKey) return;

    const url =
      meta.id === 'custom'
        ? pref?.customBaseUrl?.trim() || process.env.CUSTOM_LLM_BASE_URL || ''
        : meta.baseUrl;
    if (!url) return;

    const models = forceCustomModel
      ? [forceCustomModel, ...meta.models.filter((m) => m !== forceCustomModel)]
      : meta.models.length > 0
      ? meta.models
      : ['gpt-4o-mini'];

    candidates.push({ meta, apiKey, url, models });
  };

  if (chosen !== 'auto') {
    const targetMeta = FREE_LLM_PROVIDERS.find((p) => p.id === chosen);
    if (targetMeta) {
      pushCandidate(targetMeta, pref?.model);
    }
  }

  // Always add remaining configured providers as automatic fast failover
  for (const meta of FREE_LLM_PROVIDERS) {
    if (chosen !== 'auto' && meta.id === chosen) continue;
    pushCandidate(meta);
  }

  if (candidates.length === 0) {
    throw new Error('No free LLM API keys configured.');
  }

  let lastErr: Error | null = null;
  for (const cand of candidates) {
    for (const model of cand.models) {
      try {
        return await callSingleEndpoint<T>({
          providerId: cand.meta.id,
          providerName: cand.meta.name,
          url: cand.url,
          apiKey: cand.apiKey,
          model,
          supportsJsonMode: cand.meta.supportsJsonMode,
          systemPrompt,
          userPrompt,
        });
      } catch (err) {
        lastErr = err instanceof Error ? err : new Error(String(err));
      }
    }
  }

  throw lastErr || new Error('All configured free LLM providers failed.');
}

