import React from 'react';
import { IndianRupee, Layers, TrendingUp, Tag, Wallet } from 'lucide-react';
import { formatCurrency } from '../utils/currency';

export default function MetricCards({ analytics, loading, period = 'year' }) {
  const periodLabel = { week: 'This week', month: 'This month', year: 'This year' }[period] || 'This year';
  const cards = [
    {
      title: 'Total Income',
      value: analytics ? formatCurrency(analytics.total_income) : formatCurrency(0),
      subtitle: `${periodLabel} · recorded income`,
      icon: Wallet,
      iconBg: 'bg-blue-100 text-blue-700',
    },
    {
      title: 'Total Spending',
      value: analytics ? formatCurrency(analytics.total_spent) : formatCurrency(0),
      subtitle: `${periodLabel} · expense transactions`,
      icon: IndianRupee,
      iconBg: 'bg-emerald-100 text-emerald-700',
    },
    {
      title: 'Top Category',
      value: analytics?.top_category || 'None',
      subtitle: analytics?.categories?.[0] ? `${formatCurrency(analytics.categories[0].total)} (${analytics.categories[0].percentage}%)` : 'No data yet',
      icon: Tag,
      iconBg: 'bg-indigo-100 text-indigo-700',
    },
    {
      title: 'Daily Average',
      value: analytics ? formatCurrency(analytics.avg_per_day) : formatCurrency(0),
      subtitle: `Based on active spending days · ${periodLabel.toLowerCase()}`,
      icon: TrendingUp,
      iconBg: 'bg-amber-100 text-amber-700',
    },
    {
      title: 'Total Transactions',
      value: analytics?.total_count || 0,
      subtitle: `${analytics?.categories?.length || 0} categories · ${periodLabel.toLowerCase()}`,
      icon: Layers,
      iconBg: 'bg-purple-100 text-purple-700',
    },
  ];

  const staggerClasses = ['stagger-1', 'stagger-2', 'stagger-3', 'stagger-4', 'stagger-5'];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-5 gap-6 my-8">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className={`glass-card-interactive p-6 sm:p-7 min-h-36 reveal-on-scroll ${staggerClasses[idx]} relative overflow-hidden cursor-default`}
          >
            <div className="relative z-10 flex items-center justify-between">
              <div className="min-w-0 pr-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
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
