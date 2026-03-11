import React, { useEffect, useState } from 'react';
import { Zap } from 'lucide-react';
import { getUsage, type UsageSummary } from '../api/subscription';
import clsx from 'clsx';

const PLAN_COLOURS: Record<string, string> = {
  free: 'text-slate-400',
  pro: 'text-amber-400',
  enterprise: 'text-emerald-400',
};

export const UsageMeter: React.FC = () => {
  const [usage, setUsage] = useState<UsageSummary | null>(null);

  useEffect(() => {
    getUsage().catch(() => null).then(data => data && setUsage(data));
  }, []);

  if (!usage) return null;

  const isUnlimited = usage.messagesLimit === -1;
  const pct = isUnlimited ? 0 : Math.min(100, (usage.messagesUsed / usage.messagesLimit) * 100);
  const isNearLimit = pct >= 80;

  return (
    <div className="px-4 py-3 bg-white/5 rounded-xl border border-white/5 space-y-2">
      {/* Plan badge */}
      <div className="flex items-center justify-between">
        <span className={clsx('text-xs font-bold uppercase tracking-widest flex items-center gap-1', PLAN_COLOURS[usage.plan])}>
          <Zap size={12} />
          {usage.planLabel} Plan
        </span>
        {!isUnlimited && (
          <span className={clsx('text-[10px] font-medium', isNearLimit ? 'text-red-400' : 'text-slate-500')}>
            {usage.messagesUsed} / {usage.messagesLimit} msgs
          </span>
        )}
        {isUnlimited && <span className="text-[10px] text-emerald-400 font-medium">Unlimited</span>}
      </div>

      {/* Progress bar */}
      {!isUnlimited && (
        <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div
            className={clsx(
              'h-full rounded-full transition-all duration-500',
              isNearLimit ? 'bg-red-500' : 'bg-amber-500',
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      {/* Upgrade prompt */}
      {usage.plan === 'free' && (
        <p className="text-[10px] text-slate-500 leading-tight">
          Upgrade to <span className="text-amber-400 font-semibold">Pro</span> for 500 msgs/mo & 20 team members.
        </p>
      )}
    </div>
  );
};
