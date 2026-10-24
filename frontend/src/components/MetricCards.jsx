import React from 'react';
import { DollarSign, Layers, TrendingUp, Tag } from 'lucide-react';

export default function MetricCards({ analytics, loading }) {
  const cards = [
    {
      title: 'Total Spending',
      value: analytics ? `$${analytics.total_spent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '$0.00',
      subtitle: `${analytics?.total_count || 0} recorded items`,
      icon: DollarSign,
      iconBg: 'bg-emerald-50 text-emerald-600 border border-emerald-200',
    },
    {
      title: 'Top Category',
      value: analytics?.top_category || 'None',
      subtitle: analytics?.categories?.[0] ? `$${analytics.categories[0].total.toFixed(2)} (${analytics.categories[0].percentage}%)` : 'No data yet',
      icon: Tag,
      iconBg: 'bg-indigo-50 text-indigo-600 border border-indigo-200',
    },
    {
      title: 'Daily Average',
      value: analytics ? `$${analytics.avg_per_day.toFixed(2)}` : '$0.00',
      subtitle: 'Based on active spending days',
      icon: TrendingUp,
      iconBg: 'bg-amber-50 text-amber-600 border border-amber-200',
    },
    {
      title: 'Total Transactions',
      value: analytics?.total_count || 0,
      subtitle: `${analytics?.categories?.length || 0} categories active`,
      icon: Layers,
      iconBg: 'bg-purple-50 text-purple-600 border border-purple-200',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow transition-shadow flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                {card.title}
              </p>
              <h3 className="text-2xl font-bold text-slate-900 tracking-tight">
                {loading ? <span className="inline-block w-20 h-7 bg-slate-200 animate-pulse rounded"></span> : card.value}
              </h3>
              <p className="text-xs text-slate-500 mt-1 font-medium">
                {loading ? <span className="inline-block w-28 h-3 bg-slate-200 animate-pulse rounded"></span> : card.subtitle}
              </p>
            </div>
            <div className={`p-3 rounded-xl ${card.iconBg}`}>
              <Icon className="w-6 h-6" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
