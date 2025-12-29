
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
          <div key={msg.id} className="mb-1 font-mono group opacity-90 hover:opacity-100 transition-opacity">
            <div className="flex flex-wrap gap-x-2 items-center">
              <span className="text-emerald-500 font-bold text-xs">λ</span>
              <span className="text-blue-500/70 text-[10px] font-bold uppercase">{currentPath.split('\\').pop()}</span>
              <span className="text-white/80 text-sm">
                {msg.mode && msg.mode !== CommandMode.AI ? (
                  <span className="text-amber-500/80 mr-2 font-bold">[dev {msg.mode}]</span>
                ) : null}
                {msg.content}
              </span>
            </div>
          </div>
        );
      case 'output':
        return (
          <div key={msg.id} className={`mb-6 whitespace-pre-wrap font-mono pl-6 border-l-[1px] text-[13px] leading-relaxed py-1 transition-all animate-in fade-in slide-in-from-left-2 duration-300 ${
            msg.mode === CommandMode.AUDIT ? 'border-red-500/40 text-red-100/90 bg-red-500/5 p-4 rounded-r' :
            msg.mode === CommandMode.SPEC ? 'border-emerald-500/40 text-emerald-50/90 bg-emerald-500/5 p-4 rounded-r' :
            msg.mode === CommandMode.PORT ? 'border-blue-500/40 text-blue-50/90 bg-blue-500/5 p-4 rounded-r' :
            'border-zinc-800/60 text-zinc-400'
          }`}>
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
          <div key={msg.id} className="mb-2 font-mono text-emerald-500/80 text-xs flex items-center gap-2 italic">
            <span className="text-emerald-500">✔</span>
            <span>{msg.content}</span>
          </div>
        );
      case 'agent':
        return (
          <div key={msg.id} className="mb-4 bg-indigo-950/10 border-l-2 border-indigo-500/30 p-4 rounded-r font-mono">
            <div className="text-indigo-400 text-[9px] font-black mb-1 uppercase tracking-[0.2em] flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
              </span>
              Process Intercept
            </div>
            <div className="text-zinc-300/90 text-xs leading-relaxed italic">"{msg.content}"</div>
          </div>
        );
      case 'error':
        return (
          <div key={msg.id} className="mb-4 font-mono text-red-200/90 bg-red-900/10 p-4 border-l-2 border-red-500/60 rounded-r">
            <div className="text-red-500 font-black uppercase text-[10px] tracking-widest mb-2">Error Encountered</div>
            <div className="text-sm font-medium">{msg.content}</div>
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
      className="flex-1 overflow-y-auto px-8 py-10 space-y-4 scroll-smooth bg-gradient-to-b from-[#0c0c0c] to-[#080808]"
    >
      {messages.length === 0 && (
        <div className="h-full flex flex-col items-center justify-center text-zinc-800 font-mono text-center">
          <div className="text-6xl mb-4 opacity-5 font-black tracking-tighter">FORGE</div>
          <p className="text-[10px] opacity-20 uppercase tracking-[0.5em]">System Core Loading...</p>
        </div>
      )}
      {messages.map(renderMessage)}
    </div>
  );
};
