import { useState, useRef, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Command, Send, Square, Wrench, Loader2, TerminalSquare, User, PanelRightClose } from 'lucide-react';
import { setCredits } from '../store/authSlice.js';
import { API_BASE_URL } from '../lib/api.js';

export default function AiChatPanel({ projectId, onFileChanged, onClose }) {
  const dispatch = useDispatch();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hi! Describe what you want to build (e.g., "Build a modern calculator in HTML, CSS, and JS" or "Scaffold a Vite React counter app"). Each generation costs 10 credits.',
      tools: [],
    },
  ]);
  const [input, setInput] = useState('');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, working]);

  const stopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setWorking(false);
  };

  const sendMessage = async (e) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || working) return;

    setError('');
    setInput('');
    const userMsg = { role: 'user', content: text };
    const historyForApi = [...messages, userMsg]
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [
      ...prev,
      userMsg,
      { role: 'assistant', content: '', tools: [] },
    ]);
    setWorking(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch(`${API_BASE_URL}/api/ai/chat`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, messages: historyForApi }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() || '';

        for (const chunk of chunks) {
          const lines = chunk.split('\n');
          let eventName = 'message';
          let dataLine = '';
          for (const line of lines) {
            if (line.startsWith('event:')) eventName = line.slice(6).trim();
            if (line.startsWith('data:')) dataLine += line.slice(5).trim();
          }
          if (!dataLine) continue;

          let payload;
          try {
            payload = JSON.parse(dataLine);
          } catch {
            continue;
          }

          if (eventName === 'credits' && typeof payload.credits === 'number') {
            dispatch(setCredits(payload.credits));
          } else if (eventName === 'text' && payload.delta) {
            setMessages((prev) => {
              const next = [...prev];
              const last = { ...next[next.length - 1] };
              last.content = (last.content || '') + payload.delta;
              next[next.length - 1] = last;
              return next;
            });
          } else if (eventName === 'tool_start') {
            setMessages((prev) => {
              const next = [...prev];
              const last = { ...next[next.length - 1] };
              const label = payload.args?.name
                ? `${payload.name}: ${payload.args.name}`
                : payload.name;
              last.tools = [...(last.tools || []), { name: payload.name, label, done: false }];
              next[next.length - 1] = last;
              return next;
            });
          } else if (eventName === 'tool_end') {
            setMessages((prev) => {
              const next = [...prev];
              const last = { ...next[next.length - 1] };
              last.tools = (last.tools || []).map((t) =>
                !t.done && t.name === payload.name ? { ...t, done: true } : t
              );
              next[next.length - 1] = last;
              return next;
            });
          } else if (eventName === 'file_changed') {
            onFileChanged?.(payload);
          } else if (eventName === 'error') {
            setError(payload.error || 'AI generation error');
          }
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Failed to connect to AI agent');
      }
    } finally {
      setWorking(false);
      abortRef.current = null;
    }
  };

  return (
    <aside className="h-full flex flex-col bg-zinc-50 dark:bg-zinc-900/90 border-l border-zinc-200 dark:border-zinc-800">
      <div className="h-9 px-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          <Command className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300" />
          Agent
        </div>
        <div className="flex items-center gap-1.5">
          {working && (
            <span className="flex items-center gap-1 text-[11px] text-indigo-400">
              <Loader2 className="w-3 h-3 animate-spin" /> Working...
            </span>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              title="Hide Agent"
              type="button"
            >
              <PanelRightClose className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-6 h-6 rounded-md bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 flex items-center justify-center shrink-0 mt-0.5">
                <TerminalSquare className="w-3.5 h-3.5" />
              </div>
            )}

            <div
              className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap break-words ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200'
              }`}
            >
              {msg.tools && msg.tools.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-2">
                  {msg.tools.map((t, ti) => (
                    <span
                      key={ti}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                        t.done
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                          : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                      }`}
                    >
                      {t.done ? (
                        <Wrench className="w-2.5 h-2.5" />
                      ) : (
                        <Loader2 className="w-2.5 h-2.5 animate-spin" />
                      )}
                      {t.label}
                    </span>
                  ))}
                </div>
              )}
              {msg.content || (working && idx === messages.length - 1 ? 'Thinking...' : '')}
            </div>

            {msg.role === 'user' && (
              <div className="w-6 h-6 rounded-md bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 flex items-center justify-center shrink-0 mt-0.5">
                <User className="w-3.5 h-3.5" />
              </div>
            )}
          </div>
        ))}

        {error && (
          <div className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
            {error}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={sendMessage}
        className="p-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shrink-0"
      >
        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Ask the agent to build or edit files..."
            className="flex-1 resize-none rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs outline-none focus:border-indigo-500 transition"
          />
          {working ? (
            <button
              type="button"
              onClick={stopGeneration}
              className="p-2 rounded-lg bg-red-600 hover:bg-red-500 text-white shrink-0"
              title="Stop"
            >
              <Square className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-40 shrink-0"
              title="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </form>
    </aside>
  );
}
