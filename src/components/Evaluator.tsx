import { useState } from "react";
import {
  TrendingUp,
  Percent,
  Activity,
  Award,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  ReferenceLine,
  ScatterChart,
  Scatter,
} from "recharts";
import { SimulationResult } from "../types";

interface EvaluatorProps {
  result: SimulationResult;
}

export default function Evaluator({ result }: EvaluatorProps) {
  const [activeTab, setActiveTab] = useState<"performance" | "deciles" | "decay" | "calibration">("performance");

  const {
    meanIC,
    icIR,
    icTStat,
    hitRate,
    ece,
    conformalThreshold,
    conformalCoverage,
    conformalSelectivity,
    famaMacBeth,
    decileStats,
    longShortSpreadNet,
    informationRatio,
    backtestSeries,
    icCurve,
    reliabilityDiagram,
    levelPassed,
    feedback,
  } = result;

  // Custom tooltips for Recharts
  const formatPercent = (val: number) => `${(val * 100).toFixed(1)}%`;

  return (
    <div id="evaluator-root" className="bg-[#0D0D0D] border border-[#1F1F1F] rounded-xl p-6">
      {/* Level Pass/Fail banner */}
      <div id="feedback-banner" className={`mb-6 p-4 rounded-xl border flex items-start gap-3 ${
        levelPassed
          ? "bg-emerald-950/10 border-emerald-500/20 text-emerald-300"
          : "bg-rose-950/10 border-rose-500/20 text-rose-300"
      }`}>
        {levelPassed ? (
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
        )}
        <div>
          <h4 className="text-sm font-serif italic">
            {levelPassed ? "Level Verification Passed!" : "Level Verification Underperformed"}
          </h4>
          <p className="text-xs text-neutral-350 mt-1 leading-relaxed">{feedback}</p>
        </div>
      </div>

      <div className="flex items-center justify-between mb-5 gap-4">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-emerald-400" />
          <h2 className="text-lg font-serif italic text-white">Performance & Skill Scorecard</h2>
        </div>
        <div className="text-xs font-mono text-neutral-400 bg-[#050505] border border-[#1F1F1F] px-3 py-1 rounded">
          Out-of-Sample Window: 2023-03-31 to 2024-12-31
        </div>
      </div>

      {/* Grid Indicators */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-[#050505] p-4 border border-[#1F1F1F] rounded-xl text-center">
          <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">OOS Mean Rank IC</span>
          <span className={`text-xl font-mono font-bold block mt-1 ${meanIC > 0.02 ? "text-emerald-400" : "text-neutral-300"}`}>
            {meanIC.toFixed(3)}
          </span>
          <span className="text-[9px] text-neutral-500 mt-1 block">t-stat: {icTStat.toFixed(2)}</span>
        </div>

        <div className="bg-[#050505] p-4 border border-[#1F1F1F] rounded-xl text-center">
          <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">Information Ratio</span>
          <span className="text-xl font-mono font-bold text-neutral-200 block mt-1">
            {informationRatio.toFixed(2)}
          </span>
          <span className="text-[9px] text-neutral-500 mt-1 block">OOS portfolio overlay</span>
        </div>

        <div className="bg-[#050505] p-4 border border-[#1F1F1F] rounded-xl text-center">
          <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">Calibration ECE</span>
          <span className={`text-xl font-mono font-bold block mt-1 ${ece < 0.05 ? "text-emerald-400" : "text-amber-400"}`}>
            {(ece * 100).toFixed(1)}%
          </span>
          <span className="text-[9px] text-neutral-500 mt-1 block">Expect. Calib. Error</span>
        </div>

        <div className="bg-[#050505] p-4 border border-[#1F1F1F] rounded-xl text-center">
          <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">Conformal Threshold</span>
          <span className="text-xl font-mono font-bold text-emerald-400 block mt-1">
            {conformalThreshold.toFixed(2)}
          </span>
          <span className="text-[9px] text-neutral-500 mt-1 block">Selectivity: {(conformalSelectivity * 100).toFixed(0)}%</span>
        </div>

        <div className="bg-[#050505] p-4 border border-[#1F1F1F] rounded-xl text-center col-span-2 md:col-span-1">
          <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">Net decile Spread</span>
          <span className="text-xl font-mono font-bold text-emerald-400 block mt-1">
            {(longShortSpreadNet * 100).toFixed(1)}%
          </span>
          <span className="text-[9px] text-neutral-500 mt-1 block">per rebalance (net of costs)</span>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-[#1F1F1F] mb-5 overflow-x-auto gap-2">
        {[
          { id: "performance", name: "Cumulative Out-Performance" },
          { id: "deciles", name: "Decile Monotonicity" },
          { id: "decay", name: "IC Decay Profile" },
          { id: "calibration", name: "Reliability Diagram" },
        ].map((tab) => (
          <button
            key={tab.id}
            id={`evaluator-tab-${tab.id}`}
            onClick={() => setActiveTab(tab.id as any)}
            className={`text-xs font-semibold py-2 px-3 border-b-2 font-display transition-all cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? "border-emerald-500 text-emerald-400 font-bold"
                : "border-transparent text-neutral-500 hover:text-neutral-300"
            }`}
          >
            {tab.name}
          </button>
        ))}
      </div>

      {/* Graphs Container */}
      <div className="bg-[#050505] p-4 rounded-xl border border-[#1F1F1F] h-80 mb-6">
        <ResponsiveContainer width="100%" height="100%">
          {activeTab === "performance" ? (
            <LineChart data={backtestSeries} margin={{ top: 10, right: 20, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F1F1F" />
              <XAxis dataKey="date" stroke="#666" style={{ fontSize: "10px", fontFamily: "monospace" }} />
              <YAxis
                stroke="#666"
                style={{ fontSize: "10px", fontFamily: "monospace" }}
                domain={["auto", "auto"]}
              />
              <Tooltip
                contentStyle={{ backgroundColor: "#0F0F0F", borderColor: "#1F1F1F", borderRadius: "4px" }}
                labelStyle={{ color: "#888", fontFamily: "monospace", fontSize: "11px" }}
              />
              <Line
                type="monotone"
                dataKey="cumulativePortfolio"
                name="Calibrated Conformal Portfolio (Net)"
                stroke="#10b981"
                strokeWidth={2.5}
                dot={{ r: 4, stroke: "#10b981", strokeWidth: 1, fill: "#0F0F0F" }}
              />
              <Line
                type="monotone"
                dataKey="cumulativeBenchmark"
                name="Indian Universe Benchmark (Median)"
                stroke="#737373"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={{ r: 3, stroke: "#737373", strokeWidth: 1, fill: "#0F0F0F" }}
              />
            </LineChart>
          ) : activeTab === "deciles" ? (
            <BarChart data={decileStats} margin={{ top: 10, right: 10, left: -15, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F1F1F" />
              <XAxis dataKey="decileKey" stroke="#666" style={{ fontSize: "10px", fontFamily: "monospace" }} />
              <YAxis
                stroke="#666"
                style={{ fontSize: "10px", fontFamily: "monospace" }}
                tickFormatter={formatPercent}
              />
              <Tooltip
                contentStyle={{ backgroundColor: "#0F0F0F", borderColor: "#1F1F1F", borderRadius: "4px" }}
                formatter={(val: number) => [formatPercent(val), "Mean Return"]}
              />
              <Bar dataKey="meanReturn" name="Mean Return" fill="#10b981" radius={[2, 2, 0, 0]} />
            </BarChart>
          ) : activeTab === "decay" ? (
            <LineChart data={icCurve} margin={{ top: 10, right: 20, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F1F1F" />
              <XAxis
                dataKey="horizon"
                stroke="#666"
                tickFormatter={(v) => `H+${v} Qtrs`}
                style={{ fontSize: "10px", fontFamily: "monospace" }}
              />
              <YAxis stroke="#666" style={{ fontSize: "10px", fontFamily: "monospace" }} />
              <Tooltip
                contentStyle={{ backgroundColor: "#0F0F0F", borderColor: "#1F1F1F", borderRadius: "4px" }}
                formatter={(v: number) => [v.toFixed(3), "Spearman IC"]}
              />
              <ReferenceLine y={0.0} stroke="#444" strokeDasharray="2 2" />
              <Line
                type="monotone"
                dataKey="ic"
                name="Rank IC Decay"
                stroke="#10b981"
                strokeWidth={2}
                dot={{ r: 5, stroke: "#10b981", strokeWidth: 1, fill: "#0F0F0F" }}
              />
            </LineChart>
          ) : (
            <ScatterChart margin={{ top: 15, right: 15, left: -15, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F1F1F" />
              <XAxis
                type="number"
                dataKey="meanConfidence"
                name="Stated Probability"
                domain={[0, 1]}
                tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                stroke="#666"
                style={{ fontSize: "10px", fontFamily: "monospace" }}
              />
              <YAxis
                type="number"
                dataKey="meanAccuracy"
                name="Empirical Frequency"
                domain={[0, 1]}
                tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                stroke="#666"
                style={{ fontSize: "10px", fontFamily: "monospace" }}
              />
              <Tooltip
                contentStyle={{ backgroundColor: "#0F0F0F", borderColor: "#1F1F1F", borderRadius: "4px" }}
                formatter={(val: number, name: string) => [`${(val * 100).toFixed(1)}%`, name]}
              />
              {/* Perfect calibration line */}
              <Line
                type="monotone"
                data={[{ meanConfidence: 0, meanAccuracy: 0 }, { meanConfidence: 1, meanAccuracy: 1 }]}
                dataKey="meanAccuracy"
                stroke="#444"
                strokeDasharray="4 4"
                dot={false}
              />
              <Scatter
                name="Calibration Bins"
                data={reliabilityDiagram}
                fill="#10b981"
                shape="circle"
                line={{ stroke: "#10b981", strokeWidth: 1.5, strokeDasharray: "2 2" }}
              />
            </ScatterChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Fama-MacBeth Regression Scorecard */}
      <div className="border border-[#1F1F1F] rounded-xl overflow-hidden">
        <div className="bg-[#0E0E0E] px-4 py-3 border-b border-[#1F1F1F] flex items-center justify-between">
          <span className="text-xs font-mono font-bold text-neutral-300 uppercase tracking-wider">
            Fama-MacBeth Cross-Sectional Regression Scorecard
          </span>
          <span className="text-[10px] text-neutral-500 font-sans">
            Calculated on historical training window
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-sans">
            <thead>
              <tr className="border-b border-[#1F1F1F] text-[10px] font-mono text-neutral-500 bg-[#050505]">
                <th className="py-2.5 px-4 font-semibold">Factor Exposure</th>
                <th className="py-2.5 px-4 font-semibold">Factor Family</th>
                <th className="py-2.5 px-4 font-semibold text-right">Mean Beta Coefficient</th>
                <th className="py-2.5 px-4 font-semibold text-right">Time-Series t-Statistic</th>
                <th className="py-2.5 px-4 font-semibold text-center">Statistical Significance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F1F1F] text-xs">
              {famaMacBeth.map((factor) => {
                const isSig = Math.abs(factor.tStat) >= 1.96;
                return (
                  <tr key={factor.factorId} className="hover:bg-neutral-900/40 text-neutral-350">
                    <td className="py-3 px-4 font-mono font-semibold">{factor.factorId}</td>
                    <td className="py-3 px-4 text-neutral-400">
                      {factor.factorId === "EarningsYield" ? "Value" :
                       factor.factorId === "ROE" ? "Quality" :
                       factor.factorId === "mom_12_1" ? "Momentum" :
                       factor.factorId === "EPS_Rev_3m" ? "Growth" :
                       factor.factorId === "idio_vol" ? "Low-Risk" : "Flow"}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">{factor.meanBeta.toFixed(4)}</td>
                    <td className={`py-3 px-4 text-right font-mono font-semibold ${
                      isSig ? (factor.tStat > 0 ? "text-emerald-400" : "text-rose-400") : "text-neutral-500"
                    }`}>
                      {factor.tStat.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {isSig ? (
                        <span className="text-[9px] font-mono font-semibold px-2 py-0.5 rounded bg-emerald-500/5 text-emerald-400 border border-emerald-500/20">
                          95% Conf. Significant
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-neutral-900 text-neutral-500 border border-[#1F1F1F]/40">
                          Weak Signal
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
