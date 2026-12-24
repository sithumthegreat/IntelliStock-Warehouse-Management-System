import { useEffect, useMemo, useState } from 'react';
import {
  fetchProducts,
  fetchScenarios,
  createScenario,
  toggleArchiveScenario,
  deleteScenario,
} from '../api/ScenarioApi';

const DEFAULT_DEMAND_CHANGE = 10;
const DEFAULT_LEAD_TIME_CHANGE = 0;
const BASE_MONTHLY_DEMAND = 100;
const BASE_UNIT_COST = 450;
const HOLDING_COST_RATE = 0.2;
const MONTHS_PER_YEAR = 12;
const BASE_ORDER_COST = 1800;
const LEAD_TIME_COST_FACTOR = 150;
const SHORTAGE_PENALTY_FACTOR = 0.35;
const HIGH_RISK_THRESHOLD = 0.6;
const MEDIUM_RISK_THRESHOLD = 0.3;

const OFFLINE_FALLBACK_PRODUCTS = [
  { productId: 'FALLBACK-001', productName: 'Sample Product (Offline Mode)', unitCost: BASE_UNIT_COST },
];

function getRiskLabel(score) {
  if (score >= HIGH_RISK_THRESHOLD) return 'High';
  if (score >= MEDIUM_RISK_THRESHOLD) return 'Medium';
  return 'Low';
}

function getRiskColor(label) {
  if (label === 'High') return 'text-red-600';
  if (label === 'Medium') return 'text-amber-600';
  return 'text-emerald-600';
}

export default function WhatIfSimulator() {
  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [isLiveData, setIsLiveData] = useState(true);

  const [demandChangePercent, setDemandChangePercent] = useState(DEFAULT_DEMAND_CHANGE);
  const [leadTimeChangeDays, setLeadTimeChangeDays] = useState(DEFAULT_LEAD_TIME_CHANGE);

  const [scenarioName, setScenarioName] = useState('');
  const [description, setDescription] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [scenarios, setScenarios] = useState([]);
  const [activeScenario, setActiveScenario] = useState(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingScenarios, setIsLoadingScenarios] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Load live products from the database on mount
  useEffect(() => {
    let active = true;
    fetchProducts()
      .then((data) => {
        if (!active) return;
        setProducts(data);
        setIsLiveData(true);
        if (data.length > 0) {
          setSelectedProductId(data[0].productId || data[0].id || '');
        }
      })
      .catch(() => {
        if (!active) return;
        setProducts(OFFLINE_FALLBACK_PRODUCTS);
        setSelectedProductId(OFFLINE_FALLBACK_PRODUCTS[0].productId);
        setIsLiveData(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadScenarios = async (archivedFlag = showArchived) => {
    setIsLoadingScenarios(true);
    try {
      const data = await fetchScenarios(archivedFlag);
      setScenarios(data);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
      setScenarios([]);
    } finally {
      setIsLoadingScenarios(false);
    }
  };

  useEffect(() => {
    setActiveScenario(null);
    loadScenarios(showArchived);
  }, [showArchived]);

  const selectedProduct = useMemo(
    () =>
      products.find((p) => String(p.productId || p.id) === String(selectedProductId)) || null,
    [products, selectedProductId]
  );

  // Live calculation from current slider values
  const liveSimulation = useMemo(() => {
    const unitCost = Number(selectedProduct?.unitCost || selectedProduct?.unit_cost) || BASE_UNIT_COST;
    const demandMultiplier = 1 + demandChangePercent / 100;
    const projectedDemand = Math.max(1, Math.round(BASE_MONTHLY_DEMAND * demandMultiplier));

    const simulatedHoldingCost = Math.round(
      (projectedDemand * unitCost * HOLDING_COST_RATE) / MONTHS_PER_YEAR
    );
    const simulatedProcurementCost = Math.round(
      projectedDemand * unitCost + BASE_ORDER_COST + Math.max(0, leadTimeChangeDays) * LEAD_TIME_COST_FACTOR
    );
    const riskRaw = Math.max(
      0,
      Math.min(1, 0.2 + Math.max(0, demandChangePercent) / 200 + Math.max(0, leadTimeChangeDays) / 40)
    );
    const stockoutRiskScore = Number(riskRaw.toFixed(2));
    const simulatedShortageCost = Math.round(
      projectedDemand * unitCost * SHORTAGE_PENALTY_FACTOR * stockoutRiskScore
    );
    const simulatedTotalCost =
      simulatedHoldingCost + simulatedShortageCost + simulatedProcurementCost;

    return {
      projectedDemand,
      simulatedHoldingCost,
      simulatedShortageCost,
      simulatedProcurementCost,
      simulatedTotalCost,
      stockoutRiskScore,
      riskLabel: getRiskLabel(stockoutRiskScore),
    };
  }, [selectedProduct, demandChangePercent, leadTimeChangeDays]);

  // Display either the clicked saved scenario's stored results or the live simulation
  const displayedMetrics = useMemo(() => {
    if (!activeScenario) return liveSimulation;

    const savedResult = activeScenario.results?.[0];
    if (!savedResult) return liveSimulation;

    const demandParam = activeScenario.parameters?.find(
      (p) => p.parameterName === 'DEMAND_MULTIPLIER'
    );
    const multiplier = demandParam ? Number(demandParam.simulatedValue) : 1 + demandChangePercent / 100;
    const stockoutRiskScore =
      savedResult.stockoutRiskScore != null ? Number(savedResult.stockoutRiskScore) : 0;

    return {
      projectedDemand: Math.max(1, Math.round(BASE_MONTHLY_DEMAND * multiplier)),
      simulatedHoldingCost: Math.round(Number(savedResult.simulatedHoldingCost)),
      simulatedShortageCost: Math.round(Number(savedResult.simulatedShortageCost)),
      simulatedProcurementCost: Math.round(Number(savedResult.simulatedProcurementCost)),
      simulatedTotalCost: Math.round(Number(savedResult.simulatedTotalCost)),
      stockoutRiskScore,
      riskLabel: getRiskLabel(stockoutRiskScore),
    };
  }, [activeScenario, liveSimulation, demandChangePercent]);

  const maxBarCost = Math.max(
    displayedMetrics.simulatedHoldingCost,
    displayedMetrics.simulatedShortageCost,
    displayedMetrics.simulatedProcurementCost,
    1
  );

  const handleReset = () => {
    setActiveScenario(null);
    setDemandChangePercent(0);
    setLeadTimeChangeDays(0);
  };

  const handleSelectScenario = (scenario) => {
    if (activeScenario?.scenarioId === scenario.scenarioId) {
      handleReset();
      return;
    }

    setActiveScenario(scenario);

    const demandParam = scenario.parameters?.find((p) => p.parameterName === 'DEMAND_MULTIPLIER');
    const leadTimeParam = scenario.parameters?.find(
      (p) =>
        p.parameterName === 'LEAD_TIME_CHANGE_DAYS' ||
        p.parameterName === 'LEAD_TIME_DAYS'
    );

    setDemandChangePercent(
      demandParam ? Math.round((Number(demandParam.simulatedValue) - 1) * 100) : 0
    );
    setLeadTimeChangeDays(leadTimeParam ? Number(leadTimeParam.simulatedValue) : 0);

    if (demandParam?.productId) {
      setSelectedProductId(demandParam.productId);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleControlChange = (setter) => (value) => {
    if (activeScenario) setActiveScenario(null);
    setter(value);
  };

  const handleSaveScenario = async (e) => {
    e.preventDefault();
    if (!scenarioName.trim()) {
      setFeedback({ type: 'error', message: 'Please enter a scenario name before saving.' });
      return;
    }

    setIsSaving(true);
    setFeedback({ type: '', message: '' });

    try {
      const productName = selectedProduct?.productName || selectedProduct?.name || 'All Products';
      const defaultDesc = `${productName} • Demand ${demandChangePercent >= 0 ? '+' : ''}${demandChangePercent}%, Lead Time ${leadTimeChangeDays >= 0 ? '+' : ''}${leadTimeChangeDays}d`;

      await createScenario({
        scenarioName: scenarioName.trim(),
        description: description.trim() || defaultDesc,
        productId: selectedProductId || 'all',
        demandChangePercent,
        leadTimeChangeDays,
        results: [
          {
            productId:
              selectedProductId && !selectedProductId.startsWith('FALLBACK')
                ? selectedProductId
                : null,
            simulatedHoldingCost: liveSimulation.simulatedHoldingCost,
            simulatedShortageCost: liveSimulation.simulatedShortageCost,
            simulatedProcurementCost: liveSimulation.simulatedProcurementCost,
            simulatedTotalCost: liveSimulation.simulatedTotalCost,
            stockoutRiskScore: liveSimulation.stockoutRiskScore,
          },
        ],
      });

      setScenarioName('');
      setDescription('');
      setActiveScenario(null);
      setFeedback({ type: 'success', message: 'Scenario saved successfully.' });
      setShowArchived(false);
      await loadScenarios(false);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleArchiveToggle = async (e, scenarioId, archiveNext) => {
    e.stopPropagation();
    setFeedback({ type: '', message: '' });
    try {
      await toggleArchiveScenario(scenarioId, archiveNext);
      if (activeScenario?.scenarioId === scenarioId) setActiveScenario(null);
      setFeedback({
        type: 'success',
        message: archiveNext ? 'Scenario archived.' : 'Scenario restored to active list.',
      });
      await loadScenarios(showArchived);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleDelete = async (e, scenarioId) => {
    e.stopPropagation();
    if (!window.confirm('Permanently delete this scenario? This cannot be undone.')) return;
    setFeedback({ type: '', message: '' });
    try {
      await deleteScenario(scenarioId);
      if (activeScenario?.scenarioId === scenarioId) setActiveScenario(null);
      setFeedback({ type: 'success', message: 'Scenario deleted permanently.' });
      await loadScenarios(showArchived);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header matching Analytics Overview */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[28px] font-extrabold tracking-tight text-slate-900 leading-tight">
              What-If Simulator
            </h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                isLiveData
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}
            >
              {isLiveData ? 'Live Data' : 'Offline Sample'}
            </span>
            {activeScenario && (
              <span className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                Viewing: {activeScenario.scenarioName}
                <button
                  type="button"
                  onClick={handleReset}
                  className="underline hover:text-blue-900"
                >
                  Reset
                </button>
              </span>
            )}
          </div>
          <p className="text-[13px] text-slate-500 mt-1">
            Simulate demand and lead time changes using live product data and manage saved scenarios.
          </p>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback.message && (
        <div
          className={`px-4 py-2.5 rounded-xl text-sm border ${
            feedback.type === 'error'
              ? 'bg-red-50 text-red-700 border-red-200'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* 1. Simulation Controls + Cost Breakdown (Aligned equal height, zero awkward gap) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <form
          onSubmit={handleSaveScenario}
          className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-5 flex flex-col justify-between"
        >
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Simulation Controls</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust product, demand, and supplier lead time to recalculate projected impact.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Product
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => handleControlChange(setSelectedProductId)(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {products.map((p) => {
                  const id = p.productId || p.id;
                  const name = p.productName || p.name || id;
                  return (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="font-semibold text-slate-700">Demand Change (%)</span>
                  <span className="text-blue-600 font-bold">
                    {demandChangePercent >= 0 ? `+${demandChangePercent}%` : `${demandChangePercent}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min="-90"
                  max="300"
                  value={demandChangePercent}
                  onChange={(e) => handleControlChange(setDemandChangePercent)(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="font-semibold text-slate-700">Lead Time Change (Days)</span>
                  <span className="text-blue-600 font-bold">
                    {leadTimeChangeDays >= 0 ? `+${leadTimeChangeDays}` : leadTimeChangeDays} days
                  </span>
                </div>
                <input
                  type="range"
                  min="-30"
                  max="90"
                  value={leadTimeChangeDays}
                  onChange={(e) => handleControlChange(setLeadTimeChangeDays)(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Scenario name (e.g., Peak Season +25%)"
                value={scenarioName}
                maxLength={120}
                onChange={(e) => setScenarioName(e.target.value)}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                placeholder="Optional note / description"
                value={description}
                maxLength={500}
                onChange={(e) => setDescription(e.target.value)}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSaving || !scenarioName.trim()}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : 'Save Scenario'}
              </button>
            </div>
          </div>
        </form>

        {/* Cost Breakdown Card (Matches height + total footer) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col h-full">
          <div>
            <h2 className="text-base font-bold text-slate-900">Cost Breakdown</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeScenario ? 'Saved scenario LKR impact' : 'Projected LKR impact by category'}
            </p>
          </div>

          <div className="flex-1 flex flex-col justify-evenly py-2">
            {[
              { label: 'Procurement', value: displayedMetrics.simulatedProcurementCost, color: 'bg-blue-600' },
              { label: 'Shortage Risk', value: displayedMetrics.simulatedShortageCost, color: 'bg-emerald-500' },
              { label: 'Holding Cost', value: displayedMetrics.simulatedHoldingCost, color: 'bg-sky-400' },
            ].map((item) => {
              const pct = Math.max(4, Math.round((item.value / maxBarCost) * 100));
              return (
                <div key={item.label}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-600">{item.label}</span>
                    <span className="font-bold text-slate-900">Rs. {item.value.toLocaleString()}</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.color} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Projected Cost</span>
            <span className="text-base font-extrabold text-slate-900">
              Rs. {displayedMetrics.simulatedTotalCost.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* 2. 4-Card KPI Results Grid (Displays live or selected saved scenario) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-slate-500">Projected demand</p>
          <p className="text-[26px] font-extrabold text-slate-900 mt-2 tracking-tight">
            {displayedMetrics.projectedDemand} units
          </p>
          <p className="text-xs font-medium text-emerald-600 mt-2">
            {demandChangePercent >= 0 ? `+${demandChangePercent}%` : `${demandChangePercent}%`} vs baseline
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-slate-500">Total projected cost</p>
          <p className="text-[26px] font-extrabold text-slate-900 mt-2 tracking-tight">
            Rs. {displayedMetrics.simulatedTotalCost.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-2">Holding + shortage + procurement</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-slate-500">Holding & shortage cost</p>
          <p className="text-[26px] font-extrabold text-slate-900 mt-2 tracking-tight">
            Rs. {(displayedMetrics.simulatedHoldingCost + displayedMetrics.simulatedShortageCost).toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Rs. {displayedMetrics.simulatedHoldingCost.toLocaleString()} holding · Rs.{' '}
            {displayedMetrics.simulatedShortageCost.toLocaleString()} shortage
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-slate-500">Stockout risk</p>
          <p className={`text-[26px] font-extrabold mt-2 tracking-tight ${getRiskColor(displayedMetrics.riskLabel)}`}>
            {displayedMetrics.riskLabel}
          </p>
          <p className="text-xs text-slate-500 mt-2">Risk score: {displayedMetrics.stockoutRiskScore}</p>
        </div>
      </div>

      {/* 3. Saved Scenarios */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Saved Scenarios
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any scenario to load its saved results into the Cost Breakdown and KPI cards above.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowArchived(false)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                !showArchived
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setShowArchived(true)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                showArchived
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Archived
            </button>
          </div>
        </div>

        {isLoadingScenarios ? (
          <p className="text-sm text-slate-500">Loading scenarios...</p>
        ) : scenarios.length === 0 ? (
          <p className="text-sm text-slate-500">
            No {showArchived ? 'archived' : 'active'} scenarios found.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {scenarios.map((s) => {
              const isSelected = activeScenario?.scenarioId === s.scenarioId;

              return (
                <div key={s.scenarioId} className="py-2.5">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectScenario(s)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectScenario(s);
                      }
                    }}
                    className={`flex flex-wrap items-center justify-between gap-4 rounded-xl px-3 py-2.5 cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/70 border border-blue-200' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {s.scenarioName}
                      </p>
                      {s.description && (
                        <p className="text-xs text-slate-500 mt-0.5">{s.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-semibold text-blue-600 mr-1">
                        {isSelected ? 'Showing above' : 'Load results'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleArchiveToggle(e, s.scenarioId, !showArchived)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {showArchived ? 'Restore' : 'Archive'}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, s.scenarioId)}
                        className="px-3 py-1.5 rounded-lg border border-red-200 bg-white text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}