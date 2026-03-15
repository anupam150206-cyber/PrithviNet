import React, { useMemo, useState } from 'react';

type StationType = 'AIR' | 'WATER' | 'NOISE';

const LIMITS: Record<string, number> = {
  aqi: 150,
  pm25: 60,
  pm10: 100,
  bod: 6,
  cod: 30,
  leq: 75,
};

export default function SubmitReading() {
  const [stationType, setStationType] = useState<StationType>('AIR');
  const [values, setValues] = useState<any>({ aqi: '', pm25: '', pm10: '', bod: '', cod: '', leq: '' });
  const [confirmAccurate, setConfirmAccurate] = useState(false);
  const [timestampMode, setTimestampMode] = useState('Now');

  const warnings = useMemo(() => {
    const w: string[] = [];
    Object.entries(LIMITS).forEach(([k, v]) => {
      const raw = Number(values[k]);
      if (!Number.isNaN(raw) && raw > v && values[k] !== '') {
        w.push(`${k.toUpperCase()} value ${raw} exceeds limit ${v}`);
      }
    });
    return w;
  }, [values]);

  const setField = (k: string, v: any) => setValues((prev: any) => ({ ...prev, [k]: v }));

  return (
    <div className="space-y-4">
      <div className="gov-card">
        <h2 className="text-xl font-bold text-teal-300">Submit Reading</h2>
        <div className="grid md:grid-cols-3 gap-2 mt-3">
          <input placeholder="Station name or ID" className="bg-black/30 border border-white/15 rounded px-3 py-2" />
          <select value={stationType} onChange={(e) => setStationType(e.target.value as StationType)} className="bg-black/30 border border-white/15 rounded px-3 py-2">
            <option value="AIR">AIR</option><option value="WATER">WATER</option><option value="NOISE">NOISE</option>
          </select>
          <select value={timestampMode} onChange={(e) => setTimestampMode(e.target.value)} className="bg-black/30 border border-white/15 rounded px-3 py-2">
            <option>Now</option><option>1 hour ago</option><option>2 hours ago</option>
          </select>
        </div>
      </div>

      {stationType === 'AIR' && (
        <div className="gov-card grid md:grid-cols-3 gap-2">
          <input type="number" placeholder="AQI*" value={values.aqi} onChange={(e) => setField('aqi', e.target.value)} className="bg-black/30 border border-white/15 rounded px-3 py-2" />
          <input type="number" placeholder="PM2.5*" value={values.pm25} onChange={(e) => setField('pm25', e.target.value)} className="bg-black/30 border border-white/15 rounded px-3 py-2" />
          <input type="number" placeholder="PM10*" value={values.pm10} onChange={(e) => setField('pm10', e.target.value)} className="bg-black/30 border border-white/15 rounded px-3 py-2" />
          <input type="number" placeholder="Wind Direction 0-360*" className="bg-black/30 border border-white/15 rounded px-3 py-2" />
          <select className="bg-black/30 border border-white/15 rounded px-3 py-2"><option>CLEAR</option><option>CLOUDY</option><option>RAIN</option><option>FOG</option><option>HAZE</option></select>
          <input placeholder="Instrument ID*" className="bg-black/30 border border-white/15 rounded px-3 py-2" />
        </div>
      )}

      {stationType === 'WATER' && (
        <div className="gov-card grid md:grid-cols-3 gap-2">
          <input type="number" placeholder="pH*" className="bg-black/30 border border-white/15 rounded px-3 py-2" />
          <input type="number" placeholder="BOD*" value={values.bod} onChange={(e) => setField('bod', e.target.value)} className="bg-black/30 border border-white/15 rounded px-3 py-2" />
          <input type="number" placeholder="COD*" value={values.cod} onChange={(e) => setField('cod', e.target.value)} className="bg-black/30 border border-white/15 rounded px-3 py-2" />
          <input type="number" placeholder="TDS*" className="bg-black/30 border border-white/15 rounded px-3 py-2" />
          <input type="number" placeholder="Turbidity*" className="bg-black/30 border border-white/15 rounded px-3 py-2" />
          <select className="bg-black/30 border border-white/15 rounded px-3 py-2"><option>GRAB</option><option>COMPOSITE</option><option>CONTINUOUS</option></select>
        </div>
      )}

      {stationType === 'NOISE' && (
        <div className="gov-card grid md:grid-cols-3 gap-2">
          <input type="number" placeholder="Leq*" value={values.leq} onChange={(e) => setField('leq', e.target.value)} className="bg-black/30 border border-white/15 rounded px-3 py-2" />
          <input type="number" placeholder="Lmax*" className="bg-black/30 border border-white/15 rounded px-3 py-2" />
          <input type="number" placeholder="Lmin*" className="bg-black/30 border border-white/15 rounded px-3 py-2" />
          <input type="number" placeholder="L90*" className="bg-black/30 border border-white/15 rounded px-3 py-2" />
          <input type="number" placeholder="Duration (min)*" className="bg-black/30 border border-white/15 rounded px-3 py-2" defaultValue={15} />
          <input placeholder="Source description" className="bg-black/30 border border-white/15 rounded px-3 py-2" />
        </div>
      )}

      <div className="gov-card">
        <h3 className="text-teal-300 font-semibold">Validation Panel</h3>
        {warnings.length === 0 ? <div className="text-sm text-green-300 mt-1">No threshold breaches detected.</div> : (
          <ul className="text-sm text-amber-300 mt-1 list-disc pl-5">{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
        )}
        <label className="mt-3 flex items-center gap-2 text-sm text-gray-300">
          <input type="checkbox" checked={confirmAccurate} onChange={(e) => setConfirmAccurate(e.target.checked)} />
          I confirm this reading is accurate and reflects actual conditions
        </label>
        <button disabled={!confirmAccurate} className="mt-3 px-4 py-2 rounded bg-teal-600 disabled:bg-gray-600 hover:bg-teal-700 text-sm">Submit Reading</button>
      </div>
    </div>
  );
}
