import { useState } from 'react';
import { Loader2, Send, Sparkles, X } from 'lucide-react';

interface AICommandBarProps {
  isLoading: boolean;
  lastSummary: string | null;
  lastError: string | null;
  onSubmitPrompt: (prompt: string) => Promise<void>;
  onClearFeedback: () => void;
}

const QUICK_PROMPTS = [
  'Direct a Pixar-style scene: friendly companion robot beside a glowing lantern with 3 cinema shots in 2.39:1',
  'Create a Disney-style enchanted forest clearing with an ancient archway, crystal shrine, warm golden hour lighting, and 3 shots',
  'Set up dramatic 3-point theatrical rim lighting with subtle atmospheric fog and 50mm hero framing',
  'Make the selected hero asset LookDev brushed gold with clearcoat and smooth float animation',
];

export function AICommandBar({
  isLoading,
  lastSummary,
  lastError,
  onSubmitPrompt,
  onClearFeedback,
}: AICommandBarProps) {
  const [prompt, setPrompt] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;
    const text = prompt.trim();
    setPrompt('');
    await onSubmitPrompt(text);
  };

  return (
    <div className="bg-[#1b1c20] border-b border-[#111111] px-2.5 py-1.5 flex flex-col gap-1.5 shrink-0 z-20">
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#60a5fa] shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-[#f59e0b]" />
          <span>AI Director</span>
        </div>

        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={isLoading}
          placeholder="Describe any 3D scene, character, object, modifier, material, lighting, or animation..."
          className="flex-1 bg-[#141518] border border-[#343740] focus:border-[#4772b3] rounded px-2.5 py-1 text-[11px] text-[#f3f4f6] placeholder-[#6b7280] outline-none"
        />

        <button
          type="submit"
          disabled={isLoading || !prompt.trim()}
          className="px-3 py-1 rounded bg-[#4772b3] hover:bg-[#5784c7] disabled:opacity-45 text-white text-[11px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Send className="w-3 h-3" />
              Execute AI
            </>
          )}
        </button>
      </form>

      {/* Quick Prompt Chips & Feedback Row */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[10px] text-[#7c828d] shrink-0">Quick Prompts:</span>
          {QUICK_PROMPTS.map((q, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isLoading}
              onClick={() => onSubmitPrompt(q)}
              className="px-2 py-0.5 rounded bg-[#26282e] hover:bg-[#32353d] border border-[#353842] text-[10px] text-[#cbd5e1] truncate max-w-[230px] shrink-0"
            >
              {q}
            </button>
          ))}
        </div>

        {(lastSummary || lastError) && (
          <div
            className={`flex items-center gap-2 px-2 py-0.5 rounded text-[10px] shrink-0 ${
              lastError
                ? 'bg-[#7f1d1d]/60 border border-[#b91c1c] text-[#fecaca]'
                : 'bg-[#1e3a5f]/60 border border-[#4772b3] text-[#dbeafe]'
            }`}
          >
            <span className="max-w-md truncate">{lastError ?? lastSummary}</span>
            <button
              type="button"
              onClick={onClearFeedback}
              className="hover:text-white"
              title="Dismiss"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
