
export enum CommandMode {
  AI = 'ai',
  CMD = 'cmd',
  CODE = 'code',
  FLOW = 'flow',
  MCP = 'mcp',
  AGENT = 'agent',
  EXPLAIN = 'explain',
  HEALTH = 'health',
  PING = 'ping',
  AUTH = 'auth',
  FIX = 'fix',
  VOICE = 'voice',
  WATCH = 'watch',
  BRIDGE = 'bridge',
  MOCK = 'mock',
  AUDIT = 'audit',
  SPEC = 'spec',
  PORT = 'port',
  GHOST = 'ghost',
  QUERY = 'query'
}

export interface TerminalMessage {
  id: string;
  type: 'input' | 'output' | 'system' | 'error' | 'tool' | 'agent' | 'success';
  content: string;
  mode?: CommandMode;
  timestamp: number;
  metadata?: any;
}

export interface TaskNode {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  subtasks?: TaskNode[];
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  status: 'idle' | 'busy' | 'deployed';
  capabilities: string[];
}

export interface ProviderStatus {
  id: string;
  name: string;
  status: 'online' | 'offline' | 'degraded' | 'unknown';
  latency?: number;
  lastChecked: number;
  error?: string;
}

export interface ProjectState {
  currentPath: string;
  currentBranch: string;
  repoName: string;
  status: 'clean' | 'modified';
  activeProfile: string;
  activeAgents: Agent[];
  openFiles: string[];
  history: { role: 'user' | 'assistant', text: string }[];
  providerStatuses: ProviderStatus[];
  isApiKeySelected: boolean;
  kimiApiKey?: string;
}

export interface ToolManifest {
  name: string;
  description: string;
  category: string;
}
