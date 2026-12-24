import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Camera, LogIn, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { loadUserDashboardFromFirestore } from '../lib/firestoreStore';
import { WASTE_CATEGORY_META, type UserDashboardStats } from '../types/eco';

export const DashboardView: React.FC = () => {
  const { t, user, openAuthModal, setView } = useApp();
  const [stats, setStats] = useState<UserDashboardStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!user) {
      setStats(null);
      setLoadError('');
      return;
    }
    let active = true;
    setLoading(true);
    setLoadError('');
    loadUserDashboardFromFirestore(user.id)
      .then((res) => {
        if (active) setStats(res);
      })
      .catch(() => {
        if (active) setLoadError('Unable to load your dashboard metrics right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center animate-settle">
        <h1 className="font-display text-3xl font-bold text-[#132217]">{t.dashboard.title}</h1>
        <p className="mt-3 text-base text-[#4B5D50] leading-relaxed">{t.dashboard.signInPrompt}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => openAuthModal('signin')}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {t.nav.signIn}
          </button>
          <button
            type="button"
            onClick={() => setView('scanner')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#132217] bg-white border border-[#DCE4D9] rounded-lg hover:bg-[#EDF2EC] cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            {t.landing.startScanCta}
          </button>
        </div>
      </div>
    );
  }

  const chartData = (stats?.categoryBreakdown || []).map((row) => ({
    name: WASTE_CATEGORY_META[row.category]?.label || row.category,
    count: row.count,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-settle">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#132217]">
            {t.dashboard.title}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#4B5D50]">{t.dashboard.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setView('scanner')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] self-start cursor-pointer whitespace-nowrap"
        >
          <Camera className="w-4 h-4" />
          {t.hero.primaryCta}
        </button>
      </div>

      {loadError && (
        <div className="mb-6 flex items-start gap-2.5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{loadError}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        {[
          { label: t.dashboard.totalScans, value: stats?.totalScans ?? 0 },
          { label: t.dashboard.recycledItems, value: stats?.recyclableCount ?? 0 },
          { label: t.dashboard.compostItems, value: stats?.compostableCount ?? 0 },
          { label: t.dashboard.weightDiverted, value: `${stats?.estimatedWeightDivertedKg ?? 0} kg` },
          { label: t.dashboard.co2Saved, value: `${stats?.estimatedCo2SavedKg ?? 0} kg` },
          { label: t.dashboard.reportsFiled, value: stats?.reportsCount ?? 0 },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-[#DCE4D9] rounded-xl p-4">
            <div className="text-xs text-[#4B5D50]">{kpi.label}</div>
            <div className="mt-2 font-mono text-2xl font-medium text-[#132217] tabular-nums">
              {loading ? '—' : kpi.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Category distribution chart */}
        <div className="lg:col-span-7 bg-white border border-[#DCE4D9] rounded-2xl p-6">
          <h2 className="font-display text-lg font-semibold text-[#132217] mb-5">
            {t.dashboard.categoryChartTitle}
          </h2>
          {chartData.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-medium text-sm text-[#132217]">{t.dashboard.emptyScansTitle}</p>
              <p className="mt-1 text-xs text-[#4B5D50] max-w-sm mx-auto">
                {t.dashboard.emptyScansSubtitle}
              </p>
              <button
                type="button"
                onClick={() => setView('scanner')}
                className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] cursor-pointer"
              >
                {t.landing.startScanCta}
              </button>
            </div>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8DF" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#4B5D50' }}
                    angle={-20}
                    textAnchor="end"
                    height={55}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4B5D50' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #DCE4D9',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" fill="#1B6B46" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Recent reports */}
        <div className="lg:col-span-5 bg-white border border-[#DCE4D9] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE4D9]">
            <h2 className="font-display text-lg font-semibold text-[#132217]">
              {t.dashboard.recentReportsTitle}
            </h2>
          </div>
          {!stats || stats.recentReports.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4B5D50]">
              No dumping reports filed by your account yet.
            </div>
          ) : (
            <div className="divide-y divide-[#DCE4D9]">
              {stats.recentReports.map((r) => (
                <div key={r.id} className="px-6 py-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#4B5D50]">
                    <span className="capitalize font-medium text-[#132217]">{r.status}</span>
                    <span className="font-mono tabular-nums">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-medium text-[#132217] truncate">
                    {r.locationText}
                  </div>
                  <div className="text-xs text-[#4B5D50]">
                    {WASTE_CATEGORY_META[r.wasteType]?.label || r.wasteType}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent scans table */}
      <div className="mt-6 bg-white border border-[#DCE4D9] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE4D9]">
          <h2 className="font-display text-lg font-semibold text-[#132217]">
            {t.dashboard.recentActivityTitle}
          </h2>
        </div>
        {!stats || stats.recentActivity.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#4B5D50]">{t.dashboard.emptyScansTitle}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCE4D9] bg-[#F6F8F5] text-xs font-medium text-[#4B5D50]">
                  <th className="py-3 px-6">Item</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Disposition</th>
                  <th className="py-3 px-4 text-right">Est. CO₂</th>
                  <th className="py-3 px-6 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4D9] text-sm">
                {stats.recentActivity.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F6F8F5]/70">
                    <td className="py-3 px-6 font-medium text-[#132217]">{row.itemName}</td>
                    <td className="py-3 px-4 text-[#4B5D50]">
                      {WASTE_CATEGORY_META[row.category]?.label || row.category}
                    </td>
                    <td className="py-3 px-4 text-[#4B5D50] capitalize">
                      {row.recyclability.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#1B6B46]">
                      {row.estimatedCo2SavedKg.toFixed(2)} kg
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums text-xs text-[#4B5D50]">
                      {new Date(row.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
