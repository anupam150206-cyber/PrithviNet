import React, { useMemo, useState } from 'react';

export default function GreenScoreDetails({ portalData }: { portalData?: any }) {
  const industries = portalData?.industries?.industries || [];
  const focusIndustry = useMemo(() => {
    if (!industries.length) return null;
    return [...industries].sort((left: any, right: any) => Number(left?.green_score || 0) - Number(right?.green_score || 0))[0];
  }, [industries]);
  const currentScore = Number(focusIndustry?.green_score ?? 44);
  const violationCount = Number(focusIndustry?.violations ?? 3);
  const submittedReports = Number(focusIndustry?.monthly_reports_submitted ?? 3);
  const expectedReports = Math.max(Number(focusIndustry?.monthly_reports_expected ?? 4), 1);
  const daysSinceViolation = Number(focusIndustry?.days_since_last_violation ?? 6);
  const emissionScore = Math.max(Math.min(currentScore + 18, 100), 20);
  const violationScore = Math.max(20, 100 - violationCount * 12);
  const reportingScore = Math.round((submittedReports / expectedReports) * 100);
  const correctiveScore = Math.min(100, 50 + daysSinceViolation * 6);
  const [reduction, setReduction] = useState(0);

  const projected = useMemo(() => {
    const newEmission = Math.min(100, emissionScore + reduction * 0.9);
    const current = emissionScore * 0.4 + violationScore * 0.3 + reportingScore * 0.2 + correctiveScore * 0.1;
    const next = newEmission * 0.4 + violationScore * 0.3 + reportingScore * 0.2 + correctiveScore * 0.1;
    return { score: Math.round(next), delta: Math.round((next - current) * 10) / 10 };
  }, [reduction]);

  const category = projected.score < 40 ? 'Poor' : projected.score < 60 ? 'Moderate' : projected.score < 80 ? 'Good' : 'Excellent';
  const recommendations = useMemo(() => ([
    `Reducing ${focusIndustry?.name || 'this unit'} emissions by ${Math.max(reduction, 10)}% would improve the score by about ${Math.max(projected.delta, 1)} points.`,
    submittedReports < expectedReports
      ? `Submit ${expectedReports - submittedReports} pending self-report(s) to recover reporting score.`
      : 'Maintain on-time reporting to keep the reporting component in the green band.',
  ]), [expectedReports, focusIndustry?.name, projected.delta, reduction, submittedReports]);

  return (
    <div className="space-y-4">
      <div className="gov-card flex items-center gap-4">
        <div className="w-36 h-20 rounded-full border border-amber-400/40 flex items-center justify-center text-2xl font-bold text-amber-300">
          {currentScore} / 100
        </div>
        <div>
          <div className="text-lg font-semibold text-amber-300">Score Gauge</div>
          <div className="text-sm text-gray-300">Category: {currentScore < 40 ? 'Poor' : currentScore < 60 ? 'Moderate' : currentScore < 80 ? 'Good' : 'Excellent'}</div>
        </div>
      </div>

      <div className="gov-card overflow-x-auto">
        <table className="gov-table">
          <thead>
            <tr><th className="text-left py-2">Component</th><th>Weight</th><th>Your Score</th><th>Your Points</th></tr>
          </thead>
          <tbody>
            <tr><td className="py-2">Emissions vs Limits</td><td className="text-center">40%</td><td className="text-center">{emissionScore}</td><td className="text-center">{Math.round(emissionScore * 0.4)}/40</td></tr>
            <tr><td className="py-2">Violation Count</td><td className="text-center">30%</td><td className="text-center">{violationScore}</td><td className="text-center">{Math.round(violationScore * 0.3)}/30</td></tr>
            <tr><td className="py-2">Self-Reporting Rate</td><td className="text-center">20%</td><td className="text-center">{reportingScore}</td><td className="text-center">{Math.round(reportingScore * 0.2)}/20</td></tr>
            <tr><td className="py-2">Corrective Action</td><td className="text-center">10%</td><td className="text-center">{correctiveScore}</td><td className="text-center">{Math.round(correctiveScore * 0.1)}/10</td></tr>
          </tbody>
        </table>
      </div>

      <div className="gov-card">
        <h3 className="text-amber-300 font-semibold mb-2">What-If Simulator</h3>
        <label className="text-sm text-gray-300">If I reduce emissions by {reduction}%</label>
        <input type="range" min="0" max="50" value={reduction} onChange={(e) => setReduction(Number(e.target.value))} className="w-full mt-2" />
        <div className="mt-3 text-sm text-cyan-300">Projected Green Score: {projected.score} ({category})</div>
        <div className="text-xs text-gray-400">Change: +{projected.delta} points</div>
      </div>

      <div className="gov-card">
        <h3 className="text-amber-300 font-semibold mb-2">Recommendations</h3>
        <ul className="text-sm text-gray-300 space-y-1">
          {recommendations.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </div>
    </div>
  );
}
