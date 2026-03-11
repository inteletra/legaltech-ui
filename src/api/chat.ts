import api from '../lib/axios';

export interface SourceCitation {
    title: string;
    source: string;
    category: string;
    article?: string;
    excerpt: string;
}

export interface ChatLog {
    id: string;
    message: string;
    role: 'user' | 'assistant' | 'system';
    createdAt: string;
    sessionId?: string;
    metadata?: {
        sources?: SourceCitation[];
    };
}

export const sendMessage = async (message: string, sessionId?: string) => {
    const response = await api.post<ChatLog>('/chat', { message, sessionId });
    return response.data;
};

export const getHistory = async (sessionId?: string) => {
    const response = await api.get<ChatLog[]>('/chat/history', {
        params: sessionId ? { sessionId } : {},
    });
    return response.data;
};

