export interface ModelOption {
  id: string;
  name: string;
  provider: string;
  contextLength?: number;
  pricingPrompt?: string;
  pricingCompletion?: string;
}

export const MODEL_PROVIDERS = [
  { id: "openrouter", label: "OpenRouter（統合API・推奨）" },
  { id: "anthropic", label: "Anthropic (Direct)" },
  { id: "openai", label: "OpenAI (Direct)" },
  { id: "gemini", label: "Google Gemini (Direct)" },
] as const;

/**
 * Fallback catalog reflecting the latest 2026-12 models across providers.
 * When OpenRouter is selected, live models can also be fetched from
 * https://openrouter.ai/api/v1/models directly in the browser.
 */
export const FALLBACK_MODELS: Record<string, ModelOption[]> = {
  openrouter: [
    { id: "anthropic/claude-opus-5.5", name: "Claude Opus 5.5", provider: "openrouter" },
    { id: "anthropic/claude-fable-5.2", name: "Claude Fable 5.2", provider: "openrouter" },
    { id: "anthropic/claude-opus-4.8", name: "Claude Opus 4.8", provider: "openrouter" },
    { id: "anthropic/claude-sonnet-4.6", name: "Claude Sonnet 4.6", provider: "openrouter" },
    { id: "openai/gpt-6.3-astra", name: "GPT-6.3 Astra", provider: "openrouter" },
    { id: "openai/gpt-6.2-sol", name: "GPT-6.2 Sol", provider: "openrouter" },
    { id: "openai/gpt-6.1-terra", name: "GPT-6.1 Terra", provider: "openrouter" },
    { id: "openai/gpt-6-luna", name: "GPT-6 Luna", provider: "openrouter" },
    { id: "google/gemini-4-carbon", name: "Gemini 4 Carbon", provider: "openrouter" },
    { id: "google/gemini-4-neon", name: "Gemini 4 Neon", provider: "openrouter" },
    { id: "google/gemini-4-argon", name: "Gemini 4 Argon", provider: "openrouter" },
    { id: "google/gemini-3.8-flash", name: "Gemini 3.8 Flash", provider: "openrouter" },
    { id: "deepseek/deepseek-flash", name: "DeepSeek Flash", provider: "openrouter" },
  ],
  anthropic: [
    { id: "claude-opus-5.5", name: "Claude Opus 5.5", provider: "anthropic" },
    { id: "claude-fable-5.2", name: "Claude Fable 5.2", provider: "anthropic" },
    { id: "claude-opus-4.8", name: "Claude Opus 4.8", provider: "anthropic" },
    { id: "claude-sonnet-4.6", name: "Claude Sonnet 4.6", provider: "anthropic" },
  ],
  openai: [
    { id: "gpt-6.3-astra", name: "GPT-6.3 Astra", provider: "openai" },
    { id: "gpt-6.2-sol", name: "GPT-6.2 Sol", provider: "openai" },
    { id: "gpt-6.1-terra", name: "GPT-6.1 Terra", provider: "openai" },
    { id: "gpt-6-luna", name: "GPT-6 Luna", provider: "openai" },
  ],
  gemini: [
    { id: "gemini-4-carbon", name: "Gemini 4 Carbon", provider: "gemini" },
    { id: "gemini-4-neon", name: "Gemini 4 Neon", provider: "gemini" },
    { id: "gemini-4-hydrogen", name: "Gemini 4 Hydrogen", provider: "gemini" },
    { id: "gemini-4-argon", name: "Gemini 4 Argon", provider: "gemini" },
    { id: "gemini-3.8-flash", name: "Gemini 3.8 Flash", provider: "gemini" },
  ],
};

interface OpenRouterApiModel {
  id: string;
  name?: string;
  context_length?: number;
  created?: number;
  pricing?: {
    prompt?: string;
    completion?: string;
  };
}

export async function fetchLatestOpenRouterModels(): Promise<ModelOption[]> {
  const res = await fetch("https://openrouter.ai/api/v1/models", {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`OpenRouter API error: ${res.status}`);
  }
  const payload = (await res.json()) as { data?: OpenRouterApiModel[] };
  const items = Array.isArray(payload.data) ? payload.data : [];

  // Sort newest first by `created`, then alphabetically
  return items
    .filter((m) => typeof m.id === "string" && m.id.length > 0)
    .sort((a, b) => (b.created ?? 0) - (a.created ?? 0) || a.id.localeCompare(b.id))
    .map((m) => ({
      id: m.id,
      name: m.name || m.id,
      provider: "openrouter",
      contextLength: m.context_length,
      pricingPrompt: m.pricing?.prompt,
      pricingCompletion: m.pricing?.completion,
    }));
}

export const KNOWN_CONNECTOR_PRESETS = [
  {
    server_id: "github",
    label: "GitHub",
    description: "リポジトリ閲覧・Issue / PR 操作",
    defaultTools: [],
  },
  {
    server_id: "notion",
    label: "Notion",
    description: "ドキュメント・データベース参照",
    defaultTools: [],
  },
  {
    server_id: "google-calendar",
    label: "Google Calendar",
    description: "予定の確認・作成",
    defaultTools: [],
  },
  {
    server_id: "google-drive",
    label: "Google Drive",
    description: "ファイルの検索・読み取り",
    defaultTools: [],
  },
  {
    server_id: "slack",
    label: "Slack",
    description: "ワークスペースのメッセージ参照",
    defaultTools: [],
  },
  {
    server_id: "web-search",
    label: "Web Search",
    description: "Web 検索コネクタ",
    defaultTools: [],
  },
] as const;

export const KNOWN_EXTRA_TOOLSETS = [
  { id: "web", label: "Web 検索・閲覧 (web)" },
  { id: "cron", label: "スケジュール実行 (cron)" },
  { id: "skills", label: "スキル利用 (skills)" },
  { id: "memory", label: "記憶ツール (memory)" },
] as const;
