import { CheckCircle, Lock, Play, Award, HelpCircle } from "lucide-react";
import { Level } from "../types";

interface CampaignProgressProps {
  levels: Level[];
  currentLevelId: number;
  onSelectLevel: (levelId: number) => void;
}

export default function CampaignProgress({
  levels,
  currentLevelId,
  onSelectLevel,
}: CampaignProgressProps) {
  return (
    <div id="campaign-progress-container" className="bg-[#0D0D0D] border border-[#1F1F1F] rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-serif italic text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-400" />
            Alpha Foundry Campaign
          </h2>
          <p className="text-xs text-neutral-400 mt-1 font-sans">
            Advance through 8 institutional quant ranks to become a Portfolio Architect
          </p>
        </div>
        <div className="text-right">
          <span className="text-xs text-neutral-400 font-sans block">Completed</span>
          <span className="text-lg font-mono font-bold text-emerald-400">
            {levels.filter((l) => l.passed).length} / 8
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {levels.map((level) => {
          const isCurrent = level.id === currentLevelId;
          const isPassed = level.passed;
          const isLocked = !level.unlocked && !isPassed;

          let statusBg = "bg-[#050505] border-[#1F1F1F]/60 text-neutral-500";
          let badgeText = "Locked";
          let badgeStyle = "bg-[#0D0D0D] text-neutral-500 border-[#1F1F1F]";

          if (isPassed) {
            statusBg = "bg-emerald-950/10 border-emerald-500/30 text-emerald-400";
            badgeText = "Passed";
            badgeStyle = "bg-emerald-500/5 text-emerald-400 border-emerald-500/20";
          } else if (isCurrent) {
            statusBg = "bg-emerald-950/20 border-emerald-500 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.1)]";
            badgeText = "Active";
            badgeStyle = "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
          } else if (level.unlocked) {
            statusBg = "bg-neutral-900/20 border-[#1F1F1F] text-neutral-300";
            badgeText = "Unlocked";
            badgeStyle = "bg-neutral-800/30 text-neutral-300 border-[#1F1F1F]";
          }

          return (
            <button
              key={level.id}
              id={`level-card-btn-${level.id}`}
              disabled={isLocked}
              onClick={() => onSelectLevel(level.id)}
              className={`text-left rounded-xl p-4 border transition-all duration-200 ${statusBg} ${
                isLocked
                  ? "opacity-40 cursor-not-allowed"
                  : "hover:scale-[1.01] hover:border-emerald-500/30 cursor-pointer"
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400">
                  Level {level.id}
                </span>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${badgeStyle}`}>
                  {badgeText}
                </span>
              </div>

              <h3 className="font-display font-semibold text-slate-100 text-sm leading-snug line-clamp-1">
                {level.title}
              </h3>
              <p className="text-[11px] text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                {level.subtitle}
              </p>

              <div className="mt-4 flex items-center justify-between pt-3 border-t border-[#1F1F1F]/40">
                <span className="text-[10px] font-mono text-neutral-500">{level.points} pts</span>
                {isPassed ? (
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                ) : isCurrent ? (
                  <Play className="w-4 h-4 text-emerald-400 fill-emerald-400/10" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-neutral-600" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Level Goal Details Panel */}
      {levels.find((l) => l.id === currentLevelId) && (
        <div id="level-details-panel" className="mt-5 bg-[#080808]/80 border border-[#1F1F1F] rounded-xl p-5 flex flex-col md:flex-row gap-5 items-start justify-between">
          <div className="flex-1">
            <h3 className="text-xs font-mono text-emerald-400 uppercase tracking-widest">
              Current Objective: Level {currentLevelId}
            </h3>
            <h2 className="text-lg font-serif italic text-white mt-1">
              {levels.find((l) => l.id === currentLevelId)?.title}
            </h2>
            <p className="text-xs text-neutral-300 mt-2 leading-relaxed">
              {levels.find((l) => l.id === currentLevelId)?.goalDescription}
            </p>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-[#050505] p-3 rounded border border-[#1F1F1F]">
                <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">Instructions</span>
                <span className="text-xs text-neutral-350 mt-1 block">
                  {levels.find((l) => l.id === currentLevelId)?.instructions}
                </span>
              </div>
              <div className="bg-[#050505] p-3 rounded border border-[#1F1F1F]">
                <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">Passing Thresholds</span>
                <span className="text-xs text-emerald-400 mt-1 block font-semibold">
                  {levels.find((l) => l.id === currentLevelId)?.passingCriteria}
                </span>
              </div>
            </div>
          </div>
          <div className="w-full md:w-64 bg-[#050505] rounded p-4 border border-[#1F1F1F] flex flex-col justify-between">
            <div className="flex items-center gap-2 mb-2">
              <HelpCircle className="w-4 h-4 text-neutral-500" />
              <span className="text-xs font-mono text-neutral-400">Target Universe</span>
            </div>
            <span className="text-sm font-semibold text-neutral-200 block">Nifty 500 Benchmark</span>
            <span className="text-[10px] text-neutral-500 block mt-1 leading-relaxed">
              20 Top Liquid Stock Names included point-in-time from March 2018 onwards.
            </span>
            <div className="border-t border-[#1F1F1F] my-3"></div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-neutral-500">AUM Target:</span>
              <span className="font-mono text-neutral-350">₹70L Cr AMC</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
