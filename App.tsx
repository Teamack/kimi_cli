
import React, { useState, useEffect, useRef } from 'react';
import { CommandMode, TerminalMessage, TaskNode, ProjectState, Agent, ProviderStatus } from './types';
import { Terminal } from './components/Terminal';
import { Sidecar } from './components/Sidecar';
import { PROFILES, MOCK_FILES } from './constants';
import { processCLICommand, generateTaskGraph, generateAgentDefinition, runFullDiagnostics } from './services/aiService';

declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
  interface Window {
    webkitSpeechRecognition: any;
  }
}

const App: React.FC = () => {
  const [messages, setMessages] = useState<TerminalMessage[]>([]);
  const [input, setInput] = useState('');
  const [tasks, setTasks] = useState<TaskNode[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isApiKeySelected, setIsApiKeySelected] = useState(false);
  const [kimiApiKey, setKimiApiKey] = useState<string>(localStorage.getItem('KIMI_API_KEY') || '');
  const [providerStatuses, setProviderStatuses] = useState<ProviderStatus[]>([
    { id: 'gemini', name: 'Google Gemini', status: 'unknown', lastChecked: Date.now() },
    { id: 'kimi', name: 'Moonshot Kimi', status: 'unknown', lastChecked: Date.now() }
  ]);
  const [activeTab, setActiveTab] = useState<'tasks' | 'agents' | 'mcp' | 'context' | 'status'>('context');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isWatching, setIsWatching] = useState(true);
  const [commandHistory, setCommandHistory] = useState<string[]>(JSON.parse(localStorage.getItem('FORGE_HISTORY') || '[]'));
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [aliases, setAliases] = useState<Record<string, string>>({ 'll': 'ls -la', 'gst': 'git status' });
  
  const [project, setProject] = useState<ProjectState>({
    currentPath: 'C:\\Users\\Forge\\Projects\\forge-monorepo',
    currentBranch: 'main',
    repoName: 'forge-monorepo',
    status: 'clean',
    activeProfile: 'prod-safe',
    activeAgents: [],
    openFiles: [MOCK_FILES[0], MOCK_FILES[1]],
    history: [],
    providerStatuses: [],
    isApiKeySelected: false,
    kimiApiKey: ''
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const init = async () => {
      const selected = await window.aistudio.hasSelectedApiKey();
      setIsApiKeySelected(selected);
      addMessage({ type: 'system', content: `FORGE_KERNEL_V1.5.0_STABLE | ${selected ? 'AUTH_OK' : 'AUTH_WAITING'}` });
    };
    init();
  }, []);

  useEffect(() => {
    localStorage.setItem('FORGE_HISTORY', JSON.stringify(commandHistory));
  }, [commandHistory]);

  const addMessage = (msg: Omit<TerminalMessage, 'id' | 'timestamp'>) => {
    setMessages(prev => [...prev, {
      ...msg,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now()
    }]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const nextIndex = historyIndex + 1;
      if (nextIndex < commandHistory.length) {
        setHistoryIndex(nextIndex);
        setInput(commandHistory[nextIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIndex = historyIndex - 1;
      if (nextIndex >= 0) {
        setHistoryIndex(nextIndex);
        setInput(commandHistory[nextIndex]);
      } else {
        setHistoryIndex(-1);
        setInput('');
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const parts = input.split(' ');
      const lastPart = parts[parts.length - 1].toLowerCase();
      const matches = [...MOCK_FILES, 'ls', 'cd', 'pwd', 'cat', 'help', 'dev', 'clear', 'exit', 'top', 'man']
        .filter(f => f.toLowerCase().startsWith(lastPart));
      
      if (matches.length === 1) {
        parts[parts.length - 1] = matches[0];
        setInput(parts.join(' '));
      } else if (matches.length > 1) {
        addMessage({ type: 'system', content: matches.join('  ') });
      }
    }
  };

  const handleCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;

    let rawInput = input.trim();
    setInput('');
    setHistoryIndex(-1);
    setCommandHistory(prev => [rawInput, ...prev.filter(c => c !== rawInput)].slice(0, 50));
    setIsProcessing(true);

    // Alias Resolution
    if (aliases[rawInput]) {
      addMessage({ type: 'system', content: `Alias expansion: ${rawInput} -> ${aliases[rawInput]}` });
      rawInput = aliases[rawInput];
    }

    const parts = rawInput.split(' ');
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    // 1. Pipe Simulation logic (| grep)
    const pipeIndex = parts.indexOf('|');
    let pipeFilter = '';
    if (pipeIndex !== -1) {
      if (parts[pipeIndex + 1] === 'grep') {
        pipeFilter = parts[pipeIndex + 2];
      }
    }

    const processOutput = (text: string) => {
      if (pipeFilter) {
        const lines = text.split('\n');
        return lines.filter(l => l.toLowerCase().includes(pipeFilter.toLowerCase())).join('\n') || '-- No matches found --';
      }
      return text;
    };

    // --- Common Features & Commands ---
    if (cmd === 'ls') {
      addMessage({ type: 'input', content: rawInput });
      const files = MOCK_FILES.join('\n');
      addMessage({ type: 'output', content: processOutput(files) });
    } else if (cmd === 'cd') {
      addMessage({ type: 'input', content: rawInput });
      const newPath = args[0] === '..' ? project.currentPath.split('\\').slice(0,-1).join('\\') : `${project.currentPath}\\${args[0] || ''}`;
      setProject({ ...project, currentPath: newPath });
      addMessage({ type: 'system', content: `PWD: ${newPath}` });
    } else if (cmd === 'pwd') {
      addMessage({ type: 'input', content: rawInput });
      addMessage({ type: 'output', content: project.currentPath });
    } else if (cmd === 'top') {
      addMessage({ type: 'input', content: rawInput });
      addMessage({ type: 'output', content: `PID  AGENT       %CPU  MEM   TIME\n101  Watcher     0.2   12MB  04:12\n205  Gemini_L    1.5   140MB 00:30\n304  Kimi_V1     0.0   200MB 00:01` });
    } else if (cmd === 'man') {
      addMessage({ type: 'input', content: rawInput });
      addMessage({ type: 'output', content: `NAME: ${args[0] || 'forge'}\nDESCRIPTION: Specialized kernel utility for AI orchestration.\nUSAGE: dev [mode] [prompt]` });
    } else if (cmd === 'grep') {
      addMessage({ type: 'input', content: rawInput });
      const search = args[0];
      const matches = MOCK_FILES.filter(f => f.includes(search));
      addMessage({ type: 'output', content: matches.length ? matches.join('\n') : 'No files match pattern.' });
    } else if (cmd === 'sudo') {
      addMessage({ type: 'input', content: rawInput });
      addMessage({ type: 'error', content: 'Forge_Operator is not in the sudoers file. This incident will be reported to Gemini.' });
    } else if (cmd === 'exit') {
      window.location.reload();
    } else if (cmd === 'clear' || cmd === 'cls') {
      setMessages([]);
    } else if (cmd === 'alias') {
      addMessage({ type: 'input', content: rawInput });
      if (args.length >= 2) {
        const [key, ...val] = args;
        setAliases(prev => ({ ...prev, [key]: val.join(' ') }));
        addMessage({ type: 'success', content: `Alias registered: ${key}` });
      } else {
        addMessage({ type: 'output', content: Object.entries(aliases).map(([k,v]) => `${k}='${v}'`).join('\n') });
      }
    } else if (rawInput.startsWith('dev')) {
      // AI Processing (same as before)
      addMessage({ type: 'input', content: rawInput });
      const mode = (parts[1] as CommandMode) || CommandMode.AI;
      const actualInput = parts.slice(2).join(' ') || parts.slice(1).join(' ');
      const response = await processCLICommand(actualInput, mode, { ...project, kimiApiKey });
      addMessage({ type: 'output', content: response, mode });
    } else {
      addMessage({ type: 'input', content: rawInput });
      addMessage({ type: 'error', content: `'${cmd}' is not recognized as an internal or external command.` });
    }

    setIsProcessing(false);
  };

  const handleConnectApi = async () => {
    await window.aistudio.openSelectKey();
    setIsApiKeySelected(true);
  };

  const handleUpdateKimiKey = (key: string) => {
    setKimiApiKey(key);
    if (key) localStorage.setItem('KIMI_API_KEY', key);
    else localStorage.removeItem('KIMI_API_KEY');
  };

  return (
    <div className="flex flex-col h-full w-full select-none">
      {/* Title Bar */}
      <div className="h-10 bg-black/60 flex items-center justify-between px-4 border-b border-zinc-800 shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5 mr-2">
            <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/40"></div>
            <div className="w-3 h-3 rounded-full bg-amber-500/20 border border-amber-500/40"></div>
            <div className="w-3 h-3 rounded-full bg-emerald-500/20 border border-emerald-500/40"></div>
          </div>
          <span className="text-zinc-500 text-[10px] font-mono font-bold tracking-widest">FORGE_TERMINAL // STABLE_BUILD_2025</span>
        </div>
        <div className="text-[10px] font-mono text-zinc-600">{project.currentPath}</div>
      </div>

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 flex flex-col min-w-0 bg-[#0c0c0c]">
          <Terminal messages={messages} currentPath={project.currentPath} />
          <form 
            onSubmit={handleCommand}
            className="px-6 py-4 bg-black/20 border-t border-zinc-900 flex items-center gap-4"
          >
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-emerald-500 font-bold font-mono text-sm">λ</span>
              <span className="text-zinc-700 font-mono text-xs italic">{project.currentBranch}</span>
              <span className="text-blue-500 font-mono text-sm">❯</span>
            </div>
            <input 
              ref={inputRef}
              autoFocus
              onKeyDown={handleKeyDown}
              className="flex-1 bg-transparent border-none outline-none font-mono text-zinc-200 placeholder:text-zinc-800 text-sm caret-blue-500"
              placeholder={isProcessing ? "EXEC_SYSCALL..." : "Enter command (Try 'help', 'ls', 'top' or 'dev roadmap')"}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isProcessing}
            />
          </form>
        </div>

        <Sidecar 
          tasks={tasks} 
          agents={agents}
          providerStatuses={providerStatuses}
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          currentProfile={PROFILES.find(p => p.id === project.activeProfile)}
          isApiKeySelected={isApiKeySelected}
          onConnectApi={handleConnectApi}
          kimiApiKey={kimiApiKey}
          onUpdateKimiKey={handleUpdateKimiKey}
        />
      </div>

      <footer className="h-8 bg-[#0a0a0a] border-t border-zinc-900 px-6 flex items-center justify-between text-[9px] font-mono text-zinc-600 uppercase tracking-tighter">
        <div className="flex gap-8 items-center">
          <div className="flex items-center gap-2">
            <span className={`w-1.5 h-1.5 rounded-full ${isApiKeySelected ? 'bg-emerald-500' : 'bg-red-500'} shadow-[0_0_8px_rgba(16,185,129,0.3)]`}></span>
            <span>GEMINI_{isApiKeySelected ? 'CONNECTED' : 'OFF'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-1.5 h-1.5 rounded-full ${kimiApiKey ? 'bg-blue-500' : 'bg-zinc-800'}`}></span>
            <span>KIMI_{kimiApiKey ? 'READY' : 'OFF'}</span>
          </div>
          <div className="hidden md:flex items-center gap-2">
            <span>MEM: 1.4GB / 32GB</span>
          </div>
        </div>
        <div className="flex gap-4">
          <span className="text-zinc-800">UTF-8</span>
          <span className="text-zinc-500 font-bold">{project.activeProfile}</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
