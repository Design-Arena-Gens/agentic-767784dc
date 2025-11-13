"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import MessageBubble, { type ChatMessage } from './MessageBubble';

type Session = Record<string, any> & {
  language?: 'en' | 'af';
};

type QuickReply = { label: string; payload: string };

export default function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [session, setSession] = useState<Session>({ language: 'en' });
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);
  const [isSending, setIsSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const greeting = useMemo(() => {
    const en = "Hello! I?m your digital assistant for De Jongh?s Panelbeating Centre. How can I help today? (e.g. estimate, booking, services, insurance, job update)";
    const af = "Hallo! Ek is jou digitale assistent vir De Jongh?s Paneelklop Sentrum. Hoe kan ek vandag help? (bv. kwotasie, bespreking, dienste, versekering, werkstatus)";
    return session.language === 'af' ? af : en;
  }, [session.language]);

  useEffect(() => {
    // Seed greeting if empty
    if (messages.length === 0) {
      setMessages([{ role: 'assistant', content: greeting }]);
    }
  }, [greeting]);

  const send = async (text?: string, files?: File[]) => {
    const content = (text ?? input).trim();
    if (!content && !files?.length) return;

    const userMsg: ChatMessage = { role: 'user', content: content || '[Attachment sent]' };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      let res: Response;
      if (files && files.length > 0) {
        const form = new FormData();
        form.append('messages', JSON.stringify([...messages, userMsg]));
        form.append('session', JSON.stringify(session));
        for (const f of files) form.append('files', f);
        res = await fetch('/api/agent', { method: 'POST', body: form });
      } else {
        res = await fetch('/api/agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: [...messages, userMsg], session })
        });
      }
      const data = await res.json();
      if (data?.message) {
        setMessages((prev) => [...prev, data.message]);
      }
      if (data?.session) setSession(data.session);
      if (data?.quickReplies) setQuickReplies(data.quickReplies);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Sorry, something went wrong. Please try again.' },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const onAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length) {
      await send('I have attached photos of the damage', files);
      e.target.value = '';
    }
  };

  const toggleLanguage = () => {
    const nextLang = session.language === 'af' ? 'en' : 'af';
    const msg = nextLang === 'af' ? 'Skakel taal na Afrikaans' : 'Switch language to English';
    setSession((s) => ({ ...s, language: nextLang }));
    setMessages((prev) => [...prev, { role: 'assistant', content: nextLang === 'af' ? 'Taal gestel na Afrikaans ????' : 'Language set to English ????' }]);
  };

  return (
    <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-[70vh]">
      <div className="px-4 py-3 border-b flex items-center justify-between">
        <div>
          <p className="font-semibold">Digital Assistant</p>
          <p className="text-xs text-gray-500">Friendly, professional, and honest help</p>
        </div>
        <div className="flex gap-2 items-center">
          <button
            onClick={toggleLanguage}
            className="text-xs rounded-md border px-3 py-1 hover:bg-gray-50"
            aria-label="Toggle language"
          >
            {session.language === 'af' ? 'Afrikaans' : 'English'}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((m, idx) => (
          <MessageBubble key={idx} message={m} />
        ))}
      </div>

      {quickReplies.length > 0 && (
        <div className="px-4 pb-2 flex flex-wrap gap-2">
          {quickReplies.map((qr, i) => (
            <button
              key={i}
              onClick={() => send(qr.payload)}
              className="text-xs border rounded-full px-3 py-1 hover:bg-gray-50"
            >
              {qr.label}
            </button>
          ))}
        </div>
      )}

      <div className="border-t p-3 flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={session.language === 'af' ? 'Tik jou boodskap?' : 'Type your message?'}
          className="flex-1 border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
        />
        <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={onAttachment} />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="text-sm border rounded-md px-3 py-2 hover:bg-gray-50"
        >
          {session.language === 'af' ? 'Voeg foto(s) by' : 'Attach photo(s)'}
        </button>
        <button
          onClick={() => send()}
          disabled={isSending}
          className="text-sm bg-brand text-white rounded-md px-4 py-2 disabled:opacity-70"
        >
          {isSending ? (session.language === 'af' ? 'Stuur?' : 'Sending?') : (session.language === 'af' ? 'Stuur' : 'Send')}
        </button>
      </div>

      <div className="px-4 pb-3 text-[10px] text-gray-500">
        {session.language === 'af'
          ? 'Wenke: vra vir kwotasie, bespreek inspeksie, dienste, werkstatus, versekering.'
          : 'Tips: ask for an estimate, book an inspection, services, job status, insurance.'}
      </div>
    </div>
  );
}
