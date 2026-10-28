import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';
import { PieChart, TrendingUp } from 'lucide-react';
import { formatCurrency, formatCurrencyAxis } from '../utils/currency';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const CATEGORY_COLORS = [
  '#10B981', // Emerald
  '#3B82F6', // Blue
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#8B5CF6', // Purple
  '#06B6D4', // Cyan
  '#F97316', // Orange
  '#64748B', // Slate
];

export default function AnalyticsCharts({ analytics, loading, isDark = false, period = 'year', onPeriodChange }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 my-8 reveal-on-scroll stagger-2">
        <div className="h-80 glass-card p-6 flex flex-col items-center justify-center text-slate-400">
          <div className="w-8 h-8 border-3 border-emerald-500/50 border-t-transparent rounded-full animate-spin mb-3"></div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Loading chart analytics...</span>
        </div>
        <div className="h-80 glass-card p-6 flex flex-col items-center justify-center text-slate-400">
          <div className="w-8 h-8 border-3 border-indigo-500/50 border-t-transparent rounded-full animate-spin mb-3"></div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Loading chart analytics...</span>
        </div>
      </div>
    );
  }

  // Monthly trend data
  const monthlyLabels = analytics?.monthly_trend?.map((item) => item.month) || [];
  const monthlyValues = analytics?.monthly_trend?.map((item) => item.total) || [];
  const monthlyIncomeValues = analytics?.monthly_trend?.map((item) => item.income || 0) || [];

  const lineChartData = {
    labels: monthlyLabels.length > 0 ? monthlyLabels : ['No Data'],
    datasets: [
      {
        label: 'Expenses',
        data: monthlyValues.length > 0 ? monthlyValues : [0],
        borderColor: '#10b981',
        backgroundColor: (context) => {
          const ctx = context.chart.ctx;
          const gradient = ctx.createLinearGradient(0, 0, 0, 240);
          gradient.addColorStop(0, 'rgba(16, 185, 129, 0.35)');
          gradient.addColorStop(0.7, 'rgba(16, 185, 129, 0.05)');
          gradient.addColorStop(1, 'rgba(16, 185, 129, 0.0)');
          return gradient;
        },
        borderWidth: 3,
        fill: true,
        tension: 0.42,
        pointBackgroundColor: '#10b981',
        pointBorderColor: isDark ? '#1e293b' : '#f1f5f9',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 7,
      },
      {
        label: 'Income',
        data: monthlyIncomeValues.length > 0 ? monthlyIncomeValues : [0],
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.12)',
        borderWidth: 3,
        fill: false,
        tension: 0.42,
        pointBackgroundColor: '#3b82f6',
        pointBorderColor: isDark ? '#1e293b' : '#f1f5f9',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 7,
      },
    ],
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top',
        labels: {
          color: isDark ? '#cbd5e1' : '#475569',
          usePointStyle: true,
          boxWidth: 8,
          padding: 16,
          font: { size: 11, weight: '600' },
        },
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.85)',
        backdropFilter: 'blur(12px)',
        titleFont: { size: 12, weight: '600' },
        bodyFont: { size: 13, weight: '700' },
        padding: 10,
        cornerRadius: 12,
        callbacks: {
          label: (context) => formatCurrency(context.raw),
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (value) => formatCurrencyAxis(value),
          font: { size: 11, weight: '500' },
          color: isDark ? '#cbd5e1' : '#64748b',
        },
        grid: {
          color: isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(226, 232, 240, 0.6)',
        },
        border: { dash: [4, 4] },
      },
      x: {
        ticks: {
          font: { size: 11, weight: '500' },
          color: isDark ? '#cbd5e1' : '#64748b',
        },
        grid: {
          display: false,
        },
      },
    },
  };

  // Category distribution data
  const categoryLabels = analytics?.categories?.map((c) => c.category) || [];
  const categoryValues = analytics?.categories?.map((c) => c.total) || [];

  const doughnutData = {
    labels: categoryLabels.length > 0 ? categoryLabels : ['None'],
    datasets: [
      {
        data: categoryValues.length > 0 ? categoryValues : [1],
        backgroundColor: categoryValues.length > 0 ? CATEGORY_COLORS : [isDark ? '#334155' : '#e2e8f0'],
        borderWidth: 3,
        borderColor: isDark ? '#1e293b' : '#f1f5f9',
        hoverOffset: 6,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          boxWidth: 10,
          boxHeight: 10,
          borderRadius: 4,
          usePointStyle: true,
          padding: 14,
          font: {
            size: 11,
            weight: '600',
          },
          color: isDark ? '#cbd5e1' : '#334155',
        },
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.85)',
        backdropFilter: 'blur(12px)',
        padding: 10,
        cornerRadius: 12,
        callbacks: {
          label: (context) => {
            const label = context.label || '';
            const val = context.raw || 0;
            return ` ${label}: ${formatCurrency(val)}`;
          },
        },
      },
    },
    cutout: '72%',
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 my-8">
      <div className="glass-card p-7 reveal-on-scroll stagger-2 flex flex-col">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/15 text-emerald-600 border border-emerald-500/20 backdrop-blur-md transition-transform group-hover:scale-105">
              <TrendingUp className="w-5 h-5 drop-shadow-xs" />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-slate-800 tracking-tight">Income and expenses</h4>
              <p className="text-sm text-slate-600 mt-1">{period === 'week' ? 'Daily totals · last 7 days' : period === 'month' ? 'Daily totals · this month' : 'Monthly totals · this year'}</p>
            </div>
          </div>
          <select aria-label="Graph time range" value={period} onChange={(event) => onPeriodChange?.(event.target.value)} className="glass-input rounded-xl px-3 py-2 text-xs font-semibold text-slate-700">
            <option value="week">Week</option><option value="month">Month</option><option value="year">Year</option>
          </select>
        </div>
        <div className="h-64 w-full relative">
          <Line data={lineChartData} options={lineOptions} />
        </div>
      </div>

      <div className="glass-card p-7 reveal-on-scroll stagger-3 flex flex-col">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/15 text-indigo-600 border border-indigo-500/20 backdrop-blur-md transition-transform group-hover:scale-105">
              <PieChart className="w-5 h-5 drop-shadow-xs" />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-slate-800 tracking-tight">Expense by Category</h4>
              <p className="text-sm text-slate-600 mt-1">Spending split by category</p>
            </div>
          </div>
        </div>
        <div className="h-64 w-full relative flex items-center justify-center">
          <Doughnut data={doughnutData} options={doughnutOptions} />
        </div>
      </div>
    </div>
  );
}
