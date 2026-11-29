import React from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle,
  Clock,
  Target,
  Users,
  Zap,
} from 'lucide-react';

const COUNTERS = [
  { key: 'totalEligible', label: 'Eligible', icon: Users },
  { key: 'notified', label: 'Notified', icon: Zap },
  { key: 'accepted', label: 'Accepted', icon: CheckCircle },
  { key: 'rejected', label: 'Rejected', icon: AlertCircle },
  { key: 'pending', label: 'Pending', icon: Clock },
  { key: 'active', label: 'Active', icon: Activity },
  { key: 'completed', label: 'Completed', icon: CheckCircle },
];

const FLEXIBILITY_METRICS = [
  { key: 'totalRequestedReduction', label: 'Requested flexibility', color: 'text-blue-700' },
  { key: 'totalAcceptedFlexibility', label: 'Accepted flexibility', color: 'text-emerald-700' },
  { key: 'actualAchievedReduction', label: 'Achieved reduction', color: 'text-slate-900' },
  { key: 'remainingTarget', label: 'Remaining target', color: 'text-slate-900' },
];

const GRID_METRICS = [
  { key: 'currentDemandMW', label: 'Grid demand' },
  { key: 'demandAfterDRMW', label: 'Demand after response' },
  { key: 'batteryDischargeMW', label: 'Battery supply' },
  { key: 'v2gExportMW', label: 'Vehicle export' },
];

export default function CounterSection({ summary, scenario }) {
  if (!summary) return null;

  const targetReduction = Number(scenario?.targetReduction || 0);
  const achievedReduction = Number(summary.actualAchievedReduction || 0);
  const progress = targetReduction > 0
    ? Math.min((achievedReduction / targetReduction) * 100, 100)
    : 0;

  return (
    <section className="space-y-4" aria-label="Demand response summary">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {COUNTERS.map(({ key, label, icon: Icon }) => (
          <div key={key} className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-sm">{label}</span>
              <Icon className="h-4 w-4" />
            </div>
            <div className="mt-3 text-2xl font-semibold tabular-nums text-slate-900">
              {summary[key] ?? 0}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {FLEXIBILITY_METRICS.map(({ key, label, color }) => (
          <div key={key} className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-sm text-slate-500">{label}</div>
            <div className={`mt-2 text-xl font-semibold tabular-nums ${color}`}>
              {Number(summary[key] || 0).toFixed(1)}
              <span className="ml-1 text-sm font-normal text-slate-500">kW</span>
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm" aria-label="Grid impact">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="font-semibold text-slate-900">Grid impact</h3>
            <p className="mt-1 text-sm text-slate-500">Current operating metrics</p>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-4 sm:max-w-3xl sm:grid-cols-4 sm:gap-6">
            {GRID_METRICS.map(({ key, label }) => (
              <div key={key}>
                <div className="text-xs text-slate-500">{label}</div>
                <div className="mt-1 font-semibold tabular-nums text-slate-900">
                  {Number(summary[key] || 0).toFixed(2)} <span className="text-sm font-normal text-slate-500">MW</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {targetReduction > 0 && achievedReduction < targetReduction && (
          <div className="mt-5 border-t border-slate-200 pt-4">
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-slate-600">Target achievement</span>
              <span className="font-medium tabular-nums text-slate-800">{progress.toFixed(1)}%</span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-label="Target achievement"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="h-full rounded-full bg-blue-700 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
      </section>
    </section>
  );
}
