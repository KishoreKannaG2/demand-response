import React, { useState } from 'react';
import {
  ChevronLeft,
  Home,
  Mail,
  Sun,
  Truck,
  User,
  X,
} from 'lucide-react';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ASSET_CATEGORIES = [
  {
    key: 'v2g',
    label: 'V2G (Vehicle-to-Grid)',
    description: 'Electric vehicles and chargers that can export power',
    icon: Truck,
    color: 'bg-emerald-100 text-emerald-700',
    assets: [
      { type: 'v2g', name: 'V2G Fleet Charger', defaultCap: 10, description: 'Commercial bidirectional fleet charger' },
      { type: 'ev', name: 'EV Charger (7.4 kW) - V2G Capable', defaultCap: 7.4, description: 'Home vehicle-to-grid charger' },
    ],
  },
  {
    key: 'demand-response',
    label: 'Demand Response',
    description: 'Appliances that reduce consumption during peak events',
    icon: Home,
    color: 'bg-blue-100 text-blue-700',
    assets: [
      { type: 'residential', name: 'Residential Smart AC', defaultCap: 3.5, description: 'Wi-Fi enabled air conditioner' },
      { type: 'commercial', name: 'Commercial HVAC System', defaultCap: 12, description: 'Building HVAC load shedding' },
      { type: 'ev', name: 'EV Charger (7.4 kW) - Smart Charging', defaultCap: 7.4, description: 'Charger that pauses during peaks' },
      { type: 'residential', name: 'Smart Water Heater', defaultCap: 4.5, description: 'Heat pump water heater scheduling' },
      { type: 'commercial', name: 'Industrial Refrigeration', defaultCap: 15, description: 'Cold storage load management' },
    ],
  },
  {
    key: 'solar-battery',
    label: 'Solar & Battery',
    description: 'Solar generation and battery storage systems',
    icon: Sun,
    color: 'bg-amber-100 text-amber-700',
    assets: [
      { type: 'solar', name: 'Rooftop Solar Inverter', defaultCap: 4, description: 'Grid-tied PV inverter' },
      { type: 'battery', name: 'Stationary Battery (10 kWh)', defaultCap: 5, description: 'Home battery storage' },
      { type: 'solar', name: 'Solar + Battery Hybrid System', defaultCap: 8, description: 'Integrated PV and storage' },
    ],
  },
];

export default function Registration({ onRegister, onCancel, error: serverError }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    category: null,
    asset: null,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validateStep = () => {
    const nextErrors = {};
    if (step === 1) {
      if (!formData.name.trim()) nextErrors.name = 'Name is required';
      if (!formData.email.trim()) nextErrors.email = 'Email is required';
      else if (!EMAIL_REGEX.test(formData.email)) nextErrors.email = 'Enter a valid email address';
      if (formData.password.length < 8) nextErrors.password = 'Password must be at least 8 characters';
      if (formData.confirmPassword !== formData.password) nextErrors.confirmPassword = 'Passwords do not match';
    } else if (step === 2 && !formData.category) {
      nextErrors.category = 'Select a category';
    } else if (step === 3 && !formData.asset) {
      nextErrors.asset = 'Select an appliance or asset';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep()) setStep((current) => current + 1);
  };

  const handleSubmit = () => {
    if (!validateStep()) return;
    setSubmitting(true);
    setErrors({});
    onRegister({
      name: formData.name,
      email: formData.email,
      password: formData.password,
      assetName: formData.asset.name,
      assetType: formData.asset.type,
      assetCategory: formData.category,
      defaultCap: formData.asset.defaultCap,
    });
    setSubmitting(false);
  };

  const selectedCategory = ASSET_CATEGORIES.find((category) => category.key === formData.category);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="max-h-[95vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Create participant account</h2>
            <p className="text-sm text-slate-500">Step {step} of 4</p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Close" className="rounded-md p-2 hover:bg-slate-100">
            <X className="h-5 w-5 text-slate-500" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 px-6 py-4">
          {['Account', 'Category', 'Asset', 'Confirm'].map((label, index) => (
            <div key={label} className={`h-2 rounded-full ${index + 1 <= step ? 'bg-emerald-600' : 'bg-slate-200'}`} title={label} />
          ))}
        </div>

        <div className="px-6 py-5">
          {step === 1 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Account details</h3>
              <label className="block text-sm font-medium">Full name
                <div className="relative mt-1">
                  <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full rounded-md border border-slate-300 py-2 pl-10 pr-3" />
                </div>
                {errors.name && <span className="text-xs text-rose-600">{errors.name}</span>}
              </label>
              <label className="block text-sm font-medium">Email
                <div className="relative mt-1">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full rounded-md border border-slate-300 py-2 pl-10 pr-3" />
                </div>
                {errors.email && <span className="text-xs text-rose-600">{errors.email}</span>}
              </label>
              <label className="block text-sm font-medium">Password
                <input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
                {errors.password && <span className="text-xs text-rose-600">{errors.password}</span>}
              </label>
              <label className="block text-sm font-medium">Confirm password
                <input type="password" value={formData.confirmPassword} onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
                {errors.confirmPassword && <span className="text-xs text-rose-600">{errors.confirmPassword}</span>}
              </label>
            </div>
          )}

          {step === 2 && (
            <div>
              <h3 className="text-lg font-semibold">Select asset category</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {ASSET_CATEGORIES.map((category) => (
                  <button key={category.key} type="button" onClick={() => setFormData({ ...formData, category: category.key, asset: null })} className={`rounded-lg border p-4 text-left ${formData.category === category.key ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200 hover:border-emerald-300'}`}>
                    <category.icon className="h-5 w-5 text-emerald-700" />
                    <div className="mt-2 font-medium">{category.label}</div>
                    <div className="mt-1 text-xs text-slate-500">{category.description}</div>
                  </button>
                ))}
              </div>
              {errors.category && <p className="mt-2 text-sm text-rose-600">{errors.category}</p>}
            </div>
          )}

          {step === 3 && selectedCategory && (
            <div>
              <h3 className="text-lg font-semibold">Select your asset</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {selectedCategory.assets.map((asset) => (
                  <button key={asset.name} type="button" onClick={() => setFormData({ ...formData, asset })} className={`rounded-lg border p-4 text-left ${formData.asset?.name === asset.name ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200 hover:border-emerald-300'}`}>
                    <div className="font-medium">{asset.name}</div>
                    <div className="mt-1 text-sm text-slate-500">{asset.description}</div>
                    <div className="mt-2 text-xs text-slate-500">Capacity: ~{asset.defaultCap} kW</div>
                  </button>
                ))}
              </div>
              {errors.asset && <p className="mt-2 text-sm text-rose-600">{errors.asset}</p>}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">Confirm registration</h3>
              <div className="rounded-lg bg-slate-50 p-4 text-sm">
                <div><strong>Name:</strong> {formData.name}</div>
                <div><strong>Email:</strong> {formData.email}</div>
                <div><strong>Category:</strong> {selectedCategory?.label}</div>
                <div><strong>Asset:</strong> {formData.asset?.name}</div>
              </div>
              <p className="text-sm text-slate-600">Your password is stored as a secure hash. It is never shown to the admin.</p>
            </div>
          )}

          {(errors.submit || serverError) && <div className="mt-4 rounded-md bg-rose-50 p-3 text-sm text-rose-800">{errors.submit || serverError}</div>}
        </div>

        <div className="flex justify-between border-t border-slate-200 px-6 py-4">
          <button type="button" onClick={() => setStep((current) => current - 1)} disabled={step === 1} className="inline-flex items-center gap-2 rounded-md border px-4 py-2 disabled:opacity-40">
            <ChevronLeft className="h-4 w-4" /> Back
          </button>
          {step < 4 ? (
            <button type="button" onClick={handleNext} className="rounded-md bg-blue-700 px-5 py-2 text-sm font-medium text-white">Next</button>
          ) : (
            <button type="button" onClick={handleSubmit} disabled={submitting} className="rounded-md bg-emerald-700 px-5 py-2 text-sm font-medium text-white disabled:opacity-50">
              {submitting ? 'Creating...' : 'Create account'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
