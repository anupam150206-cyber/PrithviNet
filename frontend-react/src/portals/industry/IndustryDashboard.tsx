import React, { useEffect, useMemo, useState } from 'react';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, ReferenceLine } from 'recharts';

const API_BASE = (import.meta as any).env?.VITE_API_BASE || '';

export default function IndustryDashboard({ portalData }: { portalData?: any }) {
  const [industries, setIndustries] = useState<any[]>([]);
  const portalIndustries = portalData?.industries?.industries || [];

  useEffect(() => {
    if (portalIndustries.length) return undefined;
    let cancelled = false;
    const load = async () => {
      try {
        const r = await fetch(`${API_BASE}/api/industries`);
        if (!r.ok) return;
        const data = await r.json();
        if (!cancelled && Array.isArray(data?.industries)) {
          setIndustries(data.industries);
        }
      } catch {
        // Keep existing static fallback view.
      }
    };
    void load();
    const id = setInterval(() => {
      void load();
    }, 30000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [portalIndustries.length]);

  const sourceIndustries = portalIndustries.length ? portalIndustries : industries;

  const primaryIndustry = useMemo(() => {
    if (!sourceIndustries.length) return null;
    return [...sourceIndustries].sort((a, b) => Number(a.green_score ?? 0) - Number(b.green_score ?? 0))[0];
  }, [sourceIndustries]);

  const monthlyViolations = useMemo(() => {
    if (!primaryIndustry) return 3;
    return Number(primaryIndustry.violations ?? 0);
  }, [primaryIndustry]);

  const selfReports = useMemo(() => {
    if (!primaryIndustry) return '3 / 4';
    const submitted = Number(primaryIndustry.monthly_reports_submitted ?? 3);
    const expected = Number(primaryIndustry.monthly_reports_expected ?? 4);
    return `${submitted} / ${expected}`;
  }, [primaryIndustry]);

  const daysSinceViolation = useMemo(() => {
    if (!primaryIndustry) return 6;
    return Number(primaryIndustry.days_since_last_violation ?? 6);
  }, [primaryIndustry]);

  const panelName = primaryIndustry?.name || 'Siltara Chemical Complex';
  const panelSector = primaryIndustry?.sector || 'Chemical';
  const panelConsent = primaryIndustry?.consent_id || 'CECB/CG/2019/0047';
  const panelScore = Number(primaryIndustry?.green_score ?? 44);
  const trend = useMemo(() => {
    const monthLabels = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
    const baseScore = Math.max(Math.min(panelScore - 6, 95), 20);
    return monthLabels.map((month, index) => {
      const seasonalOffset = Math.round(Math.sin(index / 1.8) * 4 + (index / 11) * 5 - monthlyViolations * 0.5);
      const value = Math.max(10, Math.min(100, baseScore + seasonalOffset));
      return { m: month, s: index === monthLabels.length - 1 ? panelScore : value };
    });
  }, [monthlyViolations, panelScore]);
  const obligations = useMemo(() => {
    const pendingReports = primaryIndustry
      ? Math.max(Number(primaryIndustry?.monthly_reports_expected ?? 4) - Number(primaryIndustry?.monthly_reports_submitted ?? 3), 0)
      : 1;
    return [
      { label: 'Monthly Stack Emissions', action: pendingReports > 0 ? 'Submit Now' : 'Review Filed Copy' },
      { label: 'Water Discharge Log', action: daysSinceViolation > 5 ? 'Schedule Check' : 'Submit Now' },
    ];
  }, [daysSinceViolation, primaryIndustry]);

  return (
    <div className="space-y-4">
      <div className="gov-card flex flex-wrap justify-between gap-4">
        <div>
          <div className="text-xl font-bold text-amber-300">{panelName}</div>
          <div className="text-sm text-gray-300">Sector: {panelSector} • {panelConsent}</div>
        </div>
        <div className="w-24 h-24 rounded-full border-4 border-amber-400 flex items-center justify-center text-2xl font-bold text-amber-300">{panelScore}</div>
      </div>

      <div className="grid md:grid-cols-3 gap-3">
        <div className="gov-card">
          <div className="text-xs text-gray-400">This Month's Violations</div>
          <div className="text-3xl font-bold text-red-300">{monthlyViolations}</div>
        </div>
        <div className="gov-card">
          <div className="text-xs text-gray-400">Self-Reports Submitted</div>
          <div className="text-3xl font-bold text-amber-300">{selfReports}</div>
        </div>
        <div className="gov-card">
          <div className="text-xs text-gray-400">Days Since Last Violation</div>
          <div className="text-3xl font-bold text-green-300">{daysSinceViolation}</div>
        </div>
      </div>

      <div className="gov-card">
        <h3 className="text-amber-300 font-semibold mb-2">12-Month Green Score Trend</h3>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={trend}>
            <XAxis dataKey="m" stroke="#8B949E" />
            <YAxis stroke="#8B949E" domain={[0, 100]} />
            <Tooltip />
            <ReferenceLine y={60} stroke="#94A3B8" strokeDasharray="4 4" label="Good threshold" />
            <ReferenceLine y={80} stroke="#94A3B8" strokeDasharray="4 4" label="Excellent threshold" />
            <Line dataKey="s" stroke="#854F0B" strokeWidth={3} dot />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="gov-card">
        <h3 className="text-amber-300 font-semibold mb-2">Upcoming Obligations</h3>
        <div className="space-y-2 text-sm">
          {obligations.map((item) => (
            <div key={item.label} className="flex justify-between border-b border-white/10 pb-2"><span>{item.label}</span><button className="px-3 py-1 rounded bg-amber-600 hover:bg-amber-700">{item.action}</button></div>
          ))}
        </div>
      </div>
    </div>
  );
}
