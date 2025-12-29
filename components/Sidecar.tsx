
import React, { useState } from 'react';
import { TaskNode, Agent, ProviderStatus } from '../types';
import { MOCK_FILES, MOCK_TOOLS, Profile } from '../constants';

interface SidecarProps {
  tasks: TaskNode[];
  agents: Agent[];
  providerStatuses: ProviderStatus[];
  activeTab: 'tasks' | 'agents' | 'mcp' | 'context' | 'status';
  setActiveTab: (tab: any) => void;
  currentProfile?: Profile;
  isApiKeySelected: boolean;
  onConnectApi: () => void;
  kimiApiKey: string;
  onUpdateKimiKey: (key: string) => void;
}

export const Sidecar: React.FC<SidecarProps> = ({ 
  tasks, 
  agents, 
  providerStatuses,
  activeTab, 
  setActiveTab, 
  currentProfile,
  isApiKeySelected,
  onConnectApi,
  kimiApiKey,
  onUpdateKimiKey
}) => {
  const [tempKimiKey, setTempKimiKey] = useState(kimiApiKey);

  return (
    <div className="w-80 border-l border-zinc-800 flex flex-col bg-black/40 backdrop-blur-xl">
      <div className="grid grid-cols-5 border-b border-zinc-800">
        {(['tasks', 'agents', 'status', 'mcp', 'context'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`py-3 text-[9px] font-bold uppercase tracking-tight transition-all truncate px-1 ${
              activeTab === tab 
                ? 'text-white border-b-2 border-blue-500 bg-blue-500/10' 
                : 'text-zinc-600 hover:text-zinc-400'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
        {activeTab === 'status' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-[10px] font-mono text-zinc-500 uppercase font-bold">API Integration</h3>
            </div>
            
            {/* Gemini Section */}
            <div className={`p-4 rounded-lg border mb-4 ${isApiKeySelected ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-amber-500/5 border-amber-500/20'}`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono text-zinc-400">Google Cloud API</span>
                <span className={`px-2 py-0.5 rounded text-[8px] font-bold ${isApiKeySelected ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                  {isApiKeySelected ? 'INTEGRATED' : 'LINK_PENDING'}
                </span>
              </div>
              
              <button 
                onClick={onConnectApi}
                className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold rounded transition-colors uppercase tracking-widest shadow-lg shadow-blue-500/20"
              >
                {isApiKeySelected ? 'Re-verify API Connection' : 'Connect API Key'}
              </button>
            </div>

            {/* Kimi Section */}
            <div className={`p-4 rounded-lg border ${kimiApiKey ? 'bg-indigo-500/5 border-indigo-500/20' : 'bg-zinc-800/20 border-zinc-800'}`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono text-zinc-400">Moonshot Kimi API</span>
                <span className={`px-2 py-0.5 rounded text-[8px] font-bold ${kimiApiKey ? 'bg-indigo-500/20 text-indigo-400' : 'bg-zinc-800/40 text-zinc-600'}`}>
                  {kimiApiKey ? 'CONFIGURED' : 'NOT_SET'}
                </span>
              </div>
              
              <div className="space-y-2">
                <input 
                  type="password"
                  placeholder="Paste Kimi API Key..."
                  value={tempKimiKey}
                  onChange={(e) => setTempKimiKey(e.target.value)}
                  className="w-full bg-black/40 border border-zinc-800 rounded px-2 py-1.5 text-[10px] font-mono text-zinc-300 focus:outline-none focus:border-indigo-500"
                />
                <div className="flex gap-2">
                  <button 
                    onClick={() => onUpdateKimiKey(tempKimiKey)}
                    className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[9px] font-bold rounded transition-colors uppercase"
                  >
                    Save Key
                  </button>
                  {kimiApiKey && (
                    <button 
                      onClick={() => { setTempKimiKey(''); onUpdateKimiKey(''); }}
                      className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 text-[9px] font-bold rounded transition-colors uppercase"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-2 text-[8px] text-zinc-600 font-mono">
                Get yours at Moonshot AI Console.
              </div>
            </div>

            <div className="space-y-3 pt-4">
              <h3 className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Provider Health</h3>
              {providerStatuses.map(status => (
                <div key={status.id} className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-lg">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-bold text-zinc-100">{status.name}</span>
                    <span className={`w-2 h-2 rounded-full ${
                      status.status === 'online' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]' : 'bg-red-500'
                    }`} />
                  </div>
                  <div className="flex justify-between text-[10px] text-zinc-500 font-mono">
                    <span>Latency: {status.latency ? `${status.latency}ms` : 'N/A'}</span>
                    <span>{status.status.toUpperCase()}</span>
                  </div>
                  {status.error && status.status === 'offline' && (
                    <div className="mt-2 text-[8px] text-red-400 font-mono truncate">
                      {status.error}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="space-y-6">
            <h3 className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Process Tree</h3>
            {tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-zinc-800">
                <span className="text-4xl mb-2">⚡</span>
                <p className="text-[10px] font-mono italic">No active pipelines</p>
              </div>
            ) : (
              <div className="space-y-4 border-l border-zinc-800 ml-2">
                {tasks.map((task) => (
                  <div key={task.id} className="relative pl-6 -ml-[1px]">
                    <div className={`absolute left-0 top-1.5 w-2 h-2 rounded-full ring-4 ring-black ${
                      task.status === 'completed' ? 'bg-emerald-500' :
                      task.status === 'running' ? 'bg-blue-500 animate-pulse' :
                      'bg-zinc-700'
                    }`} />
                    <div className="text-xs font-semibold text-zinc-300">{task.label}</div>
                    <div className="text-[9px] text-zinc-600 font-mono mt-0.5">{task.status.toUpperCase()}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'agents' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Agent Registry</h3>
              <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">{agents.length} Online</span>
            </div>
            {agents.length === 0 ? (
              <p className="text-zinc-600 text-xs italic text-center py-8">No agents deployed. Use 'dev agent create' to begin.</p>
            ) : (
              <div className="space-y-3">
                {agents.map((agent) => (
                  <div key={agent.id} className="p-3 bg-zinc-900/40 border border-zinc-800 rounded-lg group">
                    <div className="flex justify-between items-start mb-2">
                      <div className="text-xs font-bold text-indigo-400">{agent.name}</div>
                      <div className={`w-1.5 h-1.5 rounded-full ${agent.status === 'busy' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                    </div>
                    <div className="text-[10px] text-zinc-500 mb-2 italic">"{agent.role}"</div>
                    <div className="flex flex-wrap gap-1">
                      {agent.capabilities.slice(0, 3).map(c => (
                        <span key={c} className="text-[8px] bg-indigo-500/10 text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-500/20">{c}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'context' && (
          <div className="space-y-4">
            <h3 className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Profile Analysis</h3>
            {currentProfile && (
              <div className="p-4 bg-zinc-900/80 rounded-xl border border-zinc-800 shadow-inner">
                <div className="text-xs font-bold text-blue-400 mb-2">{currentProfile.label}</div>
                <div className="text-[11px] text-zinc-400 leading-relaxed mb-3">
                  {currentProfile.bestFor}
                </div>
                <div className="space-y-1">
                  {currentProfile.capabilities.map(cap => (
                    <div key={cap} className="text-[9px] flex items-center gap-2 text-zinc-500">
                      <span className="text-blue-500">●</span> {cap}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <h3 className="text-[10px] font-mono text-zinc-500 uppercase font-bold pt-4">Workspace Index</h3>
            <div className="space-y-1">
              {MOCK_FILES.map(f => (
                <div key={f} className="text-[11px] font-mono text-zinc-500 hover:text-blue-400 hover:bg-white/5 p-1 px-2 rounded cursor-pointer transition-colors truncate">
                  {f.replace(/\//g, '\\')}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'mcp' && (
          <div className="space-y-6">
            <h3 className="text-[10px] font-mono text-zinc-500 uppercase font-bold">MCP Interface</h3>
            <div className="space-y-2">
              {MOCK_TOOLS.map(t => (
                <div key={t.name} className="p-3 bg-black/40 rounded border border-zinc-800/50">
                  <div className="text-xs font-bold text-zinc-300">{t.name}</div>
                  <div className="text-[10px] text-zinc-500 mt-1">{t.description}</div>
                  <div className="mt-2 text-[8px] text-zinc-600 font-mono">STATUS: CONNECTED</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
