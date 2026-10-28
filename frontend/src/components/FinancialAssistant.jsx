import React, { useEffect, useRef, useState } from 'react';
import { BrainCircuit, RotateCcw, Send, Sparkles } from 'lucide-react';
import { analyticsAPI } from '../api';
import MoneySackLoader from './MoneySackLoader';
import MarkdownMessage from './MarkdownMessage';

const SUGGESTIONS = [
  'Where did most of my money go this year?',
  'How are my budgets doing?',
  'What bills are coming up next?',
  'Summarize my trip spending.',
  'Suggest practical ways I could save money.',
];

export default function FinancialAssistant() {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => bottomRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), [messages, loading]);

  const sendMessage = async (event, suggestedText) => {
    event?.preventDefault();
    const question = (suggestedText ?? draft).trim();
    if (!question || loading) return;
    const priorMessages = messages.slice(-10);
    setMessages((current) => [...current, { role: 'user', content: question }]);
    setDraft('');
    setError('');
    setLoading(true);
    try {
      const response = await analyticsAPI.chat(question, priorMessages);
      setMessages((current) => [...current, { role: 'assistant', content: response.data.reply }]);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not reach AI analytics. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="glass-card overflow-hidden" aria-labelledby="financial-assistant-title">
      <div className="border-b border-slate-200/70 px-5 py-4 sm:px-6">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><BrainCircuit className="h-5 w-5"/></span>
          <div className="min-w-0 flex-1">
            <h2 id="financial-assistant-title" className="font-bold text-slate-900">Ask about your money</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">Get answers from your transactions, budgets, bills, goals, investments, and trips.</p>
          </div>
          {messages.length > 0 && <button type="button" onClick={() => { setMessages([]); setError(''); }} className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold" title="Clear chat"><RotateCcw className="h-3.5 w-3.5"/><span className="hidden sm:inline">Clear</span></button>}
        </div>
      </div>

      <div className="max-h-[420px] min-h-36 space-y-4 overflow-y-auto px-5 py-5 sm:px-6" aria-live="polite">
        {messages.length === 0 && <div className="py-1">
          <p className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-700"><Sparkles className="h-4 w-4 text-emerald-600"/>Try a question</p>
          <div className="flex flex-wrap gap-2">{SUGGESTIONS.map((suggestion) => <button key={suggestion} type="button" disabled={loading} onClick={(event) => sendMessage(event, suggestion)} className="rounded-full border border-slate-200 px-3 py-2 text-left text-xs text-slate-600 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50">{suggestion}</button>)}</div>
        </div>}
        {messages.map((message, index) => <div key={`${index}-${message.role}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
          <div className={`max-w-[95%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${message.role === 'user' ? 'bg-emerald-600 text-white whitespace-pre-wrap' : 'bg-slate-100 text-slate-800'}`}>{message.role === 'assistant' ? <MarkdownMessage content={message.content}/> : message.content}</div>
        </div>)}
        {loading && <div className="flex justify-start"><div className="rounded-2xl bg-slate-100 px-3"><MoneySackLoader variant="inline" label="Thinking" detail="" /></div></div>}
        {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</p>}
        <div ref={bottomRef}/>
      </div>

      <form onSubmit={sendMessage} className="border-t border-slate-200/70 p-4 sm:px-6">
        <div className="flex items-end gap-2">
          <label htmlFor="financial-question" className="sr-only">Ask a question about your finances</label>
          <textarea id="financial-question" rows={1} maxLength={2000} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) sendMessage(event); }} placeholder="Ask about your spending, budgets, or goals…" className="glass-input max-h-28 min-h-11 flex-1 resize-y rounded-xl px-3.5 py-3 text-sm" disabled={loading}/>
          <button type="submit" aria-label="Send question" disabled={loading || !draft.trim()} className="btn-primary grid h-11 w-11 shrink-0 place-items-center rounded-xl disabled:cursor-not-allowed disabled:opacity-50">{loading ? <span className="sr-only">Sending</span> : <Send className="h-4 w-4"/>}</button>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-slate-400">Your all-time summaries, up to 250 recent transactions (including notes), budgets, subscriptions, goals, investments, trip summaries, and prompts are sent to Groq. Trackey does not save this chat.</p>
      </form>
    </section>
  );
}
