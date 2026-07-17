import { useState, useEffect } from "react";
import {
  Award,
  Sparkles,
  TrendingUp,
  Brain,
  MessageSquare,
  ShieldCheck,
  Terminal,
  BookOpen,
  Search,
} from "lucide-react";
import { Level, SimulationResult, SimulationParams } from "./types";
import CampaignProgress from "./components/CampaignProgress";
import ModelLab from "./components/ModelLab";
import Evaluator from "./components/Evaluator";
import AgentWorkbench from "./components/AgentWorkbench";
import ComplianceVault from "./components/ComplianceVault";

const INITIAL_LEVELS: Level[] = [
  {
    id: 1,
    title: "Factor Novice",
    subtitle: "Prove rank momentum out-performance",
    goalDescription: "Build a single-factor cross-sectional ranker (e.g. Momentum mom_12_1). Achieve a positive mean Rank IC over the out-of-sample window.",
    instructions: "Activate the 12-1m Momentum factor. Leave Neutralisation disabled, and run the engine to calculate Rank IC. Ensure Mean IC > 0.0.",
    constraints: "Single factor (mom_12_1 weight = 1.0), Model Choice: Composite.",
    passingCriteria: "Out-of-Sample Mean Rank IC > 0.00",
    points: 100,
    unlocked: true,
    passed: false,
  },
  {
    id: 2,
    title: "Composite Apprentice",
    subtitle: "Incorporate size & sector neutralisation",
    goalDescription: "Blend Value, Momentum, and Quality factors while enabling Sector & Size Neutralisation to compress systematic tilts (small-cap PSU bias).",
    instructions: "Activate at least 3 factors (e.g., ROE, Earnings Yield, and Momentum). Turn on 'Sector & Size Neutralisation' to eliminate multi-factor crowding.",
    constraints: "Include at least 3 factors, Neutralisation = Enabled, Model Choice: Composite.",
    passingCriteria: "IC Information Ratio (IC-IR) > 0.40",
    points: 150,
    unlocked: false,
    passed: false,
  },
  {
    id: 3,
    title: "Calibrated Scorer",
    subtitle: "Calibrate score-to-propensity",
    goalDescription: "Convert the engine's composite score into an authentic probability of out-performing the median, keeping Expected Calibration Error (ECE) extremely low.",
    instructions: "Activate your factors, keep Neutralisation enabled, and select 'Isotonic Regression' or 'Platt Scale' calibration to generate propensities.",
    constraints: "Calibration Method = Isotonic or Platt, ECE < 0.06.",
    passingCriteria: "ECE < 0.06 & Positive Decile Spread",
    points: 150,
    unlocked: false,
    passed: false,
  },
  {
    id: 4,
    title: "Rank Engineer",
    subtitle: "Train listwise LambdaMART ranker",
    goalDescription: "Upgrade your engine from a simple linear composite score to a highly non-linear listwise LightGBM LambdaMART ranker to capture interaction terms.",
    instructions: "Choose Model Choice: 'LightGBM'. Ensure your factor exposures are balanced, and run the non-linear listwise engine.",
    constraints: "Model Choice = LightGBM, Neutralisation = Enabled, Calibration = Enabled.",
    passingCriteria: "Out-of-Sample Mean Rank IC > 0.030",
    points: 150,
    unlocked: false,
    passed: false,
  },
  {
    id: 5,
    title: "Ensemble Strategist",
    subtitle: "Harness stacked generalization",
    goalDescription: "Assemble multiple base rankers using Rank-Averaging and Stacking. Optimize HPO parameters to protect the portfolio from single-learner variance.",
    instructions: "Choose Model Choice: 'Ensemble'. Enable Bayesian HPO Optimization to run Optuna sweeps over out-of-fold base scores.",
    constraints: "Model Choice = Ensemble, HPO = Enabled, Net Spread > 1.0%.",
    passingCriteria: "OOS Net Decile Spread > 1.0% (post-costs)",
    points: 150,
    unlocked: false,
    passed: false,
  },
  {
    id: 6,
    title: "Pipeline Agent",
    subtitle: "AI agents build S3/Glue pipelines",
    goalDescription: "Deploy point-in-time features with automated data-quality gates on AWS S3, Glue, and SageMaker using autonomous orchestrator agents.",
    instructions: "Navigate to the 'Agentic Sandbox' tab. Type or choose the pipeline build task to guide your crew (DE, FE, Modelling) through execution.",
    constraints: "Trigger agent workflow to stand up S3 and SageMaker pipeline.",
    passingCriteria: "Run simulated agent pipeline successfully",
    points: 100,
    unlocked: false,
    passed: false,
  },
  {
    id: 7,
    title: "Compliance Officer",
    subtitle: "Survive rigorous SEBI audit",
    goalDescription: "Survive a simulated regulator inspection. Verify that all scores have full lineage, incomplete model cards are blocked, and hash-chains are validated.",
    instructions: "Trigger the audit task in the 'Agentic Sandbox' to inspect the cryptographic ledger, compiling your compliance report.",
    constraints: "Run full compliance audit on the Champion model registry.",
    passingCriteria: "Validate immutable ledger hash-chain",
    points: 100,
    unlocked: false,
    passed: false,
  },
  {
    id: 8,
    title: "Portfolio Architect",
    subtitle: "Master overlay fiduciary design",
    goalDescription: "Connect your high-propensity stock shortlists to a scheme overlay. Deliver a stellar Information Ratio after factoring rebalancing cost drags.",
    instructions: "Formulate your finest ensemble model with conformal set controls. Adjust rebalance interval & transaction cost to optimize Information Ratio.",
    constraints: "Any configuration, Information Ratio > 0.50.",
    passingCriteria: "OOS Portfolio Information Ratio > 0.50",
    points: 100,
    unlocked: false,
    passed: false,
  },
];

export default function App() {
  const [levels, setLevels] = useState<Level[]>(INITIAL_LEVELS);
  const [currentLevelId, setCurrentLevelId] = useState(1);
  const [activeRightTab, setActiveTab] = useState<"metrics" | "agent" | "compliance" | "ai">("metrics");

  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const [customAIQuery, setCustomAIQuery] = useState("");
  const [aiReport, setAIReport] = useState("");
  const [isAILoading, setIsAILoading] = useState(false);

  // Run initial simulation on startup to populate metrics
  useEffect(() => {
    handleRunSimulation({
      levelId: 1,
      factors: { mom_12_1: 1.0 },
      useNeutralisation: false,
      winsorisationStd: 3.0,
      calibrationMethod: "none",
      conformalAlpha: 0.2,
      modelChoice: "composite",
      rebalancePeriod: 1,
      transactionCostBps: 25,
    });
  }, []);

  const handleSelectLevel = (levelId: number) => {
    setCurrentLevelId(levelId);
    // Switch appropriate tabs
    if (levelId === 6 || levelId === 7) {
      setActiveTab("agent");
    } else {
      setActiveTab("metrics");
    }
  };

  const handleRunSimulation = async (params: SimulationParams) => {
    setIsSimulating(true);
    try {
      const res = await fetch("/api/simulate-level", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      const data: SimulationResult = await res.json();
      setSimulationResult(data);

      // Handle level passing logic
      if (data.levelPassed) {
        setLevels((prevLevels) => {
          return prevLevels.map((lvl) => {
            if (lvl.id === currentLevelId) {
              return { ...lvl, passed: true };
            }
            if (lvl.id === currentLevelId + 1) {
              return { ...lvl, unlocked: true };
            }
            return lvl;
          });
        });
      }

      // Automatically generate a basic IC report in the background
      generateAIReport(data);
    } catch (err) {
      console.error("Simulation failed:", err);
    } finally {
      setIsSimulating(false);
    }
  };

  const handleAgentTaskCompleted = () => {
    setLevels((prevLevels) => {
      return prevLevels.map((lvl) => {
        if (lvl.id === currentLevelId) {
          return { ...lvl, passed: true };
        }
        if (lvl.id === currentLevelId + 1) {
          return { ...lvl, unlocked: true };
        }
        return lvl;
      });
    });
  };

  const generateAIReport = async (result: SimulationResult) => {
    setIsAILoading(true);
    try {
      const res = await fetch("/api/explain-model", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelCard: result.modelCard,
          stats: {
            meanIC: result.meanIC,
            icIR: result.icIR,
            icTStat: result.icTStat,
            ece: result.ece,
            conformalCoverage: result.conformalCoverage,
            conformalSelectivity: result.conformalSelectivity,
            longShortSpreadNet: result.longShortSpreadNet,
            informationRatio: result.informationRatio,
          },
          query: customAIQuery,
        }),
      });
      const data = await res.json();
      setAIReport(data.text);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAILoading(false);
    }
  };

  const handleCustomQuerySubmit = () => {
    if (simulationResult) {
      generateAIReport(simulationResult);
    }
  };

  // Compute total scored points
  const totalPointsScored = levels
    .filter((l) => l.passed)
    .reduce((sum, l) => sum + l.points, 0);

  return (
    <div id="alpha-foundry-app-root" className="min-h-screen bg-[#0A0A0A] text-[#E0E0E0] flex flex-col font-sans selection:bg-emerald-500/20 selection:text-emerald-200">
      
      {/* Header bar */}
      <header id="alpha-foundry-header" className="bg-[#0E0E0E] border-b border-[#1F1F1F] px-6 py-4 sticky top-0 z-50 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-emerald-500 flex items-center justify-center rounded-sm shrink-0">
            <div className="w-4 h-1 bg-black"></div>
          </div>
          <div>
            <span className="text-[10px] tracking-[0.2em] text-[#10b981] font-bold uppercase block leading-none mb-1">
              Zetheta Algorithms AMC Core
            </span>
            <h1 className="text-lg font-serif italic text-white leading-none">
              Alpha Foundry: Cross-Sectional Ranking & Propensity Engine
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right hidden md:block">
            <span className="text-[10px] text-neutral-500 uppercase tracking-widest block leading-none mb-1">AWS Data Pipeline</span>
            <span className="text-xs font-mono text-emerald-400 flex items-center gap-2 justify-end">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              ACTIVE / COMPLIANT
            </span>
          </div>
          <div className="h-8 w-px bg-neutral-850 hidden md:block"></div>
          <div className="flex items-center gap-2.5 px-3 py-1.5 bg-[#121212] border border-[#1F1F1F] rounded">
            <Award className="w-4 h-4 text-emerald-400" />
            <div className="text-left leading-none">
              <span className="text-[9px] font-mono text-neutral-500 uppercase block mb-0.5">Scored Points</span>
              <span className="text-xs font-mono font-bold text-white">{totalPointsScored} PTS</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Layout Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 flex flex-col gap-6">
        
        {/* Levels Roadmap Timeline */}
        <CampaignProgress
          levels={levels}
          currentLevelId={currentLevelId}
          onSelectLevel={handleSelectLevel}
        />

        {/* Dynamic Model Control Panel & Right Output Display */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          
          {/* Left panel: Model Parameters */}
          <div className="xl:col-span-5">
            <ModelLab
              levelId={currentLevelId}
              onRunSimulation={handleRunSimulation}
              isSimulating={isSimulating}
            />
          </div>

          {/* Right panel: Visualization, Agents, Compliance Tabs */}
          <div className="xl:col-span-7 flex flex-col gap-6">
            
            {/* Tabs Control */}
            <div id="right-tab-panel" className="bg-[#0D0D0D] border border-[#1F1F1F] rounded-xl p-1 flex gap-1">
              {[
                { id: "metrics", name: "Metrics & Charts", icon: TrendingUp },
                { id: "agent", name: "Agentic Sandbox", icon: Terminal },
                { id: "compliance", name: "Compliance Ledger", icon: ShieldCheck },
                { id: "ai", name: "Investment Briefing", icon: Brain },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeRightTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`right-tab-btn-${tab.id}`}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg font-display font-semibold text-xs transition-colors cursor-pointer ${
                      isActive
                        ? "bg-neutral-900 border border-emerald-500/20 text-emerald-400 shadow-sm font-bold"
                        : "text-neutral-500 hover:text-neutral-300 border border-transparent"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.name}
                  </button>
                );
              })}
            </div>

            {/* Content areas */}
            {activeRightTab === "metrics" && simulationResult && (
              <Evaluator result={simulationResult} />
            )}

            {activeRightTab === "agent" && (
              <AgentWorkbench onTaskCompleted={handleAgentTaskCompleted} />
            )}

            {activeRightTab === "compliance" && simulationResult && (
              <ComplianceVault
                modelCard={simulationResult.modelCard}
                auditChain={simulationResult.auditChain}
                lineage={simulationResult.lineage}
              />
            )}

            {activeRightTab === "ai" && (
              <div id="ai-briefing-tab" className="bg-[#0D0D0D] border border-[#1F1F1F] rounded-xl p-6">
                <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-3 mb-5">
                  <div className="flex items-center gap-2">
                    <Brain className="w-5 h-5 text-emerald-400" />
                    <h2 className="text-lg font-serif italic text-white">
                      AI Investment Briefing Memo
                    </h2>
                  </div>
                  <span className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 px-2.5 py-1 rounded border border-emerald-500/20">
                    GEMINI FLASH ACTIVE
                  </span>
                </div>

                <div className="flex gap-2 mb-5">
                  <input
                    id="ai-query-input"
                    type="text"
                    value={customAIQuery}
                    onChange={(e) => setCustomAIQuery(e.target.value)}
                    placeholder="Enter custom brief inquiry (e.g. explain the 2022 Value Rotation risk)..."
                    className="flex-1 bg-[#050505] border border-[#1F1F1F] rounded px-3 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none placeholder-neutral-600 font-sans"
                  />
                  <button
                    id="generate-brief-btn"
                    disabled={isAILoading}
                    onClick={handleCustomQuerySubmit}
                    className="bg-white hover:bg-neutral-200 text-black font-display font-bold text-xs uppercase tracking-widest px-4 py-2 rounded transition-colors cursor-pointer flex items-center gap-1"
                  >
                    {isAILoading ? "Generating..." : "Generate Brief"}
                  </button>
                </div>

                {isAILoading ? (
                  <div className="h-60 flex flex-col items-center justify-center text-neutral-500 gap-3">
                    <svg className="animate-spin h-6 w-6 text-emerald-500" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span className="text-xs font-mono">Synthesizing out-of-sample portfolio statistics...</span>
                  </div>
                ) : (
                  <div className="bg-[#080808] border border-[#1F1F1F] rounded p-5 max-h-80 overflow-y-auto font-sans leading-relaxed text-neutral-300 text-xs whitespace-pre-line scrollbar-thin">
                    {aiReport || "Run a stock-selection model to generate your Investment Briefing."}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer bar */}
      <footer className="bg-[#0E0E0E] border-t border-[#1F1F1F] py-4 px-6 text-center mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] font-mono text-neutral-500">
          <div className="flex gap-4">
            <span>SYSTEM: NOMINAL</span>
            <span>PIPELINE: AWS-MUM-01</span>
            <span>AUDIT_HASH: SHA-256</span>
          </div>
          <p>
            Strictly Private & Confidential · Zetheta Algorithms Private Limited · CIN U62012MH2023PTC410415 · Page 1-57 Audit Copy
          </p>
        </div>
      </footer>
    </div>
  );
}
