import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Send, Bot, User, Paperclip, AlertCircle, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { sendMessage, getHistory, type ChatLog, type SourceCitation } from '../api/chat';
import clsx from 'clsx';

interface ChatInterfaceProps {
    sessionId: string | null;
    onSessionCreated: (sessionId: string) => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ sessionId, onSessionCreated }) => {
    const { t, i18n } = useTranslation();
    const [messages, setMessages] = useState<ChatLog[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const isRtl = i18n.dir() === 'rtl';
    const [expandedCitations, setExpandedCitations] = useState<Set<string>>(new Set());

    const toggleCitation = (id: string) => {
        setExpandedCitations((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    // Reload messages whenever the active session changes
    useEffect(() => {
        setMessages([]);
        setError(null);
        if (sessionId) {
            loadHistory(sessionId);
        }
    }, [sessionId]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const loadHistory = async (sid: string) => {
        try {
            const history = await getHistory(sid);
            setMessages(history);
        } catch {
            // Silently fail — user just sees empty chat
        }
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    // Auto-resize textarea
    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setInput(e.target.value);
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px';
        }
    };

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = input.trim();
        if (!trimmed || loading) return;

        setError(null);

        // Optimistically show user message
        const tempId = `temp-${Date.now()}`;
        const userMsg: ChatLog = {
            id: tempId,
            message: trimmed,
            role: 'user',
            createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, userMsg]);
        setInput('');
        if (textareaRef.current) textareaRef.current.style.height = 'auto';
        setLoading(true);

        try {
            const response = await sendMessage(trimmed, sessionId ?? undefined);
            // First message creates a new session — tell App to track it
            if (!sessionId && response.sessionId) {
                onSessionCreated(response.sessionId);
            }
            setMessages((prev) => [...prev, response]);
        } catch (err: any) {
            const msg = err?.response?.data?.message ?? 'Something went wrong. Please try again.';
            setError(msg);
            // Remove optimistic user message on failure
            setMessages((prev) => prev.filter((m) => m.id !== tempId));
        } finally {
            setLoading(false);
        }
    };

    const suggestions = [
        'Explain UAE overtime calculation rules',
        'Requirements for a Golden Visa?',
        'Draft a non-disclosure agreement clause',
        'Rights of employees during probation',
    ];

    return (
        <div className="flex flex-col h-full w-full relative">
            {/* Background mesh */}
            <div className="absolute inset-0 bg-mesh-gradient opacity-40 pointer-events-none" />

            {/* Messages area */}
            <div className="flex-1 overflow-y-auto w-full relative z-10">
                <div className="max-w-4xl mx-auto flex flex-col w-full pb-36">

                    {/* Empty state with suggestions */}
                    {messages.length === 0 && !loading && (
                        <div className="flex flex-col items-center justify-center min-h-[65vh] text-center px-4">
                            <div className="mb-8 relative">
                                <div className="absolute inset-0 bg-amber-500 blur-[40px] opacity-20 rounded-full" />
                                <div className="relative w-24 h-24 bg-gradient-to-br from-navy-800 to-navy-950 rounded-3xl border border-white/10 shadow-2xl flex items-center justify-center transform rotate-3">
                                    <Bot size={48} className="text-amber-500" />
                                </div>
                            </div>

                            <h3 className="text-4xl font-bold mb-4 text-white tracking-tight">
                                Legal Intelligence{' '}
                                <span className="text-gradient-gold">Redefined</span>.
                            </h3>
                            <p className="max-w-xl text-slate-400 text-lg font-light leading-relaxed mb-10">
                                {t(
                                    'onboarding_welcome_desc',
                                    'Query UAE Labour Laws, Corporate Regulations, and Compliance matters in seconds.',
                                )}
                            </p>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl">
                                {suggestions.map((s, i) => (
                                    <button
                                        key={i}
                                        onClick={() => setInput(s)}
                                        className="text-left p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-amber-500/30 transition-all duration-200 group"
                                    >
                                        <span className="text-sm text-slate-300 group-hover:text-amber-100 transition-colors">
                                            {s}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Message list */}
                    {messages.map((msg) => (
                        <div
                            key={msg.id}
                            className={clsx(
                                'w-full py-7 px-4 md:px-8 border-b border-white/5 transition-colors duration-300',
                                msg.role === 'assistant' ? 'bg-navy-900/30' : 'bg-transparent hover:bg-white/[0.02]',
                            )}
                        >
                            <div className="max-w-3xl mx-auto flex gap-5 md:gap-7">
                                <div
                                    className={clsx(
                                        'w-9 h-9 rounded-lg shrink-0 flex items-center justify-center border border-white/10',
                                        msg.role === 'user'
                                            ? 'bg-slate-700'
                                            : 'bg-gradient-to-br from-navy-800 to-navy-900 relative overflow-hidden',
                                    )}
                                >
                                    {msg.role === 'user' ? (
                                        <User size={16} className="text-slate-300" />
                                    ) : (
                                        <>
                                            <div className="absolute inset-0 bg-amber-500/10" />
                                            <Bot size={16} className="text-amber-500 relative z-10" />
                                        </>
                                    )}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest mb-2">
                                        {msg.role === 'user' ? 'You' : 'Legal Assistant'}
                                    </div>
                                    <div className="text-slate-200 leading-relaxed font-light whitespace-pre-wrap break-words">
                                        {msg.message}
                                    </div>

                                    {/* Source citations — shown only for assistant messages with RAG results */}
                                    {msg.role === 'assistant' && msg.metadata?.sources && msg.metadata.sources.length > 0 && (
                                        <div className="mt-4">
                                            <button
                                                onClick={() => toggleCitation(msg.id)}
                                                className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-500/80 hover:text-amber-400 transition-colors uppercase tracking-widest"
                                            >
                                                <BookOpen size={12} />
                                                {msg.metadata.sources.length} source{msg.metadata.sources.length > 1 ? 's' : ''} cited
                                                {expandedCitations.has(msg.id) ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                            </button>

                                            {expandedCitations.has(msg.id) && (
                                                <div className="mt-2 space-y-2">
                                                    {msg.metadata.sources.map((cite: SourceCitation, i: number) => (
                                                        <div
                                                            key={i}
                                                            className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/15 text-xs"
                                                        >
                                                            <div className="font-semibold text-amber-300 mb-0.5">
                                                                {cite.title}
                                                                {cite.article ? ` — ${cite.article}` : ''}
                                                            </div>
                                                            <div className="text-slate-500 text-[10px] mb-1.5">{cite.source}</div>
                                                            <div className="text-slate-400 leading-relaxed italic line-clamp-3">
                                                                "{cite.excerpt}"
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* Typing indicator */}
                    {loading && (
                        <div className="w-full py-7 px-4 md:px-8 bg-navy-900/30 border-b border-white/5">
                            <div className="max-w-3xl mx-auto flex gap-5 md:gap-7">
                                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-navy-800 to-navy-900 border border-white/10 shrink-0 flex items-center justify-center">
                                    <Bot size={16} className="text-amber-500" />
                                </div>
                                <div className="flex items-center gap-1 h-9">
                                    <span className="w-2 h-2 bg-amber-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                    <span className="w-2 h-2 bg-amber-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                    <span className="w-2 h-2 bg-amber-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>
            </div>

            {/* Floating input */}
            <div className="absolute bottom-5 left-0 right-0 z-20 px-4">
                <div className="max-w-3xl mx-auto space-y-2">
                    {/* Error banner */}
                    {error && (
                        <div className="flex items-center gap-2 px-4 py-2 bg-red-900/40 border border-red-500/30 rounded-xl text-red-300 text-sm">
                            <AlertCircle size={15} className="shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="relative group">
                        <div className="absolute -inset-0.5 bg-gradient-to-r from-amber-500/20 to-blue-600/20 rounded-2xl blur opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition duration-700" />

                        <form
                            onSubmit={handleSend}
                            className="relative flex items-end w-full p-2 glass-input rounded-2xl shadow-2xl"
                        >
                            <button
                                type="button"
                                className="p-3 text-slate-500 hover:text-amber-400 transition-colors"
                                title="Attach file (coming soon)"
                            >
                                <Paperclip size={18} />
                            </button>

                            <textarea
                                ref={textareaRef}
                                value={input}
                                onChange={handleInputChange}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSend(e);
                                    }
                                }}
                                placeholder={t('type_message', 'Ask anything about UAE law...')}
                                className="flex-1 bg-transparent border-none focus:ring-0 text-slate-100 placeholder-slate-500 px-2 py-3 outline-none resize-none font-light text-base"
                                dir="auto"
                                rows={1}
                                style={{ minHeight: '48px', maxHeight: '200px' }}
                            />

                            <button
                                type="submit"
                                disabled={loading || !input.trim()}
                                className="p-3 m-1 bg-amber-600/90 hover:bg-amber-500 text-white rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg"
                            >
                                <Send size={17} className={clsx(isRtl && 'rotate-180')} />
                            </button>
                        </form>
                    </div>

                    <p className="text-center text-[10px] text-slate-600 uppercase tracking-wide">
                        AI-generated legal information · Always verify with a qualified lawyer
                    </p>
                </div>
            </div>
        </div>
    );
};
