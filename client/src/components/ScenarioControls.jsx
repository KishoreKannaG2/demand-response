import React, { useState } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';

const SLIDERS = [
  { key: 'gridDemand', label: 'Grid demand', min: 400, max: 800, step: 10, unit: 'MW' },
  { key: 'gridSupply', label: 'Grid supply', min: 400, max: 800, step: 10, unit: 'MW' },
  { key: 'solarGen', label: 'Solar generation', min: 20, max: 150, step: 5, unit: 'MW' },
  { key: 'evLoad', label: 'EV charging load', min: 10, max: 80, step: 5, unit: 'MW' },
  { key: 'batteryAvail', label: 'Battery available', min: 5, max: 50, step: 5, unit: 'MW' },
  { key: 'targetReduction', label: 'Target reduction', min: 50, max: 300, step: 10, unit: 'kW' },
];

const OVERVIEW_FIELDS = [
  { key: 'gridDemand', label: 'Grid demand', unit: 'MW' },
  { key: 'gridSupply', label: 'Grid supply', unit: 'MW' },
  { key: 'participationRate', label: 'Participation', unit: '%' },
  { key: 'eventDuration', label: 'Event duration', unit: 'sec' },
];

export default function ScenarioControls({ scenario, onScenarioChange, onGenerateNew, disabled = false }) {
  const [showSliders, setShowSliders] = useState(false);

  const handleSliderChange = (key, value) => {
    onScenarioChange(key, Number(value));
  };

  return (
    <section className="rounded-md border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-semibold text-slate-900">Scenario configuration</h3>
          <p className="mt-1 text-sm text-slate-500">Set operating assumptions for the simulation.</p>
          {scenario.gridSupply >= scenario.gridDemand && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
              <span>⚠</span> Supply ≥ Demand — no deficit to mitigate
            </div>
          )}
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setShowSliders((visible) => !visible)}
          className="inline-flex items-center gap-2 self-start rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
        >
          <SlidersHorizontal className="h-4 w-4" />
          {showSliders ? 'Close settings' : 'Edit settings'}
        </button>
      </div>

      <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 sm:grid-cols-4 sm:divide-y-0">
        {OVERVIEW_FIELDS.map(({ key, label, unit }) => (
          <div key={key} className="px-5 py-4">
            <div className="text-sm text-slate-500">{label}</div>
            <div className="mt-1 text-xl font-semibold tabular-nums text-slate-900">
              {scenario[key]} <span className="text-sm font-normal text-slate-500">{unit}</span>
            </div>
          </div>
        ))}
      </div>

      {showSliders && (
        <div className="border-t border-slate-200 px-5 py-5">
          <div className="grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
            {SLIDERS.map(({ key, label, min, max, step, unit }) => (
              <label key={key} className="block">
                <span className="flex items-center justify-between gap-4 text-sm">
                  <span className="font-medium text-slate-700">{label}</span>
                  <span className="tabular-nums text-slate-600">{scenario[key]} {unit}</span>
                </span>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={scenario[key]}
                  disabled={disabled}
                  onChange={(event) => handleSliderChange(key, event.target.value)}
                  className="mt-3 h-2 w-full cursor-pointer accent-blue-700 disabled:cursor-not-allowed"
                />
              </label>
            ))}
          </div>

          <label className="mt-5 block max-w-md">
            <span className="flex items-center justify-between gap-4 text-sm">
              <span className="font-medium text-slate-700">Reward rate</span>
              <span className="tabular-nums text-slate-600">₹{scenario.rewardRate} / kWh</span>
            </span>
            <input
              type="range"
              min={5}
              max={50}
              step={5}
              value={scenario.rewardRate}
              disabled={disabled}
              onChange={(event) => handleSliderChange('rewardRate', event.target.value)}
              className="mt-3 h-2 w-full cursor-pointer accent-blue-700 disabled:cursor-not-allowed"
            />
          </label>

          <div className="mt-6 border-t border-slate-200 pt-4">
            <button
              type="button"
              disabled={disabled}
              onClick={onGenerateNew}
              className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-3 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              Generate new scenario
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
