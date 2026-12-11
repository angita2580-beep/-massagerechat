import React, { useState } from 'react';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import type { AiChatMessage } from '../../types/adminAi';

interface AiCopilotDrawerProps {
  open: boolean;
  onClose: () => void;
  messages: AiChatMessage[];
  sending: boolean;
  aiConfigured: boolean | null;
  onSendMessage: (text: string) => Promise<void>;
}

const QUICK_PROMPTS = [
  'Directory ki current health aur open risks summarize karo.',
  'Pending profiles aur reports mein sabse urgent kya hai?',
  'City requests analyze karo — kaunsi high-value cities add karni chahiye?',
  'Review spam trends aur moderation tips batao.',
];

export function AiCopilotDrawer({
  open,
  onClose,
  messages,
  sending,
  aiConfigured,
  onSendMessage,
}: AiCopilotDrawerProps) {
  const [input, setInput] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setInput('');
    await onSendMessage(trimmed);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]">
      <div className="w-full max-w-md bg-[#161616] border-l border-[#2E2E2E] h-full flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-[#2B2B2B] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-[#262111] border border-[#F2B705]/40 flex items-center justify-center">
              <Bot className="w-4 h-4 text-[#F2B705]" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Admin AI Copilot</h2>
              <p className="text-[11px] text-[#9E9E9E]">
                Live directory intelligence &amp; moderation advisor
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Copilot"
            className="p-1.5 text-[#9E9E9E] hover:text-white rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 && (
            <div className="space-y-3 py-2">
              <div className="bg-[#1E1E1E] border border-[#2B2B2B] rounded-lg p-3.5 text-xs text-[#D4D4D4] leading-relaxed">
                <p className="font-semibold text-[#F2B705] flex items-center gap-1.5 mb-1">
                  <Sparkles className="w-3.5 h-3.5" /> Ready to assist
                </p>
                Ask anything about live profiles, open safety reports, spam reviews, city requests, or operations strategy in English, Hinglish, or Urdu.
              </div>
              <div className="space-y-2">
                <p className="text-[11px] font-medium text-[#8E8E8E] uppercase tracking-wider">
                  Quick Prompts
                </p>
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={sending || aiConfigured === false}
                    onClick={() => void onSendMessage(q)}
                    className="w-full text-left px-3 py-2 bg-[#1E1E1E] hover:bg-[#252525] border border-[#2E2E2E] hover:border-[#F2B705]/50 rounded text-xs text-[#E5E5E5] cursor-pointer transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-lg p-3 text-xs leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-[#262111] border border-[#F2B705]/30 text-white ml-8'
                  : 'bg-[#1F1F1F] border border-[#2E2E2E] text-[#E5E5E5] mr-6'
              }`}
            >
              <p className="text-[10px] uppercase tracking-wider font-semibold mb-1 text-[#9E9E9E]">
                {msg.role === 'user' ? 'Admin' : 'AI Copilot'}
              </p>
              {msg.text}
            </div>
          ))}

          {sending && (
            <div className="bg-[#1F1F1F] border border-[#2E2E2E] rounded-lg p-3 text-xs text-[#F2B705] mr-6">
              Analyzing live directory state...
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-4 border-t border-[#2B2B2B] flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending || aiConfigured === false}
            placeholder={
              aiConfigured === false
                ? 'Configure GEMINI_API_KEY in Secrets first...'
                : 'Ask AI Copilot or give an analysis command...'
            }
            className="flex-1 h-10 px-3 bg-[#242424] border border-[#3A3A3A] text-white placeholder:text-[#737373] rounded text-xs focus:outline-none focus:border-[#F2B705]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim() || aiConfigured === false}
            className="h-10 px-3.5 bg-[#F2B705] hover:bg-[#DDA600] disabled:opacity-50 text-[#141414] rounded text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
