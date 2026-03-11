import api from '../lib/axios';

export interface UsageSummary {
  plan: 'free' | 'pro' | 'enterprise';
  planLabel: string;
  priceMonthly: number;
  messagesUsed: number;
  messagesLimit: number;
  maxTeamMembers: number;
  periodYear: number;
  periodMonth: number;
}

export interface Plan {
  tier: string;
  label: string;
  messages: number;
  members: number;
  price: number;
}

export const getUsage = async (): Promise<UsageSummary> => {
  const res = await api.get<UsageSummary>('/subscription/usage');
  return res.data;
};

export const getPlans = async (): Promise<Plan[]> => {
  const res = await api.get<Plan[]>('/subscription/plans');
  return res.data;
};

export const upgradePlan = async (tier: string): Promise<void> => {
  await api.patch('/subscription/upgrade', { tier });
};
