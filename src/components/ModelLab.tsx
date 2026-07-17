import { useState, useEffect } from "react";
import { Settings, Cpu, ToggleLeft, ToggleRight, Sparkles, AlertCircle, HelpCircle } from "lucide-react";
import { SimulationParams, FactorDefinition } from "../types";

const FACTORS_POOL: FactorDefinition[] = [
  { id: "EarningsYield", name: "Earnings Yield", family: "Value", description: "TTM earnings / price (cheapness indicator)", direction: 1 },
  { id: "ROE", name: "Return on Equity", family: "Quality", description: "Return on equity (profitability indicator)", direction: 1 },
  { id: "EPS_Rev_3m", name: "3m EPS Revision", family: "Growth", description: "3-month consensus EPS estimate revision", direction: 1 },
  { id: "mom_12_1", name: "12-1m Momentum", family: "Momentum", description: "Trailing return excluding last month's correction", direction: 1 },
  { id: "idio_vol", name: "Idiosyncratic Volatility", family: "Low-risk", description: "Volatility of residual stock returns (low risk anomaly)", direction: -1 },
  { id: "adv_20", name: "20d Average Value", family: "Flow", description: "Average daily turnover as a tradeability proxy", direction: 1 },
];

interface ModelLabProps {
  levelId: number;
  onRunSimulation: (params: SimulationParams) => void;
  isSimulating: boolean;
}

export default function ModelLab({
  levelId,
  onRunSimulation,
  isSimulating,
}: ModelLabProps) {
  // Setup default parameters depending on Level ID
  const [factors, setFactors] = useState<{ [id: string]: number }>({
    mom_12_1: 1.0,
  });
  const [useNeutralisation, setUseNeutralisation] = useState(false);
  const [calibration, setCalibration] = useState<"none" | "platt" | "isotonic">("none");
  const [conformalAlpha, setConformalAlpha] = useState(0.2);
  const [modelChoice, setModelChoice] = useState<"composite" | "lightgbm" | "ensemble">("composite");
  const [rebalancePeriod, setRebalancePeriod] = useState(1);
  const [transactionCost, setTransactionCost] = useState(25);
  const [optunaEnabled, setOptunaEnabled] = useState(false);

  // Sync Level specific defaults
  useEffect(() => {
    if (levelId === 1) {
      setFactors({ mom_12_1: 1.0 });
      setUseNeutralisation(false);
      setCalibration("none");
      setModelChoice("composite");
    } else if (levelId === 2) {
      setFactors({ mom_12_1: 0.4, EarningsYield: 0.3, ROE: 0.3 });
      setUseNeutralisation(true);
      setCalibration("none");
      setModelChoice("composite");
    } else if (levelId === 3) {
      setFactors({ mom_12_1: 0.3, EarningsYield: 0.3, ROE: 0.4 });
      setUseNeutralisation(true);
      setCalibration("isotonic");
      setModelChoice("composite");
    } else if (levelId === 4) {
      setFactors({ mom_12_1: 0.4, ROE: 0.3, EPS_Rev_3m: 0.3 });
      setUseNeutralisation(true);
      setCalibration("isotonic");
      setModelChoice("lightgbm");
    } else if (levelId >= 5) {
      setFactors({ mom_12_1: 0.3, ROE: 0.3, EarningsYield: 0.2, EPS_Rev_3m: 0.2 });
      setUseNeutralisation(true);
      setCalibration("isotonic");
      setModelChoice("ensemble");
    }
  }, [levelId]);

  const handleFactorWeightChange = (id: string, value: number) => {
    setFactors((prev) => ({
      ...prev,
      [id]: parseFloat(value.toFixed(2)),
    }));
  };

  const handleToggleFactor = (id: string) => {
    setFactors((prev) => {
      const updated = { ...prev };
      if (id in updated) {
        delete updated[id];
      } else {
        updated[id] = 1.0;
      }
      return updated;
    });
  };

  const triggerSimulation = () => {
    onRunSimulation({
      levelId,
      factors,
      useNeutralisation,
      winsorisationStd: 3.0,
      calibrationMethod: calibration,
      conformalAlpha,
      modelChoice,
      rebalancePeriod,
      transactionCostBps: transactionCost,
      optunaEnabled,
    });
  };

  return (
    <div id="model-lab-root" className="bg-[#0D0D0D] border border-[#1F1F1F] rounded-xl p-6">
      <div className="flex items-center gap-2 mb-5">
        <Cpu className="w-5 h-5 text-emerald-400" />
        <h2 className="text-lg font-serif italic text-white">Model Development Lab</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Factors and Weight Selection */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-2">
            <span className="text-xs font-mono font-bold text-neutral-400 uppercase tracking-wider">
              Factor Exposure Universe (Nifty 500)
            </span>
            <span className="text-[10px] text-neutral-500 font-sans">
              Click toggle to include factor in engine
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {FACTORS_POOL.map((factor) => {
              const isIncluded = factor.id in factors;
              const currentWeight = factors[factor.id] || 0.0;

              return (
                <div
                  key={factor.id}
                  id={`factor-row-${factor.id}`}
                  className={`border rounded-xl p-4 transition-all ${
                    isIncluded
                      ? "bg-[#121212] border-emerald-500/20 shadow-sm"
                      : "bg-[#050505] border-[#1F1F1F] text-neutral-500"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                          factor.family === "Value" ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" :
                          factor.family === "Momentum" ? "bg-blue-500/10 text-blue-400 border border-blue-500/20" :
                          factor.family === "Quality" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
                          factor.family === "Growth" ? "bg-purple-500/10 text-purple-400 border border-purple-500/20" :
                          "bg-neutral-800 text-neutral-400 border border-[#1F1F1F]"
                        }`}>
                          {factor.family}
                        </span>
                        <h4 className="text-sm font-semibold text-white">{factor.name}</h4>
                      </div>
                      <p className="text-[11px] text-neutral-455 mt-1 mr-4 leading-normal">{factor.description}</p>
                    </div>

                    <button
                      id={`factor-toggle-btn-${factor.id}`}
                      onClick={() => handleToggleFactor(factor.id)}
                      className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {isIncluded ? (
                        <ToggleRight className="w-8 h-8 text-emerald-500" />
                      ) : (
                        <ToggleLeft className="w-8 h-8 text-neutral-800" />
                      )}
                    </button>
                  </div>

                  {isIncluded && (
                    <div className="mt-4 pt-3 border-t border-[#1F1F1F]/60 flex items-center gap-4">
                      <div className="flex-1">
                        <div className="flex justify-between text-[11px] font-mono text-neutral-400 mb-1">
                          <span>Alpha Weight</span>
                          <span>{currentWeight.toFixed(2)}x</span>
                        </div>
                        <input
                          id={`factor-slider-${factor.id}`}
                          type="range"
                          min="0.1"
                          max="2.0"
                          step="0.05"
                          value={currentWeight}
                          onChange={(e) => handleFactorWeightChange(factor.id, parseFloat(e.target.value))}
                          className="w-full h-1 bg-neutral-800 rounded appearance-none cursor-pointer accent-emerald-500"
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Hyperparameters and Compliance Controls */}
        <div className="lg:col-span-5 flex flex-col gap-5 bg-[#050505] p-5 border border-[#1F1F1F] rounded-xl">
          <div className="flex items-center gap-2 border-b border-[#1F1F1F] pb-2">
            <Settings className="w-4 h-4 text-neutral-450" />
            <span className="text-xs font-mono font-bold text-neutral-400 uppercase tracking-wider">
              Model Configuration
            </span>
          </div>

          {/* Model Choice */}
          <div>
            <label className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider block mb-2">
              Cross-Sectional Model
            </label>
            <div className="grid grid-cols-3 gap-2">
              {["composite", "lightgbm", "ensemble"].map((mode) => (
                <button
                  key={mode}
                  id={`model-choice-btn-${mode}`}
                  onClick={() => setModelChoice(mode as any)}
                  className={`text-xs py-2 px-1 rounded border font-mono capitalize transition-all cursor-pointer ${
                    modelChoice === mode
                      ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400 font-bold"
                      : "bg-[#080808] border-[#1F1F1F] text-neutral-400 hover:border-neutral-700"
                  }`}
                >
                  {mode === "lightgbm" ? "LightGBM" : mode}
                </button>
              ))}
            </div>
          </div>

          {/* Sector & Size Neutralisation */}
          <div className="flex items-center justify-between bg-[#080808] p-3 rounded border border-[#1F1F1F]">
            <div>
              <span className="text-xs font-semibold text-neutral-200 block">Sector & Size Neutralisation</span>
              <span className="text-[10px] text-neutral-400 block mt-0.5 leading-snug">
                OLS-residualise exposures cross-sectionally to suppress systematic biases
              </span>
            </div>
            <button
              id="neutralisation-toggle-btn"
              onClick={() => setUseNeutralisation(!useNeutralisation)}
              className="text-neutral-450 hover:text-white transition-all cursor-pointer"
            >
              {useNeutralisation ? (
                <ToggleRight className="w-8 h-8 text-emerald-500" />
              ) : (
                <ToggleLeft className="w-8 h-8 text-neutral-800" />
              )}
            </button>
          </div>

          {/* Calibration Method */}
          <div>
            <label className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider block mb-2">
              Probability Calibration Map
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "none", name: "None" },
                { id: "platt", name: "Platt Scale" },
                { id: "isotonic", name: "Isotonic" },
              ].map((cal) => (
                <button
                  key={cal.id}
                  id={`calib-choice-btn-${cal.id}`}
                  onClick={() => setCalibration(cal.id as any)}
                  className={`text-xs py-2 px-1 rounded border font-mono transition-all cursor-pointer ${
                    calibration === cal.id
                      ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400 font-bold"
                      : "bg-[#080808] border-[#1F1F1F] text-neutral-400 hover:border-neutral-700"
                  }`}
                >
                  {cal.name}
                </button>
              ))}
            </div>
          </div>

          {/* Conformal Target Error Rate */}
          <div>
            <div className="flex justify-between text-[11px] font-mono text-neutral-400 mb-1.5">
              <span className="uppercase tracking-wider">Conformal Error Rate (α)</span>
              <span className="text-emerald-400 font-bold">{Math.round((1 - conformalAlpha) * 100)}% Confidence Set</span>
            </div>
            <input
              id="conformal-alpha-slider"
              type="range"
              min="0.05"
              max="0.4"
              step="0.05"
              value={conformalAlpha}
              onChange={(e) => setConformalAlpha(parseFloat(e.target.value))}
              className="w-full h-1 bg-neutral-800 rounded appearance-none cursor-pointer accent-emerald-500"
            />
            <span className="text-[10px] text-neutral-500 block mt-1 leading-snug">
              Ensures distribution-free finite-sample coverage guarantees over forward out-performance.
            </span>
          </div>

          {/* Rebalance period & Transaction costs */}
          <div className="grid grid-cols-2 gap-3 border-t border-[#1F1F1F] pt-3">
            <div>
              <label className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                Rebalance Interval
              </label>
              <select
                id="rebalance-interval-select"
                value={rebalancePeriod}
                onChange={(e) => setRebalancePeriod(parseInt(e.target.value))}
                className="w-full bg-[#0D0D0D] border border-[#1F1F1F] rounded px-2 py-1.5 text-xs text-neutral-350 font-mono focus:border-emerald-500/50 outline-none"
              >
                <option value="1">1 Quarter</option>
                <option value="2">2 Quarters</option>
                <option value="4">1 Year</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                Transaction Cost (Bps)
              </label>
              <input
                id="transaction-cost-input"
                type="number"
                min="5"
                max="100"
                value={transactionCost}
                onChange={(e) => setTransactionCost(parseInt(e.target.value) || 25)}
                className="w-full bg-[#0D0D0D] border border-[#1F1F1F] rounded px-2 py-1 text-xs text-neutral-350 font-mono focus:border-emerald-500/50 outline-none"
              />
            </div>
          </div>

          {/* Optuna HPO checkbox */}
          <div className="flex items-center gap-2 mt-1">
            <input
              id="optuna-hpo-checkbox"
              type="checkbox"
              checked={optunaEnabled}
              onChange={(e) => setOptunaEnabled(e.target.checked)}
              className="w-3.5 h-3.5 rounded text-emerald-500 bg-[#0D0D0D] border-[#1F1F1F] focus:ring-emerald-500"
            />
            <div>
              <span className="text-[11px] font-semibold text-neutral-200 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                Bayesian HPO Optimization
              </span>
              <span className="text-[9px] text-neutral-500 block leading-tight">
                Simulate 100 Optuna trials to maximize OOS Rank IC
              </span>
            </div>
          </div>

          {/* Running Button */}
          <button
            id="run-engine-btn"
            disabled={isSimulating || Object.keys(factors).length === 0}
            onClick={triggerSimulation}
            className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:bg-[#121212] disabled:text-neutral-600 disabled:cursor-not-allowed text-black font-display font-bold py-3 px-4 rounded text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md mt-2"
          >
            {isSimulating ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-black" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Processing Engine Calculations...
              </>
            ) : (
              "Run Stock-Selection Engine & Propensity Scorer"
            )}
          </button>

          {Object.keys(factors).length === 0 && (
            <div className="flex items-start gap-1.5 p-2 bg-rose-500/5 rounded border border-rose-500/20 text-rose-400 text-[10px]">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>Select at least one factor exposure from the pool to trigger model scoring.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
