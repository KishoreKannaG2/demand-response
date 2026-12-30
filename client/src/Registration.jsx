import React, { useState, useEffect } from 'react';
import { X, Mail, User, Zap, Home, Sun, Battery, Truck, ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react';

const ASSET_CATEGORIES = [
  {
    key: 'v2g',
    label: 'V2G (Vehicle-to-Grid)',
    description: 'Electric vehicles & chargers that can export power back to the grid',
    icon: Truck,
    color: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    assets: [
      { type: 'v2g', name: 'V2G Fleet Charger', icon: Truck, defaultCap: 10.0, description: 'Commercial fleet charger with bidirectional power flow' },
      { type: 'ev', name: 'EV Charger (7.4 kW) - V2G Capable', icon: Zap, defaultCap: 7.4, description: 'Home charger with vehicle-to-grid capability' },
    ]
  },
  {
    key: 'demand-response',
    label: 'Demand Response',
    description: 'Appliances that reduce consumption during peak events',
    icon: Home,
    color: 'bg-blue-100 text-blue-700 border-blue-200',
    assets: [
      { type: 'residential', name: 'Residential Smart AC', icon: Home, defaultCap: 3.5, description: 'Wi-Fi enabled air conditioner with load shedding' },
      { type: 'commercial', name: 'Commercial HVAC System', icon: Home, defaultCap: 12.0, description: 'Building HVAC with demand response integration' },
      { type: 'ev', name: 'EV Charger (7.4 kW) - Smart Charging', icon: Zap, defaultCap: 7.4, description: 'Charger that pauses during peak demand' },
      { type: 'residential', name: 'Smart Water Heater', icon: Home, defaultCap: 4.5, description: 'Heat pump water heater with scheduling' },
      { type: 'residential', name: 'Pool Pump Controller', icon: Home, defaultCap: 2.0, description: 'Variable speed pump with DR scheduling' },
      { type: 'commercial', name: 'Industrial Refrigeration', icon: Home, defaultCap: 15.0, description: 'Cold storage with thermal inertia management' },
      { type: 'residential', name: 'Smart Thermostat', icon: Home, defaultCap: 3.0, description: 'Learning thermostat with utility DR programs' },
    ]
  },
  {
    key: 'solar-battery',
    label: 'Solar & Battery',
    description: 'Solar generation and battery storage systems',
    icon: Sun,
    color: 'bg-amber-100 text-amber-700 border-amber-200',
    assets: [
      { type: 'solar', name: 'Rooftop Solar Inverter', icon: Sun, defaultCap: 4.0, description: 'Grid-tied PV inverter with export capability' },
      { type: 'battery', name: 'Stationary Battery (10 kWh)', icon: Battery, defaultCap: 5.0, description: 'Home battery for backup and self-consumption' },
      { type: 'solar', name: 'Solar + Battery Hybrid System', icon: Sun, defaultCap: 8.0, description: 'Integrated PV + storage with smart export' },
    ]
  }
];

export default function Registration({ onRegister, onCancel, error: serverError }) {
  const [step, setStep] = useState(1); // 1: name/email, 2: category, 3: asset, 4: confirm
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    category: null,
    asset: null,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validateEmail = (email) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  };

  const validateStep = (stepNum) => {
    const newErrors = {};
    if (stepNum === 1) {
      if (!formData.name.trim()) newErrors.name = 'Name is required';
      if (!formData.email.trim()) newErrors.email = 'Email is required';
      else if (!validateEmail(formData.email)) newErrors.email = 'Please enter a valid email address';
    } else if (stepNum === 2) {
      if (!formData.category) newErrors.category = 'Please select a category';
    } else if (stepNum === 3) {
      if (!formData.asset) newErrors.asset = 'Please select an appliance/asset';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(3)) return;

    setSubmitting(true);
    try {
      const selectedAsset = formData.asset;
      const completeData = {
        name: formData.name,
        email: formData.email,
        category: formData.category,
        assetType: selectedAsset.type,
        assetName: selectedAsset.name,
        assetCategory: formData.category,
        defaultCap: selectedAsset.defaultCap,
      };
      onRegister(completeData);
    } catch (err) {
      console.error('Registration failed:', err);
      setErrors({ submit: 'Registration failed. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCategorySelect = (categoryKey) => {
    setFormData(prev => ({ ...prev, category: categoryKey, asset: null }));
  };

  const handleAssetSelect = (asset) => {
    setFormData(prev => ({ ...prev, asset }));
  };

  const getCategoryConfig = (key) => ASSET_CATEGORIES.find(c => c.key === key);

  // Calculate max height for the asset grid
  useEffect(() => {
    const updateMaxHeight = () => {
      const grid = document.querySelectorAll('.asset-grid .asset-card');
      grid.forEach(card => {
        card.style.height = `${card.querySelector('.asset-info')?.offsetHeight || 0}px`;
      });
    };
    updateMaxHeight();
    window.addEventListener('resize', updateMaxHeight);
    return () => window.removeEventListener('resize', updateMaxHeight);
  }, []);

  const renderStep1 = () => (
    <div className="space-y-6 p-4">
      <h3 className="text-lg font-semibold text-slate-900">Your Information</h3>
      <p className="text-sm text-slate-600">Enter your details to create an account.</p>

      <div className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1">
            Full Name
          </label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full rounded-md border px-3 py-2 pl-10 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 ${
                errors.name ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100' : 'border-slate-300'
              }`}
              placeholder="John Doe"
              disabled={submitting}
            />
          </div>
          {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
            Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="email"
              id="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className={`w-full rounded-md border px-3 py-2 pl-10 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 ${
                errors.email ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100' : 'border-slate-300'
              }`}
              placeholder="you@example.com"
              disabled={submitting}
            />
          </div>
          {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
        </div>

        {(errors.submit || serverError) && (
          <div className="rounded-md bg-rose-50 p-3 text-sm text-rose-800">
            {errors.submit || serverError}
          </div>
        )}
      </div>
    </div>
  );

  const renderStep2 = () => {
    const config = getCategoryConfig(formData.category);
    return (
      <div className="space-y-6 p-4">
        <h3 className="text-lg font-semibold text-slate-900">Select Category</h3>
        <p className="text-sm text-slate-600">What type of appliance or system do you have?</p>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {ASSET_CATEGORIES.map(cat => (
            <button
              key={cat.key}
              type="button"
              onClick={() => handleCategorySelect(cat.key)}
              className={`relative rounded-xl border-2 transition-all cursor-pointer text-left ${
                formData.category === cat.key
                  ? `border-emerald-600 bg-emerald-50 text-emerald-700`
                  : `border-slate-200 hover:border-slate-300 hover:bg-slate-50`}
              >
                <div className="flex items-start gap-3 px-2">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${cat.color}`}>
                    <cat.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-slate-900 truncate">{cat.label}</h4>
                    <p className="mt-1 text-xs text-slate-600 truncate">{cat.description}</p>
                  </div>
                </div>
                {formData.category === cat.key && (
                  <CheckCircle className="mt-1 h-5 w-5 text-emerald-600" />
                })
              </button>
            ))}
          </div>
        </div>

        {errors.category && <p className="text-sm text-rose-600">{errors.category}</p>}
      </div>
    );
  };

  const renderStep3 = () => {
    const config = getCategoryConfig(formData.category);
    if (!config) return <div className="p-4 text-sm text-slate-600">Please select a category first</div>;

    return (
      <div className="space-y-6 p-4">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <span className={`px-2 py-1 rounded-full ${config.color}`}>
            {config.label}
          </span>
        </div>
        <h3 className="text-lg font-semibold text-slate-900">Select Your Appliance</h3>
        <p className="text-sm text-slate-600">Choose the specific appliance or system you want to register.</p>

        <div className="asset-grid grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {config.assets.map(asset => (
            <div
              key={asset.type + asset.name}
              className="asset-card rounded-lg border border-slate-200 overflow-hidden group"
              style={{ height: '280px' }}
            >
              <div className="asset-header bg-white p-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${config.color}`}>
                  {config.icon && <config.icon className="h-5 w-5" />
                </div>
                <span className="text-xs text-slate-500 capitalize">{asset.type}</span>
              </div>
              <div className="asset-info p-3">
                <h4 className="font-medium text-slate-900">{asset.name}</h4>
                <p className="text-sm text-slate-600">{asset.description}</p>
                <p className="text-xs text-slate-500">Capacity: ~{asset.defaultCap} kW</p>
              </div>
            </div>
          ))}
        </div>

        {errors.asset && <p className="text-sm text-rose-600">{errors.asset}</p>}
      </div>
    );
  };

  const renderStep4 = () => {
    const config = getCategoryConfig(formData.category);
    const asset = formData.asset;
    return (
      <div className="space-y-6 p-4">
        <h3 className="text-lg font-semibold text-slate-900">Confirm Registration</h3>
        <p className="text-sm text-slate-600">Review your details and confirm to create your account.</p>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 space-y-4">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Account</p>
            <div className="mt-1 grid grid-cols-2 gap-2 text-sm">
              <div><span className="text-slate-500">Name:</span> <span className="font-medium text-slate-900">{formData.name}</span></div>
              <div><span className="text-slate-500">Email:</span> <span className="font-medium text-slate-900">{formData.email}</span></div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Appliance</p>
            <div className="mt-1 space-y-2">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-white border border-slate-200">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${config.color}`}>
                  {config.icon && <config.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium text-slate-900">{asset.name}</p>
                  <p className="text-sm text-slate-600">{asset.description}</p>
                  <p className="text-xs text-slate-500">Capacity: ~{asset.defaultCap} kW</p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <span className="px-2 py-1 rounded-full bg-slate-100">{config.label}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 rounded-md bg-amber-50 p-3 text-sm text-amber-800">
            <strong>What happens next:</strong> You'll receive DR event notifications by email. You can accept or decline participation for each event. Acceptance is optional.
          </div>
        </div>
      </div>
    );
  };

  const stepContent = {
    1: renderStep1,
    2: renderStep2,
    3: renderStep3,
    4: renderStep4,
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4">
      <div className="max-w-2xl mx-auto rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* Header with progress */}
        <div className="border-b border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Create Account</h2>
              <p className="mt-1 text-sm text-slate-600">Step {step} of 4</p>
            </div>
            <button
              onClick={onCancel}
              disabled={submitting}
              className="rounded-md p-2 transition-colors hover:bg-slate-100 flex items-center gap-1"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Progress indicator */}
          <div className="flex items-center justify-between">
            {[1, 2, 3, 4].map(s => (
              <div key={s} className="flex flex-col items-center">
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                  s < step ? 'bg-emerald-600 text-white' :
                  s === step ? 'bg-emerald-600 text-white' :
                  'bg-slate-200 text-slate-500'
                }`}>
                  {s < step ? <CheckCircle className="h-4 w-4" /> : s}
                </div>
                <p className={`mt-1 text-xs font-medium ${s <= step ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {['Info', 'Category', 'Appliance', 'Confirm'][s - 1]}
                </p>
                {s < 4 && (
                  <div className="h-1 w-full bg-emerald-200" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step content */}
        <div className="p-5">{stepContent[step]()}</div>

        {/* Navigation */}
        <div className="border-t border-slate-200 p-4">
          <div className="flex justify-between">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 1 || submitting}
              className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-6 py-2 text-sm font-medium text-white hover:bg-emerald-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}