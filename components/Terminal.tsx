
import React, { useEffect, useRef } from 'react';
import { TerminalMessage, CommandMode } from '../types';

interface TerminalProps {
  messages: TerminalMessage[];
  currentPath: string;
}

export const Terminal: React.FC<TerminalProps> = ({ messages, currentPath }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const renderMessage = (msg: TerminalMessage) => {
    switch (msg.type) {
      case 'input':
        return (
          <div key={msg.id} className="mb-1 font-mono flex items-center gap-2 opacity-80">
            <span className="text-blue-500/50">❯</span>
            <span className="text-white/70 text-sm">{msg.content}</span>
          </div>
        );
      case 'progress': // Feature #4: Rich Progress Visualization
        const percent = msg.metadata?.progress || 0;
        return (
          <div key={msg.id} className="mb-4 font-mono pl-6">
            <div className="text-[10px] text-zinc-500 uppercase mb-1">{msg.content}</div>
            <div className="w-64 h-2 bg-zinc-900 rounded overflow-hidden flex">
              <div 
                className="h-full bg-blue-500 transition-all duration-300 shadow-[0_0_8px_rgba(59,130,246,0.5)]" 
                style={{ width: `${percent}%` }}
              ></div>
            </div>
            <div className="text-[10px] text-blue-500/70 mt-1">{percent}% COMPLETE</div>
          </div>
        );
      case 'output':
        const isTop = msg.mode === CommandMode.TOP;
        return (
          <div key={msg.id} className={`mb-6 whitespace-pre-wrap font-mono pl-6 border-l-[1px] text-[13px] leading-relaxed py-1 ${
            isTop ? 'bg-blue-500/5 p-4 rounded-r text-blue-100/90 border-blue-500/40' :
            'border-zinc-800 text-zinc-400'
          }`}>
            {isTop && <div className="text-[9px] font-black text-blue-500 uppercase mb-3 tracking-widest animate-pulse">Live Process Monitor</div>}
            {msg.content}
          </div>
        );
      case 'system':
        return (
          <div key={msg.id} className="mb-2 font-mono text-zinc-600 text-[10px] uppercase tracking-widest border-b border-zinc-900 pb-1">
            {msg.content}
          </div>
        );
      case 'success':
        return (
          <div key={msg.id} className="mb-2 font-mono text-emerald-500/80 text-xs flex items-center gap-2">
            <span className="text-emerald-500">✔</span>
            <span>{msg.content}</span>
          </div>
        );
      case 'error':
        return (
          <div key={msg.id} className="mb-4 font-mono text-red-400 bg-red-900/5 p-4 border-l-2 border-red-500/60 rounded-r">
            <div className="text-red-500 font-black uppercase text-[10px] tracking-widest mb-1">Error</div>
            <div className="text-sm">{msg.content}</div>
          </div>
        );
      case 'tool':
        return (
          <div key={msg.id} className="mb-2 font-mono text-amber-500/80 text-[10px] flex items-center gap-3 bg-amber-500/5 px-4 py-2 rounded border border-amber-500/10">
            <span className="animate-spin text-xs">⚲</span>
            <span className="uppercase font-black tracking-tighter">{msg.content}</span>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div 
      ref={scrollRef}
      className="flex-1 overflow-y-auto px-8 py-10 space-y-4 bg-gradient-to-b from-[#0c0c0c] to-[#080808]"
    >
      {messages.length === 0 && (
        <div className="h-full flex flex-col items-center justify-center text-zinc-800 font-mono text-center">
          <div className="text-6xl mb-4 opacity-5 font-black tracking-tighter">FORGE</div>
          <p className="text-[10px] opacity-20 uppercase tracking-[0.5em]">Ultimate Kernel Loaded</p>
        </div>
      )}
      {messages.map(renderMessage)}
    </div>
  );
};
