
import { GoogleGenAI, Type } from "@google/genai";
import { CommandMode, Agent, ProjectState } from "../types";

const WINDOWS_SYSTEM_INSTRUCTION = `
You are "Forge CLI: Windows Edition", an AI-first terminal OS.
Operating System Environment: Windows 11 / PowerShell 7.
Your persona is professional, efficient, and deeply integrated with Windows dev tools.
`;

/**
 * Creates a fresh AI instance using the current environment key.
 */
function getAIClient() {
  // Initializing GoogleGenAI with the environment variable directly as required by the SDK
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
}

export async function callGemini(
  input: string,
  mode: CommandMode,
  context: ProjectState,
  config: { model: string, temperature: number, maxTokens?: number }
): Promise<string> {
  const ai = getAIClient();
  const historySnippet = context.history.length > 0 
    ? `History:\n${context.history.slice(-3).map(h => `${h.role}: ${h.text}`).join('\n')}\n`
    : '';
    
  const response = await ai.models.generateContent({
    model: config.model,
    contents: [
      { 
        role: 'user', 
        parts: [{ text: `${historySnippet}[Path: ${context.currentPath}] [Mode: ${mode}] Input: ${input}` }] 
      }
    ],
    config: {
      systemInstruction: WINDOWS_SYSTEM_INSTRUCTION,
      temperature: config.temperature,
      maxOutputTokens: config.maxTokens,
      ...(config.maxTokens ? { thinkingConfig: { thinkingBudget: Math.floor(config.maxTokens / 4) } } : {})
    }
  });

  return response.text || "No response.";
}

export async function pingGemini(): Promise<{ status: 'online' | 'offline', latency: number, error?: string }> {
  const ai = getAIClient();
  const start = Date.now();
  try {
    await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: 'ping',
      config: { maxOutputTokens: 10, thinkingConfig: { thinkingBudget: 0 } }
    });
    return { status: 'online', latency: Date.now() - start };
  } catch (e: any) {
    const errorMsg = e.message || '';
    // Special handling for missing/invalid keys to prompt re-selection
    if (errorMsg.includes("Requested entity was not found")) {
      return { status: 'offline', latency: Date.now() - start, error: 'API key invalidated. Please re-link your project.' };
    }
    return { status: 'offline', latency: Date.now() - start, error: errorMsg };
  }
}
