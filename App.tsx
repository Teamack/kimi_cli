
import React, { useState, useEffect, useRef } from 'react';
import { CommandMode, TerminalMessage, TaskNode, ProjectState, Agent, ProviderStatus, Tab, ForgeTheme } from './types';
import { Terminal } from './components/Terminal';
import { Sidecar } from './components/Sidecar';
import { PROFILES, MOCK_FILES } from './constants';
import { processCLICommand, generateTaskGraph, generateAgentDefinition, runFullDiagnostics } from './services/aiService';

const DEFAULT_THEME: ForgeTheme = { accent: '#3b82f6', opacity: 0.7, blur: 20 };

const App: React.FC = () => {
  const [tabs, setTabs] = useState<Tab[]>([
    { id: '1', title: 'PowerShell', messages: [], currentPath: 'C:\\Users\\Forge\\Projects\\forge-monorepo', historyIndex: -1, input: '' }
  ]);
  const [activeTabId, setActiveTabId] = useState('1');
  const [theme, setTheme] = useState<ForgeTheme>(DEFAULT_THEME);
  const [editingFile, setEditingFile] = useState<{ name: string, content: string } | null>(null);
  const [suggestion, setSuggestion] = useState('');
  
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isApiKeySelected, setIsApiKeySelected] = useState(false);
  const [kimiApiKey, setKimiApiKey] = useState<string>(localStorage.getItem('KIMI_API_KEY') || '');
  const [providerStatuses, setProviderStatuses] = useState<ProviderStatus[]>([
    { id: 'gemini', name: 'Google Gemini', status: 'unknown', lastChecked: Date.now() },
    { id: 'kimi', name: 'Moonshot Kimi', status: 'unknown', lastChecked: Date.now() }
  ]);
  const [activeTabPanel, setActiveTabPanel] = useState<'tasks' | 'agents' | 'mcp' | 'context' | 'status'>('context');
  const [isProcessing, setIsProcessing] = useState(false);
  const [aliases, setAliases] = useState<Record<string, string>>({ 
    'll': 'ls -la', 
    'gst': 'git status',
    'deploy': 'npm run build && git push origin main'
  });

  const activeTab = tabs.find(t => t.id === activeTabId)!;
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const init = async () => {
      const selected = await window.aistudio.hasSelectedApiKey();
      setIsApiKeySelected(selected);
      addMessage({ type: 'system', content: `FORGE_KERNEL_ULTIMATE_INIT | ${selected ? 'AUTH_OK' : 'AUTH_WAITING'}` });
    };
    init();
  }, []);

  const addMessage = (msg: Omit<TerminalMessage, 'id' | 'timestamp'>) => {
    setTabs(prev => prev.map(t => t.id === activeTabId ? {
      ...t,
      messages: [...t.messages, { ...msg, id: Math.random().toString(36).substr(2, 9), timestamp: Date.now() }]
    } : t));
  };

  const updateProgress = (messageId: string, progress: number) => {
    setTabs(prev => prev.map(t => t.id === activeTabId ? {
      ...t,
      messages: t.messages.map(m => m.id === messageId ? { ...m, metadata: { progress } } : m)
    } : t));
  };

  const handleInputChange = (val: string) => {
    setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, input: val } : t));
    
    // Autosuggestion logic (Feature #3)
    if (!val) {
      setSuggestion('');
      return;
    }
    const history = JSON.parse(localStorage.getItem('FORGE_HISTORY') || '[]');
    const match = history.find((c: string) => c.startsWith(val) && c !== val);
    setSuggestion(match || '');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const history = JSON.parse(localStorage.getItem('FORGE_HISTORY') || '[]');
      const nextIndex = activeTab.historyIndex + 1;
      if (nextIndex < history.length) {
        setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, historyIndex: nextIndex, input: history[nextIndex] } : t));
      }
    } else if (e.key === 'ArrowRight' && suggestion) {
      // Accept suggestion
      setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, input: suggestion } : t));
      setSuggestion('');
    } else if (e.key === 'Tab') {
      e.preventDefault();
      // Argument-level completion (Feature #8)
      const parts = activeTab.input.split(' ');
      const last = parts[parts.length - 1].toLowerCase();
      let options = [...MOCK_FILES, 'ls', 'cd', 'git', 'npm', 'dev', 'curl', 'top', 'edit'];
      
      // Contextual flags
      if (parts[0] === 'git') options = [...options, 'status', 'commit', 'push', 'pull', 'graph', 'checkout'];
      if (parts[0] === 'npm') options = [...options, 'install', 'run', 'test', 'start'];
      
      const matches = options.filter(o => o.toLowerCase().startsWith(last));
      if (matches.length === 1) {
        parts[parts.length - 1] = matches[0];
        setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, input: parts.join(' ') } : t));
      }
    }
  };

  const handleCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    const inputCmd = activeTab.input.trim();
    if (!inputCmd || isProcessing) return;

    setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, input: '', historyIndex: -1 } : t));
    setSuggestion('');
    setIsProcessing(true);

    const history = JSON.parse(localStorage.getItem('FORGE_HISTORY') || '[]');
    localStorage.setItem('FORGE_HISTORY', JSON.stringify([inputCmd, ...history.filter((c: string) => c !== inputCmd)].slice(0, 50)));

    let rawInput = inputCmd;
    // Alias with Arguments (Feature #9)
    const [first, ...rest] = rawInput.split(' ');
    if (aliases[first]) {
      rawInput = aliases[first] + (rest.length ? ' ' + rest.join(' ') : '');
      addMessage({ type: 'system', content: `Expand: ${first} -> ${rawInput}` });
    }

    const parts = rawInput.split(' ');
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    if (cmd === 'ls') {
      addMessage({ type: 'input', content: rawInput });
      addMessage({ type: 'output', content: MOCK_FILES.join('  ') });
    } else if (cmd === 'edit') { // Feature #2: Interactive Editor
      addMessage({ type: 'input', content: rawInput });
      const file = args[0] || 'scratchpad.txt';
      setEditingFile({ name: file, content: `// Editing ${file}\n\nexport const Kernel = {\n  status: "active",\n  access: "granted"\n};` });
    } else if (cmd === 'git' && args[0] === 'graph') { // Feature #5: Git Graph
      addMessage({ type: 'input', content: rawInput });
      addMessage({ type: 'output', content: `* 7f2a1b (HEAD -> main) feat: added ultimate features\n| * 8c3d9e hotfix: patch security kernel\n|/  \n* 1a2b3c initial commit` });
    } else if (cmd === 'npm' && args[0] === 'install') { // Feature #4: Progress Visualization
      addMessage({ type: 'input', content: rawInput });
      const msgId = Math.random().toString(36).substr(2, 9);
      addMessage({ type: 'progress', content: 'Installing dependencies...', metadata: { progress: 0, id: msgId } });
      for (let i = 1; i <= 10; i++) {
        await new Promise(r => setTimeout(r, 200));
        updateProgress(msgId, i * 10);
      }
      addMessage({ type: 'success', content: 'Packages installed successfully.' });
    } else if (cmd === 'curl') { // Feature #6: API Debugger
      addMessage({ type: 'input', content: rawInput });
      addMessage({ type: 'tool', content: `FETCHING ${args[0]}...` });
      addMessage({ type: 'output', content: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n{ "status": "online", "message": "Forge Bridge active" }` });
    } else if (cmd === 'dev' && args[0] === 'theme') { // Feature #7: Theming Engine
      addMessage({ type: 'input', content: rawInput });
      const newAccent = args[1] || '#3b82f6';
      setTheme(prev => ({ ...prev, accent: newAccent }));
      addMessage({ type: 'success', content: `Theme updated to accent ${newAccent}` });
    } else if (cmd === 'top') { // Feature #10: Interactive Process Manager
      addMessage({ type: 'input', content: rawInput });
      addMessage({ type: 'output', content: `PID  PROCESS     CPU   MEM   USER\n1024 forge-gui   1.2%  256MB ForgeOp\n2048 gemini-inf  4.5%  1.2GB SYSTEM\n3096 kimi-bridge 0.1%  128MB SYSTEM`, mode: CommandMode.TOP });
    } else if (cmd === 'tab') { // Feature #1: Multiplexing
      const nextId = (tabs.length + 1).toString();
      setTabs([...tabs, { id: nextId, title: `Tab ${nextId}`, messages: [], currentPath: activeTab.currentPath, historyIndex: -1, input: '' }]);
      setActiveTabId(nextId);
      addMessage({ type: 'system', content: `Switched to new session ${nextId}` });
    } else if (rawInput.startsWith('dev')) {
      addMessage({ type: 'input', content: rawInput });
      const mode = (parts[1] as CommandMode) || CommandMode.AI;
      const response = await processCLICommand(parts.slice(2).join(' '), mode, { ...activeTab as any, history: [], isApiKeySelected, kimiApiKey });
      addMessage({ type: 'output', content: response, mode });
    } else if (cmd === 'clear') {
      setTabs(tabs.map(t => t.id === activeTabId ? { ...t, messages: [] } : t));
    } else {
      addMessage({ type: 'input', content: rawInput });
      addMessage({ type: 'error', content: `Unknown command: ${cmd}` });
    }

    setIsProcessing(false);
  };

  const activeProfile = PROFILES.find(p => p.id === 'prod-safe');

  return (
    <div className="flex flex-col h-full w-full" style={{ '--accent': theme.accent } as any}>
      {/* Multiplexing Tabs (Feature #1) */}
      <div className="h-10 bg-black/80 flex items-center px-2 border-b border-zinc-800 shrink-0 overflow-x-auto gap-1">
        {tabs.map(tab => (
          <div 
            key={tab.id}
            onClick={() => setActiveTabId(tab.id)}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-t-md text-[10px] font-mono cursor-pointer transition-all border-x border-t ${
              activeTabId === tab.id ? 'bg-[#0c0c0c] border-zinc-700 text-white' : 'bg-transparent border-transparent text-zinc-500 hover:bg-zinc-800/50'
            }`}
          >
            <span className={activeTabId === tab.id ? 'text-blue-500' : 'text-zinc-700'}>❯</span>
            {tab.title}
            {tabs.length > 1 && (
              <span onClick={(e) => { e.stopPropagation(); setTabs(tabs.filter(t => t.id !== tab.id)); setActiveTabId(tabs[0].id); }} className="hover:text-red-500 ml-2">×</span>
            )}
          </div>
        ))}
        <button onClick={() => setTabs([...tabs, { id: Date.now().toString(), title: `Tab ${tabs.length+1}`, messages: [], currentPath: activeTab.currentPath, historyIndex: -1, input: '' }])} className="px-3 text-zinc-600 hover:text-zinc-200 text-lg">+</button>
      </div>

      <div className="flex flex-1 min-h-0 relative">
        <div className="flex-1 flex flex-col min-w-0 bg-[#0c0c0c]">
          {/* Interactive Editor (Feature #2) */}
          {editingFile ? (
            <div className="flex-1 flex flex-col animate-in zoom-in duration-200">
              <div className="bg-zinc-900 px-4 py-2 flex justify-between items-center border-b border-zinc-800">
                <span className="text-xs font-mono text-zinc-400">EDITOR: {editingFile.name}</span>
                <button onClick={() => setEditingFile(null)} className="text-xs bg-emerald-600 hover:bg-emerald-500 px-3 py-1 rounded text-white font-bold">SAVE & CLOSE</button>
              </div>
              <textarea 
                autoFocus
                className="flex-1 bg-black p-6 font-mono text-emerald-500/90 outline-none resize-none text-sm leading-relaxed"
                value={editingFile.content}
                onChange={(e) => setEditingFile({ ...editingFile, content: e.target.value })}
              />
            </div>
          ) : (
            <>
              <Terminal messages={activeTab.messages} currentPath={activeTab.currentPath} />
              <form onSubmit={handleCommand} className="px-6 py-4 bg-black/40 border-t border-zinc-900 flex items-center gap-4 relative">
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-blue-500 font-mono text-sm">❯</span>
                </div>
                <div className="flex-1 relative">
                  {/* Autosuggestion Ghost Text (Feature #3) */}
                  {suggestion && (
                    <div className="absolute inset-0 flex items-center font-mono text-sm pointer-events-none text-zinc-700">
                      <span className="opacity-0">{activeTab.input}</span>
                      <span>{suggestion.slice(activeTab.input.length)}</span>
                    </div>
                  )}
                  <input 
                    ref={inputRef}
                    autoFocus
                    onKeyDown={handleKeyDown}
                    className="w-full bg-transparent border-none outline-none font-mono text-zinc-200 text-sm caret-blue-500 relative z-10"
                    placeholder={isProcessing ? "BUSY..." : "Enter command..."}
                    value={activeTab.input}
                    onChange={(e) => handleInputChange(e.target.value)}
                  />
                </div>
              </form>
            </>
          )}
        </div>

        <Sidecar 
          tasks={[]} 
          agents={agents}
          providerStatuses={providerStatuses}
          activeTab={activeTabPanel} 
          setActiveTab={setActiveTabPanel} 
          currentProfile={activeProfile}
          isApiKeySelected={isApiKeySelected}
          onConnectApi={() => window.aistudio.openSelectKey().then(() => setIsApiKeySelected(true))}
          kimiApiKey={kimiApiKey}
          onUpdateKimiKey={(key) => { setKimiApiKey(key); localStorage.setItem('KIMI_API_KEY', key); }}
        />
      </div>

      <footer className="h-8 bg-[#0a0a0a] border-t border-zinc-900 px-6 flex items-center justify-between text-[9px] font-mono text-zinc-600 uppercase">
        <div className="flex gap-8 items-center">
          <div className="flex items-center gap-2">
            <span className={`w-1.5 h-1.5 rounded-full ${isApiKeySelected ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
            <span>GEMINI_{isApiKeySelected ? 'ONLINE' : 'OFF'}</span>
          </div>
          <div>SESSION: {activeTabId}</div>
          <div className="text-blue-400">THEME: {theme.accent}</div>
        </div>
      </footer>
    </div>
  );
};

export default App;
