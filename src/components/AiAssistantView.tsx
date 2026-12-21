import React, { useState } from 'react';
import { Sparkles, Send, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

interface ChatMessage {
  role: 'user' | 'assistant' | 'error';
  text: string;
}

const QUICK_PROMPTS = [
  'Что требует моего внимания сегодня на основе реальных фактов?',
  'Какие функции 6AI сейчас разрешено продавать, а какие запрещено обещать?',
  'Какие поручения просрочены и кто за них отвечает?',
  'Сформируй план действий на неделю для роста продаж в Атырау без выдуманных кейсов.',
  'Какие данные нужно заполнить для подачи на гранты и конкурсы?',
];

export const AiAssistantView: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || loading) return;
    setMessages(prev => [...prev, { role: 'user', text: clean }]);
    setInput('');
    setLoading(true);
    try {
      const res = await api.askAi(clean);
      setMessages(prev => [...prev, { role: 'assistant', text: res.answer }]);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        { role: 'error', text: err?.message || 'AI-помощник временно недоступен.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 pb-8 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-500" />
          <span>AI-помощник Growth OS</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Работает на сервере строго по реальным данным, доступным вашей роли. Учебные примеры исключены из показателей.
        </p>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map(p => (
          <button
            key={p}
            type="button"
            disabled={loading}
            onClick={() => sendPrompt(p)}
            className="text-left rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 transition"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 min-h-[280px] space-y-3">
        {messages.length === 0 ? (
          <div className="h-52 flex flex-col items-center justify-center text-center text-xs text-slate-400 gap-2">
            <Sparkles className="w-7 h-7 text-emerald-500/60" />
            <span>Выберите быстрый запрос выше или задайте вопрос по вашей компании.</span>
          </div>
        ) : (
          messages.map((m, idx) => (
            <div
              key={idx}
              className={`rounded-2xl p-3.5 text-sm whitespace-pre-wrap leading-relaxed ${
                m.role === 'user'
                  ? 'bg-emerald-600 text-white ml-8 sm:ml-20'
                  : m.role === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border border-rose-400/50 text-rose-700 dark:text-rose-200 mr-4 flex items-start gap-2'
                  : 'bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-200 mr-4 sm:mr-12 border border-slate-200 dark:border-slate-800'
              }`}
            >
              {m.role === 'error' && <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
              <span>{m.text}</span>
            </div>
          ))
        )}
        {loading && (
          <div className="text-xs text-slate-400 animate-pulse">Анализирую реальные данные Growth OS...</div>
        )}
      </div>

      <form
        onSubmit={e => {
          e.preventDefault();
          void sendPrompt(input);
        }}
        className="flex gap-2"
      >
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Спросите про задачи, оплаты, функции 6AI, гранты или план роста..."
          className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-sm focus:border-emerald-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-5 py-3 text-sm font-semibold"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Отправить</span>
        </button>
      </form>
    </div>
  );
};
