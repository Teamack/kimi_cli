
import React from 'react';

export interface Profile {
  id: string;
  label: string;
  color: string;
  provider: 'gemini' | 'kimi' | 'none';
  capabilities: string[];
  bestFor: string;
  temperature?: number;
  maxTokens?: number;
}

export const PROFILES: Profile[] = [
  { 
    id: 'prod-safe', 
    label: '🛡️ Prod Safe', 
    color: 'emerald', 
    provider: 'gemini',
    capabilities: ['Safety Guardrails', 'Deterministic Output', 'Low Latency'],
    bestFor: 'Production maintenance and safe code edits.',
    temperature: 0.1,
    maxTokens: 2048
  },
  { 
    id: 'fast-cheap', 
    label: '⚡ Fast & Cheap', 
    color: 'amber', 
    provider: 'gemini',
    capabilities: ['Flash Processing', 'Real-time Streaming', 'Cost Optimized'],
    bestFor: 'Simple queries, documentation lookups, and quick CLI commands.',
    temperature: 0.7,
    maxTokens: 1024
  },
  { 
    id: 'expensive-brain', 
    label: '🧠 Super Brain', 
    color: 'purple', 
    provider: 'gemini',
    capabilities: ['Advanced Reasoning', 'Complex Coding', 'Multi-step Planning'],
    bestFor: 'Architecting new features, debugging deep logic, and complex refactors.',
    temperature: 0.8,
    maxTokens: 8192
  },
  { 
    id: 'kimi-v1', 
    label: '🌙 Kimi AI (Moonshot)', 
    color: 'blue', 
    provider: 'kimi',
    capabilities: ['Long Context Window', 'Multi-lingual Expert', 'Document Reasoning'],
    bestFor: 'Analyzing massive log files, long spec files, and cross-language development.',
    temperature: 0.3,
    maxTokens: 4096
  },
  { 
    id: 'offline', 
    label: '🔌 Offline', 
    color: 'gray', 
    provider: 'none',
    capabilities: ['Local Privacy', 'Zero Latency', 'No Network'],
    bestFor: 'Sensitive data handling and local script automation.'
  }
];

export const MOCK_TOOLS = [
  { name: 'git-ops', description: 'Advanced git flow management', category: 'DevOps' },
  { name: 'db-migrator', description: 'Safe SQL schema evolution', category: 'Database' },
  { name: 'sentry-logs', description: 'Fetch recent error clusters', category: 'Observability' },
  { name: 'mcp-google-search', description: 'Search grounding tool', category: 'Intelligence' }
];

export const MOCK_FILES = [
  'src/index.tsx',
  'src/App.tsx',
  'src/services/auth.ts',
  'package.json',
  'README.md',
  'infra/terraform/main.tf'
];
