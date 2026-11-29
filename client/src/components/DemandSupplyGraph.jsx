import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity } from 'lucide-react';

const SERIES = [
  { key: 'current', label: 'Current demand', dataKey: 'currentDemand', color: '#2563eb', type: 'area' },
  { key: 'supply', label: 'Available supply', dataKey: 'availableSupply', color: '#15803d', type: 'area' },
  { key: 'demandAfterDR', label: 'Demand after response', dataKey: 'demandAfterDR', color: '#c2410c', type: 'area' },
  { key: 'battery', label: 'Battery supply', dataKey: 'batteryContribution', color: '#a16207', type: 'line' },
  { key: 'v2g', label: 'Vehicle export', dataKey: 'v2gContribution', color: '#0f766e', type: 'line' },
];

export default function DemandSupplyGraph({ graphHistory = [] }) {
  const [activeSeries, setActiveSeries] = useState(['current', 'supply', 'demandAfterDR']);

  const history = useMemo(
    () => (Array.isArray(graphHistory) ? graphHistory : []),
    [graphHistory],
  );

  return (
    <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-slate-500" />
            <h3 className="font-semibold text-slate-900">Demand and supply</h3>
          </div>
          <p className="mt-1 text-sm text-slate-500">Power levels over time, in MW</p>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Chart series">
          {SERIES.map(({ key, label, color }) => {
            const active = activeSeries.includes(key);
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveSeries((prev) => (
                  active ? prev.filter((series) => series !== key) : [...prev, key]
                ))}
                className={`inline-flex items-center gap-2 rounded border px-2.5 py-1.5 text-xs ${
                  active
                    ? 'border-slate-300 bg-slate-50 text-slate-800'
                    : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 h-72 w-full">
        {history.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded border border-dashed border-slate-200 text-sm text-slate-500">
            No readings available yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
              <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={{ stroke: '#cbd5e1' }} />
              <YAxis
                tick={{ fill: '#64748b', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                label={{ value: 'MW', angle: -90, position: 'insideLeft', fill: '#64748b' }}
                domain={['auto', 'auto']}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px' }}
                labelStyle={{ color: '#334155' }}
                formatter={(value) => [`${Number(value).toFixed(2)} MW`, '']}
              />
              {SERIES.filter(({ key }) => activeSeries.includes(key)).map((series) => (
                series.type === 'area' ? (
                  <Area
                    key={series.key}
                    type="monotone"
                    dataKey={series.dataKey}
                    name={series.label}
                    stroke={series.color}
                    fill={series.color}
                    fillOpacity={0.08}
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                ) : (
                  <Line
                    key={series.key}
                    type="monotone"
                    dataKey={series.dataKey}
                    name={series.label}
                    stroke={series.color}
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                )
              ))}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
