import api from '../lib/axios';

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export const getSessions = async (): Promise<ChatSession[]> => {
  const res = await api.get<ChatSession[]>('/chat/sessions');
  return res.data;
};

export const createSession = async (title?: string): Promise<ChatSession> => {
  const res = await api.post<ChatSession>('/chat/sessions', { title });
  return res.data;
};

export const deleteSession = async (sessionId: string): Promise<void> => {
  await api.delete(`/chat/sessions/${sessionId}`);
};
