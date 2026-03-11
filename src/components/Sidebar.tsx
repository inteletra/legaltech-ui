import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, MessageSquare, LogOut, Globe, Trash2, X } from 'lucide-react';
import clsx from 'clsx';
import { getSessions, deleteSession, type ChatSession } from '../api/session';

interface SidebarProps {
    isOpen: boolean;
    toggleSidebar: () => void;
    activeSessionId: string | null;
    onSelectSession: (sessionId: string) => void;
    onNewChat: () => void;
    handleLogout: () => void;
    toggleLanguage: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
    isOpen,
    toggleSidebar,
    activeSessionId,
    onSelectSession,
    onNewChat,
    handleLogout,
    toggleLanguage,
}) => {
    const { t } = useTranslation();
    const [sessions, setSessions] = useState<ChatSession[]>([]);

    const loadSessions = async () => {
        try {
            const data = await getSessions();
            setSessions(data);
        } catch {
            // Not logged in or API error — ignore silently
        }
    };

    useEffect(() => {
        loadSessions();
    }, [activeSessionId]);

    const handleNewChat = () => {
        onNewChat();
        toggleSidebar();
    };

    const handleDelete = async (e: React.MouseEvent, sessionId: string) => {
        e.stopPropagation();
        await deleteSession(sessionId).catch(() => null);
        setSessions(prev => prev.filter(s => s.id !== sessionId));
        if (activeSessionId === sessionId) onNewChat();
    };

    const formatDate = (iso: string) => {
        const d = new Date(iso);
        const today = new Date();
        if (d.toDateString() === today.toDateString()) {
            return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    };

    return (
        <>
            {/* Mobile overlay */}
            <div
                className={clsx(
                    'fixed inset-0 bg-black/60 z-40 lg:hidden transition-opacity backdrop-blur-sm',
                    isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none',
                )}
                onClick={toggleSidebar}
            />

            {/* Sidebar panel */}
            <div
                className={clsx(
                    'fixed lg:static inset-y-0 left-0 z-50 w-72 lg:w-64 flex flex-col',
                    'transition-all duration-300 transform lg:translate-x-0 lg:m-4 lg:rounded-2xl glass-panel',
                    isOpen ? 'translate-x-0' : '-translate-x-full',
                )}
            >
                {/* Header */}
                <div className="p-4 px-5 pt-6 flex-shrink-0">
                    <div className="flex items-center justify-between mb-5">
                        <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                            <span className="w-2 h-6 bg-gradient-to-b from-amber-300 to-amber-600 rounded-full inline-block" />
                            Legal AI
                        </h1>
                        <button onClick={toggleSidebar} className="lg:hidden p-1.5 text-slate-400 hover:text-white">
                            <X size={18} />
                        </button>
                    </div>

                    <button
                        onClick={handleNewChat}
                        className="w-full group flex items-center justify-between px-4 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-700 hover:from-amber-400 hover:to-amber-600 text-white shadow-lg shadow-amber-900/20 transition-all duration-300 transform hover:-translate-y-0.5"
                    >
                        <span className="text-sm font-semibold tracking-wide">{t('new_chat', 'New Consultation')}</span>
                        <Plus size={18} className="text-white/90 group-hover:rotate-90 transition-transform duration-300" />
                    </button>
                </div>

                {/* Sessions list */}
                <div className="flex-1 overflow-y-auto px-3 py-2 custom-scrollbar space-y-1 min-h-0">
                    {sessions.length === 0 ? (
                        <p className="px-4 py-6 text-[11px] text-slate-500 text-center leading-relaxed">
                            No consultations yet.<br />Start a new chat above.
                        </p>
                    ) : (
                        <>
                            <p className="px-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 mt-1">
                                Recent
                            </p>
                            {sessions.map(session => (
                                <button
                                    key={session.id}
                                    onClick={() => { onSelectSession(session.id); toggleSidebar(); }}
                                    className={clsx(
                                        'w-full group flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-left',
                                        activeSessionId === session.id
                                            ? 'bg-amber-500/15 border border-amber-500/30'
                                            : 'hover:bg-white/5 border border-transparent',
                                    )}
                                >
                                    <MessageSquare
                                        size={15}
                                        className={clsx(
                                            'shrink-0 transition-colors',
                                            activeSessionId === session.id
                                                ? 'text-amber-400'
                                                : 'text-slate-400 group-hover:text-amber-400',
                                        )}
                                    />
                                    <div className="flex-1 min-w-0">
                                        <p className={clsx(
                                            'truncate text-sm transition-colors',
                                            activeSessionId === session.id
                                                ? 'text-amber-100'
                                                : 'text-slate-300 group-hover:text-white',
                                        )}>
                                            {session.title}
                                        </p>
                                        <p className="text-[10px] text-slate-500 mt-0.5">{formatDate(session.updatedAt)}</p>
                                    </div>
                                    <button
                                        onClick={e => handleDelete(e, session.id)}
                                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-red-400 transition-all"
                                        title="Delete"
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                </button>
                            ))}
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-white/5 space-y-1 flex-shrink-0">
                    <button
                        onClick={toggleLanguage}
                        className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors text-sm"
                    >
                        <Globe size={15} />
                        <span>{t('change_language', 'Language')}</span>
                    </button>
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg hover:bg-white/5 text-slate-400 hover:text-red-400 transition-colors text-sm"
                    >
                        <LogOut size={15} />
                        <span>{t('logout', 'Sign Out')}</span>
                    </button>
                </div>
            </div>
        </>
    );
};
