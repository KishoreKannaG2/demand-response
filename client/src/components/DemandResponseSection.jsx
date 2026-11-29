import React from 'react';
import { ArrowDown, Gauge } from 'lucide-react';

function formatKw(value) {
  return `${Number(value || 0).toFixed(2)} kW`;
}

export default function DemandResponseSection({ users = [] }) {
  const participants = users.filter((user) => !user.canExportToGrid);
  const activeParticipants = participants.filter(
    (user) => user.responseStatus === 'ACTIVE' && Number(user.actualReduction) > 0,
  );
  const totalReduction = participants.reduce(
    (total, user) => total + Number(user.actualReduction || 0),
    0,
  );
  const totalBaselineLoad = participants.reduce(
    (total, user) => total + Number(user.originalLoad || 0),
    0,
  );
  const totalCurrentLoad = participants.reduce(
    (total, user) => total + Number(user.currentLoad || 0),
    0,
  );

  return (
    <section className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-emerald-50 text-emerald-700">
            <Gauge className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">Demand response</h3>
            <p className="mt-1 text-sm text-slate-500">
              Customer sites reduce consumption from baseline; these values are load reduction, not electricity exported to the grid.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 border-b border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
        <div className="rounded border border-slate-200 bg-white px-4 py-3">
          <div className="text-xs text-slate-500">Load reduced</div>
          <div className="mt-1 text-lg font-semibold tabular-nums text-emerald-700">{formatKw(totalReduction)}</div>
        </div>
        <div className="rounded border border-slate-200 bg-white px-4 py-3">
          <div className="text-xs text-slate-500">Active load responses</div>
          <div className="mt-1 text-lg font-semibold tabular-nums text-slate-900">
            {activeParticipants.length} / {participants.length}
          </div>
        </div>
        <div className="rounded border border-slate-200 bg-white px-4 py-3">
          <div className="text-xs text-slate-500">Site load, baseline → current</div>
          <div className="mt-1 text-lg font-semibold tabular-nums text-slate-900">
            {formatKw(totalBaselineLoad)} <span className="text-slate-400">→</span> {formatKw(totalCurrentLoad)}
          </div>
        </div>
      </div>

      {participants.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-slate-500">
          No demand-response load participants are in this scenario.
        </p>
      ) : (
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          {participants.map((user) => {
            const reduction = Number(user.actualReduction || 0);
            const requested = Number(user.requestedReduction || 0);
            const progress = requested > 0 ? Math.min((reduction / requested) * 100, 100) : 0;
            const isReducingLoad = user.responseStatus === 'ACTIVE' && reduction > 0;

            return (
              <article key={user.id} className="rounded border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="truncate text-sm font-medium text-slate-900">{user.name}</h4>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{user.connectedAsset}</p>
                  </div>
                  <span className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-medium ${
                    isReducingLoad ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {isReducingLoad ? 'Reducing load' : user.responseStatus.replaceAll('_', ' ').toLowerCase()}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
                  <span>Site load</span>
                  <span className="tabular-nums">
                    {Number(user.originalLoad || 0).toFixed(1)} → {Number(user.currentLoad || 0).toFixed(1)} kW
                  </span>
                </div>

                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all"
                    style={{ width: `${progress}%` }}
                    role="progressbar"
                    aria-label={`${user.name} load reduction`}
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <ArrowDown className="h-3.5 w-3.5 text-emerald-700" />
                    Requested {formatKw(requested)}
                  </span>
                  <span className="font-semibold tabular-nums text-emerald-700">{formatKw(reduction)}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
