import React, { useEffect, useRef, useState } from 'react';
import { Send, Loader2, ShieldAlert, Sprout, RefreshCw, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, ApiError } from '../lib/api';
import {
  loadChatMessagesFromFirestore,
  loadCustomGuidesFromFirestore,
  saveChatMessageToFirestore,
} from '../lib/firestoreStore';
import {
  ALL_WASTE_CATEGORIES,
  WASTE_CATEGORY_META,
  type ChatMessage,
  type DisposalGuide,
  type WasteCategory,
} from '../types/eco';

export const AssistantView: React.FC = () => {
  const {
    language,
    t,
    user,
    status,
    pendingGuideCategory,
    setPendingGuideCategory,
    pendingAssistantTab,
    setPendingAssistantTab,
    pendingChatPrompt,
    setPendingChatPrompt,
  } = useApp();

  const [tab, setTab] = useState<'guides' | 'chat'>(pendingAssistantTab);
  const [guides, setGuides] = useState<DisposalGuide[]>([]);
  const [guidesLoading, setGuidesLoading] = useState(true);
  const [selectedCat, setSelectedCat] = useState<Exclude<WasteCategory, 'unknown'>>(
    pendingGuideCategory || 'plastic'
  );

  // Chatbot state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTab(pendingAssistantTab);
  }, [pendingAssistantTab]);

  useEffect(() => {
    if (pendingGuideCategory) {
      setSelectedCat(pendingGuideCategory);
      setPendingGuideCategory(null);
    }
  }, [pendingGuideCategory, setPendingGuideCategory]);

  useEffect(() => {
    let active = true;
    setGuidesLoading(true);
    Promise.all([
      apiRequest<{ guides: DisposalGuide[] }>('/api/guides'),
      loadCustomGuidesFromFirestore().catch(() => [] as DisposalGuide[]),
    ])
      .then(([res, customGuides]) => {
        if (!active) return;
        const customMap = new Map(customGuides.map((g) => [g.category, g]));
        const merged = res.guides.map((ref) => customMap.get(ref.category) || ref);
        setGuides(merged);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setGuidesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setMessages([]);
      return;
    }
    let active = true;
    loadChatMessagesFromFirestore(user.id)
      .then((history) => {
        if (active && history.length > 0) setMessages(history);
      })
      .catch((err) => {
        console.error('Could not load chat history:', err);
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;
    setChatError('');
    setInput('');

    const userMsg: ChatMessage = {
      id: `local-u-${Date.now()}`,
      role: 'user',
      content: text,
      language,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setSending(true);

    try {
      const res = await apiRequest<{ reply: string }>('/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: text,
          language,
          sessionId: user?.id || 'guest',
          history: nextHistory.slice(-12).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `local-a-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          language,
          createdAt: new Date().toISOString(),
        },
      ]);
      if (user) {
        Promise.all([
          saveChatMessageToFirestore(user.id, 'user', text, language),
          saveChatMessageToFirestore(user.id, 'assistant', res.reply, language),
        ]).catch((saveErr) => {
          console.error('Could not save chat messages:', saveErr);
        });
      }
    } catch (err) {
      setChatError(err instanceof ApiError ? err.message : 'Unable to reach EcoBot right now.');
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (pendingChatPrompt) {
      setTab('chat');
      setPendingAssistantTab('chat');
      const prompt = pendingChatPrompt;
      setPendingChatPrompt(null);
      sendMessage(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingChatPrompt]);

  const activeGuide = guides.find((g) => g.category === selectedCat) || guides[0];
  const isHazardGuide =
    activeGuide &&
    (activeGuide.category === 'batteries' ||
      activeGuide.category === 'medical_waste' ||
      activeGuide.category === 'hazardous_waste' ||
      activeGuide.category === 'electronic_waste');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-settle">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#132217]">
            {t.assistant.title}
          </h1>
          <p className="mt-2 text-base text-[#4B5D50] leading-relaxed">{t.assistant.subtitle}</p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#DCE4D9] rounded-xl self-start">
          <button
            type="button"
            onClick={() => {
              setTab('guides');
              setPendingAssistantTab('guides');
            }}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'guides' ? 'bg-[#1B6B46] text-white' : 'text-[#4B5D50] hover:text-[#132217]'
            }`}
          >
            {t.assistant.guidesTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('chat');
              setPendingAssistantTab('chat');
            }}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'chat' ? 'bg-[#1B6B46] text-white' : 'text-[#4B5D50] hover:text-[#132217]'
            }`}
          >
            {t.assistant.chatTab}
          </button>
        </div>
      </div>

      {tab === 'guides' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Category selector list */}
          <aside className="lg:col-span-4 bg-white border border-[#DCE4D9] rounded-2xl p-3">
            <div className="space-y-1">
              {ALL_WASTE_CATEGORIES.map((cat) => {
                const active = selectedCat === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCat(cat)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#E8F2EC] text-[#1B6B46] font-semibold'
                        : 'text-[#132217] hover:bg-[#F6F8F5]'
                    }`}
                  >
                    <span>{WASTE_CATEGORY_META[cat].label}</span>
                    <span className="text-xs text-[#4B5D50]">
                      {cat === 'batteries' || cat === 'medical_waste' || cat === 'hazardous_waste'
                        ? 'Hazard'
                        : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Guide content */}
          <div className="lg:col-span-8 bg-white border border-[#DCE4D9] rounded-2xl p-6 sm:p-8">
            {guidesLoading || !activeGuide ? (
              <div className="py-12 text-center text-[#4B5D50] text-sm">Loading disposal guide...</div>
            ) : (
              <div className="space-y-6">
                <div className="pb-5 border-b border-[#DCE4D9]">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5D50]">
                    <span>{WASTE_CATEGORY_META[activeGuide.category]?.label}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeGuide.binColor}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {activeGuide.source === 'database' ? t.assistant.verifiedTag : t.assistant.referenceTag}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#132217]">
                    {activeGuide.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#4B5D50]">
                    {t.assistant.binLabel}: <span className="font-semibold text-[#132217]">{activeGuide.binType}</span>
                  </p>
                </div>

                {activeGuide.safetyPrecautions.length > 0 && (
                  <div
                    className={`p-4 sm:p-5 rounded-xl border ${
                      isHazardGuide
                        ? 'bg-[#FDF6F6] border-[#F1D5D5] text-[#7F1D1D]'
                        : 'bg-[#F6F8F5] border-[#DCE4D9] text-[#132217]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <ShieldAlert className={`w-4 h-4 ${isHazardGuide ? 'text-[#B91C1C]' : 'text-[#4B5D50]'}`} />
                      {t.assistant.safetyLabel}
                    </div>
                    <ul className="mt-2 space-y-1.5 text-sm leading-relaxed list-disc pl-5">
                      {activeGuide.safetyPrecautions.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h3 className="font-display text-lg font-semibold text-[#132217]">
                    {t.assistant.instructionsLabel}
                  </h3>
                  <ol className="mt-2.5 space-y-2 text-sm text-[#4B5D50] leading-relaxed list-decimal pl-5">
                    {activeGuide.instructions.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-[#DCE4D9]">
                  {activeGuide.reuseIdeas.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 font-display text-base font-semibold text-[#132217]">
                        <RefreshCw className="w-4 h-4 text-[#1B6B46]" />
                        {t.assistant.reuseLabel}
                      </div>
                      <ul className="mt-2 space-y-1.5 text-sm text-[#4B5D50] list-disc pl-5">
                        {activeGuide.reuseIdeas.map((idea, idx) => (
                          <li key={idx}>{idea}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2 font-display text-base font-semibold text-[#132217]">
                      <Sprout className="w-4 h-4 text-[#1B6B46]" />
                      {t.assistant.compostLabel}
                    </div>
                    <p className="mt-2 text-sm text-[#4B5D50] leading-relaxed">
                      {activeGuide.compostingTips}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Interactive EcoBot AI Chatbot */
        <div className="bg-white border border-[#DCE4D9] rounded-2xl overflow-hidden flex flex-col min-h-[540px] max-h-[70vh]">
          {!status.geminiConfigured && (
            <div className="m-4 mb-0 flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>{t.setup.geminiBody}</span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {messages.length === 0 ? (
              <div className="py-10 text-center max-w-xl mx-auto">
                <h2 className="font-display text-2xl font-bold text-[#132217]">
                  {t.assistant.chatEmptyTitle}
                </h2>
                <p className="mt-2 text-sm text-[#4B5D50] leading-relaxed">
                  {t.assistant.chatEmptySubtitle}
                </p>
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  {t.assistant.quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="p-3.5 text-sm text-[#132217] bg-[#F6F8F5] border border-[#DCE4D9] rounded-xl hover:border-[#1B6B46] hover:bg-[#E8F2EC]/50 transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-[#1B6B46] text-white'
                        : 'bg-[#F6F8F5] border border-[#DCE4D9] text-[#132217]'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#F6F8F5] border border-[#DCE4D9] text-sm text-[#4B5D50]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#1B6B46]" />
                  EcoBot is thinking...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {chatError && (
            <div className="mx-5 mb-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">
              {chatError}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-4 border-t border-[#DCE4D9] bg-[#F6F8F5] flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.assistant.chatPlaceholder}
              maxLength={1200}
              disabled={!status.geminiConfigured}
              className="flex-1 px-4 py-2.5 text-sm bg-white border border-[#DCE4D9] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1B6B46]/30 focus:border-[#1B6B46] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || !input.trim() || !status.geminiConfigured}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1B6B46] rounded-xl hover:bg-[#145336] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              {t.assistant.sendBtn}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
