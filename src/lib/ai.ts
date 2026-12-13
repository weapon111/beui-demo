export type AiProvider = "openai" | "experiential" | "custom";

export type AiSettings = {
  provider: AiProvider;
  baseUrl: string;
  apiKey: string;
  model: string;
};

export type ToolCall = {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
};

export type ChatContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | ChatContentPart[] | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
};

export type ToolSchema = {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
};

export type ChatCompletionResult = {
  content: string | null;
  toolCalls: ToolCall[];
};

const STORAGE_KEY = "beui-ai-settings-v1";

export const DEFAULT_SETTINGS: AiSettings = {
  provider: "openai",
  baseUrl: "https://api.openai.com/v1",
  apiKey: "",
  model: "gpt-4o-mini",
};

export const PROVIDER_PRESETS: Record<AiProvider, { label: string; baseUrl: string; model: string }> = {
  openai: {
    label: "OpenAI 兼容接口",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
  experiential: {
    label: "Experiential Labs",
    baseUrl: "https://api.experiientiallabs.ai/v1",
    model: "",
  },
  custom: {
    label: "自定义网关",
    baseUrl: "",
    model: "",
  },
};

export function loadAiSettings(): AiSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AiSettings>;
    return {
      provider: parsed.provider ?? DEFAULT_SETTINGS.provider,
      baseUrl: parsed.baseUrl ?? DEFAULT_SETTINGS.baseUrl,
      apiKey: parsed.apiKey ?? "",
      model: parsed.model ?? DEFAULT_SETTINGS.model,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveAiSettings(settings: AiSettings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function normalizeBaseUrl(baseUrl: string) {
  return baseUrl.trim().replace(/\/+$/, "");
}

export function isAiConfigured(settings: AiSettings) {
  return Boolean(
    settings.apiKey.trim() &&
      settings.model.trim() &&
      normalizeBaseUrl(settings.baseUrl),
  );
}

export async function createChatCompletion(
  settings: AiSettings,
  messages: ChatMessage[],
  signal?: AbortSignal,
  tools?: ToolSchema[],
): Promise<ChatCompletionResult> {
  const baseUrl = normalizeBaseUrl(settings.baseUrl);
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${settings.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: settings.model.trim(),
      messages,
      ...(tools && tools.length > 0 ? { tools, tool_choice: "auto" } : {}),
    }),
    signal,
  });

  if (!response.ok) {
    let detail = "";
    try {
      const errorBody = await response.json();
      detail = errorBody?.error?.message ?? JSON.stringify(errorBody);
    } catch {
      detail = await response.text().catch(() => "");
    }
    throw new Error(`HTTP ${response.status}${detail ? `：${detail.slice(0, 500)}` : ""}`);
  }

  const data = await response.json();
  const message = data?.choices?.[0]?.message;
  const content = typeof message?.content === "string" ? message.content : null;
  const toolCalls = Array.isArray(message?.tool_calls) ? message.tool_calls : [];
  if (!content?.trim() && toolCalls.length === 0) {
    throw new Error("接口返回中没有 choices[0].message.content 或 tool_calls");
  }
  return { content, toolCalls };
}
