
import { CommandMode, ProjectState } from "../types";

export async function callKimi(
  input: string, 
  mode: CommandMode, 
  context: ProjectState, 
  options: { temperature?: number, maxTokens?: number, apiKey?: string }
): Promise<string> {
  const apiKey = options.apiKey;
  if (!apiKey) {
    throw new Error("Kimi API Key is not configured. Please add it in the Status tab.");
  }

  const historySnippet = context.history.length > 0 
    ? `Recent:\n${context.history.slice(-3).map(h => `${h.role}: ${h.text}`).join('\n')}\n`
    : '';

  const enrichedPrompt = `[CONTEXT] ${context.currentPath} | Files: ${context.openFiles.join(', ')}\n${historySnippet}\n[REQUEST] ${input}`;

  const response = await fetch('https://api.moonshot.cn/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "moonshot-v1-8k",
      messages: [{ role: "user", content: enrichedPrompt }],
      temperature: options.temperature ?? 0.3,
      max_tokens: options.maxTokens ?? 4096
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Kimi API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || "Kimi: Empty response.";
}

export async function pingKimi(apiKey?: string): Promise<{ status: 'online' | 'offline', latency: number, error?: string }> {
  if (!apiKey) return { status: 'offline', latency: 0, error: 'Kimi API key missing in configuration.' };
  
  const start = Date.now();
  try {
    const res = await fetch('https://api.moonshot.cn/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "moonshot-v1-8k",
        messages: [{ role: "user", content: "ping" }],
        max_tokens: 1
      })
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    return { status: 'online', latency: Date.now() - start };
  } catch (e: any) {
    return { status: 'offline', latency: Date.now() - start, error: e.message };
  }
}
