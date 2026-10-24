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

export default function AnalyticsCharts({ analytics, loading }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 my-6">
        <div className="h-72 bg-white rounded-2xl border border-slate-200 p-6 animate-pulse flex items-center justify-center text-slate-400">
          Loading charts...
        </div>
        <div className="h-72 bg-white rounded-2xl border border-slate-200 p-6 animate-pulse flex items-center justify-center text-slate-400">
          Loading charts...
        </div>
      </div>
    );
  }

  // Monthly trend data
  const monthlyLabels = analytics?.monthly_trend?.map((item) => item.month) || [];
  const monthlyValues = analytics?.monthly_trend?.map((item) => item.total) || [];

  const lineChartData = {
    labels: monthlyLabels.length > 0 ? monthlyLabels : ['No Data'],
    datasets: [
      {
        label: 'Monthly Spending ($)',
        data: monthlyValues.length > 0 ? monthlyValues : [0],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.12)',
        borderWidth: 2.5,
        fill: true,
        tension: 0.35,
        pointBackgroundColor: '#10b981',
        pointHoverRadius: 6,
      },
    ],
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        callbacks: {
          label: (context) => ` $${context.raw.toFixed(2)}`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (value) => `$${value}`,
        },
        grid: {
          color: '#f1f5f9',
        },
      },
      x: {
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
        backgroundColor: categoryValues.length > 0 ? CATEGORY_COLORS : ['#e2e8f0'],
        borderWidth: 2,
        borderColor: '#ffffff',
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
          boxWidth: 12,
          padding: 12,
          font: {
            size: 11,
          },
        },
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const label = context.label || '';
            const val = context.raw || 0;
            return ` ${label}: $${Number(val).toFixed(2)}`;
          },
        },
      },
    },
    cutout: '68%',
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 my-6">
      {/* Monthly Trend */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800">Monthly Spending Trend</h4>
              <p className="text-xs text-slate-500">Historical expenses over time</p>
            </div>
          </div>
        </div>
        <div className="h-64 w-full relative">
          <Line data={lineChartData} options={lineOptions} />
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <PieChart className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800">Expense Breakdown by Category</h4>
              <p className="text-xs text-slate-500">Proportional spending distribution</p>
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
