import React from 'react';
import { ArrowDownRight, ArrowUpRight, Wallet } from 'lucide-react';
import { formatCurrency } from '../utils/currency';

export default function MetricCards({ analytics, loading, period = 'year' }) {
  const periodLabel = { week: 'This week', month: 'This month', year: 'This year' }[period] || 'This year';
  const income = Number(analytics?.total_income || 0);
  const spending = Number(analytics?.total_spent || 0);
  const cards = [
    {
      title: 'Money in',
      value: formatCurrency(income),
      subtitle: `${periodLabel} · income recorded`,
      icon: ArrowDownRight,
      iconBg: 'bg-emerald-50 text-emerald-700',
    },
    {
      title: 'Money out',
      value: formatCurrency(spending),
      subtitle: `${periodLabel} · spending recorded`,
      icon: ArrowUpRight,
      iconBg: 'bg-rose-50 text-rose-600',
    },
    {
      title: 'Net this period',
      value: formatCurrency(income - spending),
      subtitle: `${periodLabel} · income minus spending`,
      icon: Wallet,
      iconBg: 'bg-amber-50 text-amber-700',
    },
  ];

  const staggerClasses = ['stagger-1', 'stagger-2', 'stagger-3'];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 my-7">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className={`glass-card-interactive p-5 sm:p-6 min-h-32 reveal-on-scroll ${staggerClasses[idx]} relative overflow-hidden cursor-default`}
          >
            <div className="relative z-10 flex items-center justify-between">
              <div className="min-w-0 pr-3">
                <p className="text-xs font-medium text-slate-500 mb-3">
                  {card.title}
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight break-words">
                  {loading ? (
                    <span className="inline-block w-24 h-7 bg-slate-200/70 backdrop-blur-sm animate-pulse rounded-xl"></span>
                  ) : (
                    card.value
                  )}
                </h3>
                <p className="text-sm text-slate-600 mt-2 font-medium leading-relaxed">
                  {loading ? (
                    <span className="inline-block w-28 h-3.5 bg-slate-200/70 backdrop-blur-sm animate-pulse rounded-lg"></span>
                  ) : (
                    card.subtitle
                  )}
                </p>
              </div>

              <div
                className={`shrink-0 p-3 rounded-xl ${card.iconBg}`}
              >
                <Icon className="w-5 h-5 drop-shadow-xs" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
