import React from 'react';
import { DollarSign, Layers, TrendingUp, Tag } from 'lucide-react';

export default function MetricCards({ analytics, loading }) {
  const cards = [
    {
      title: 'Total Spending',
      value: analytics ? `$${analytics.total_spent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '$0.00',
      subtitle: `${analytics?.total_count || 0} recorded items`,
      icon: DollarSign,
      glow: 'from-emerald-500/20 to-teal-500/10',
      iconBg: 'bg-emerald-500/15 text-emerald-600 border border-emerald-500/20 shadow-sm shadow-emerald-500/10',
    },
    {
      title: 'Top Category',
      value: analytics?.top_category || 'None',
      subtitle: analytics?.categories?.[0] ? `$${analytics.categories[0].total.toFixed(2)} (${analytics.categories[0].percentage}%)` : 'No data yet',
      icon: Tag,
      glow: 'from-indigo-500/20 to-blue-500/10',
      iconBg: 'bg-indigo-500/15 text-indigo-600 border border-indigo-500/20 shadow-sm shadow-indigo-500/10',
    },
    {
      title: 'Daily Average',
      value: analytics ? `$${analytics.avg_per_day.toFixed(2)}` : '$0.00',
      subtitle: 'Based on active spending days',
      icon: TrendingUp,
      glow: 'from-amber-500/20 to-orange-500/10',
      iconBg: 'bg-amber-500/15 text-amber-600 border border-amber-500/20 shadow-sm shadow-amber-500/10',
    },
    {
      title: 'Total Transactions',
      value: analytics?.total_count || 0,
      subtitle: `${analytics?.categories?.length || 0} categories active`,
      icon: Layers,
      glow: 'from-purple-500/20 to-fuchsia-500/10',
      iconBg: 'bg-purple-500/15 text-purple-600 border border-purple-500/20 shadow-sm shadow-purple-500/10',
    },
  ];

  const staggerClasses = ['stagger-1', 'stagger-2', 'stagger-3', 'stagger-4'];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4.5 my-6">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className={`ios-glass-card-interactive p-5.5 reveal-on-scroll ${staggerClasses[idx]} relative overflow-hidden group cursor-default`}
          >
            {/* Subtle dynamic ambient spotlight */}
            <div
              className={`absolute -right-8 -top-8 w-32 h-32 rounded-full bg-gradient-to-br ${card.glow} blur-2xl opacity-60 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none`}
            />

            <div className="relative z-10 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  {card.title}
                </p>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                  {loading ? (
                    <span className="inline-block w-24 h-7 bg-slate-200/70 backdrop-blur-sm animate-pulse rounded-xl"></span>
                  ) : (
                    card.value
                  )}
                </h3>
                <p className="text-xs text-slate-500/90 mt-1 font-medium tracking-tight">
                  {loading ? (
                    <span className="inline-block w-28 h-3.5 bg-slate-200/70 backdrop-blur-sm animate-pulse rounded-lg"></span>
                  ) : (
                    card.subtitle
                  )}
                </p>
              </div>

              <div
                className={`p-3.5 rounded-2xl ${card.iconBg} backdrop-blur-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}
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
