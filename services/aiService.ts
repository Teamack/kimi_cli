
import { GoogleGenAI, Type } from "@google/genai";
import { CommandMode, Agent, ProjectState, ProviderStatus } from "../types";
import { PROFILES } from "../constants";
import { callGemini, pingGemini } from "./geminiProvider";
import { callKimi, pingKimi } from "./kimiProvider";

export async function runFullDiagnostics(kimiApiKey?: string): Promise<ProviderStatus[]> {
  const [geminiResult, kimiResult] = await Promise.all([
    pingGemini(),
    pingKimi(kimiApiKey)
  ]);

  return [
    {
      id: 'gemini',
      name: 'Google Gemini',
      status: geminiResult.status,
      latency: geminiResult.latency,
      lastChecked: Date.now(),
      error: geminiResult.error
    },
    {
      id: 'kimi',
      name: 'Moonshot Kimi',
      status: kimiResult.status,
      latency: kimiResult.latency,
      lastChecked: Date.now(),
      error: kimiResult.error
    }
  ];
}

const ROADMAP = `
FORGE CLI FEATURE ROADMAP:
-------------------------
AI-FIRST TERMINAL POWER COMMANDS:
1.  [dev fix]     - Analyze log buffer and provide instant recovery fix.
2.  [dev voice]   - Voice-to-Command pipeline for hands-free coding.
3.  [dev watch]   - Ambient agent monitoring for background linting.
4.  [dev bridge]  - Hybrid logic combining Gemini logic + Kimi context.
5.  [dev mock]    - Spin up generated Node.js API mocks instantly.
6.  [dev audit]   - Deep semantic security logic analysis.
7.  [dev spec]    - Generation of TDD boilerplate and implementation.
8.  [dev port]    - Zero-config framework translation (React, Vue, Hono).
9.  [dev ghost]   - Shadow branching for automated background PRs.
10. [dev query]   - Semantic codebase search beyond basic grep.
`;

export async function processCLICommand(
  input: string, 
  mode: CommandMode, 
  context: ProjectState
): Promise<string> {
  if (input.toLowerCase() === 'roadmap') {
    return ROADMAP;
  }

  const profile = PROFILES.find(p => p.id === context.activeProfile);
  
  // Feature Specializations
  let specializedPrompt = input;
  let targetMode = mode;

  switch (mode) {
    case CommandMode.FIX:
      specializedPrompt = `The following output ended in an error. Analyze the context and provide a fix: \n\n${input}`;
      break;
    case CommandMode.BRIDGE:
      specializedPrompt = `[HYBRID REASONING] Coordinate Gemini (Logic) and Kimi (Context) to solve: ${input}`;
      break;
    case CommandMode.MOCK:
      specializedPrompt = `Generate a full Node.js/Express mock server implementation for: ${input}`;
      break;
    case CommandMode.AUDIT:
      specializedPrompt = `Perform a semantic security audit on the current project context, focusing on: ${input}`;
      break;
    case CommandMode.SPEC:
      specializedPrompt = `Generate a suite of Vitest unit tests and a scaffolded implementation for: ${input}`;
      break;
    case CommandMode.PORT:
      specializedPrompt = `Translate the current project logic to the requested framework/library: ${input}`;
      break;
    case CommandMode.QUERY:
      specializedPrompt = `Semantically search the codebase for logic related to: ${input}. Provide file paths and explanations.`;
      break;
  }

  // Provider Routing
  if (profile?.provider === 'kimi') {
    return await callKimi(specializedPrompt, targetMode, context, {
      temperature: profile.temperature,
      maxTokens: profile.maxTokens,
      apiKey: context.kimiApiKey
    });
  }
  
  const modelName = [CommandMode.CODE, CommandMode.FLOW, CommandMode.AGENT, CommandMode.BRIDGE, CommandMode.AUDIT].includes(mode)
    ? 'gemini-3-pro-preview' 
    : 'gemini-3-flash-preview';

  return await callGemini(specializedPrompt, targetMode, context, {
    model: modelName,
    temperature: profile?.temperature ?? 0.7,
    maxTokens: profile?.maxTokens
  });
}

export async function generateAgentDefinition(prompt: string): Promise<Agent> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Specialized agent definition for: "${prompt}"`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          role: { type: Type.STRING },
          capabilities: { type: Type.ARRAY, items: { type: Type.STRING } },
          status: { type: Type.STRING }
        },
        required: ["id", "name", "role", "capabilities", "status"]
      }
    }
  });

  return JSON.parse(response.text);
}

export async function generateTaskGraph(goal: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Task graph for goal: "${goal}"`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            label: { type: Type.STRING },
            status: { type: Type.STRING }
          },
          required: ["id", "label", "status"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text);
  } catch (e) {
    return [];
  }
}
