import { useState } from "react";
import { FileSpreadsheet, History, Share2, ClipboardCheck, Lock, Link as LinkIcon, Database, ArrowRight } from "lucide-react";
import { ModelCard, AuditRecord, LineageNode } from "../types";

interface ComplianceVaultProps {
  modelCard: ModelCard;
  auditChain: AuditRecord[];
  lineage: LineageNode[];
}

export default function ComplianceVault({
  modelCard,
  auditChain,
  lineage,
}: ComplianceVaultProps) {
  const [activeTab, setActiveTab] = useState<"card" | "lineage" | "audit">("card");

  return (
    <div id="compliance-vault-root" className="bg-[#0D0D0D] border border-[#1F1F1F] rounded-xl p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-lg font-serif italic text-white flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-emerald-400" />
            Governance, Audit & Compliance Vault
          </h2>
          <p className="text-xs text-neutral-400 font-sans mt-0.5">
            Audit-defensible evidence ledger & model cards certified under SEBI compliance guardrails
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-[#050505] p-1 border border-[#1F1F1F] rounded gap-1">
          {[
            { id: "card", name: "Model Card", icon: FileSpreadsheet },
            { id: "lineage", name: "Data Lineage", icon: Share2 },
            { id: "audit", name: "Hash-Chain Ledger", icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                id={`compliance-tab-btn-${tab.id}`}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded font-sans font-semibold text-xs transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-[#0D0D0D] border border-[#1F1F1F] text-emerald-400 font-bold"
                    : "text-neutral-500 hover:text-neutral-300"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. Model Card Tab */}
      {activeTab === "card" && (
        <div id="model-card-tab-content" className="bg-[#050505]/40 border border-[#1F1F1F] rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1F1F1F] pb-4 mb-5">
            <div>
              <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest block">
                Official SEBI Compliance Document
              </span>
              <h3 className="text-base font-serif italic text-white mt-1">
                Model Registry Certification Card
              </h3>
            </div>
            <div className="bg-emerald-500/5 border border-emerald-500/20 text-emerald-400 font-mono text-[10px] px-3 py-1 rounded text-center">
              ● Status: Verified Approved
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <div className="space-y-3">
              <div className="grid grid-cols-3 text-xs">
                <span className="text-neutral-500 font-mono">Model ID</span>
                <span className="col-span-2 text-neutral-200 font-mono font-semibold">{modelCard.model_id}</span>
              </div>
              <div className="grid grid-cols-3 text-xs">
                <span className="text-neutral-500 font-mono">Created Timestamp</span>
                <span className="col-span-2 text-neutral-300 font-mono">{modelCard.created}</span>
              </div>
              <div className="grid grid-cols-3 text-xs">
                <span className="text-neutral-500 font-mono">Investment Universe</span>
                <span className="col-span-2 text-neutral-300">{modelCard.universe}</span>
              </div>
              <div className="grid grid-cols-3 text-xs">
                <span className="text-neutral-500 font-mono">Label Definition</span>
                <span className="col-span-2 text-neutral-300 leading-normal">{modelCard.label}</span>
              </div>
              <div className="grid grid-cols-3 text-xs">
                <span className="text-neutral-500 font-mono">Ensemble Details</span>
                <span className="col-span-2 text-neutral-300 leading-normal">{modelCard.ensemble_spec}</span>
              </div>
              <div className="grid grid-cols-3 text-xs">
                <span className="text-neutral-500 font-mono">Validation Split</span>
                <span className="col-span-2 text-neutral-300 font-mono">{modelCard.cv}</span>
              </div>
            </div>

            <div className="space-y-3 border-t md:border-t-0 md:border-l border-[#1F1F1F] pt-4 md:pt-0 md:pl-6">
              <div className="grid grid-cols-3 text-xs">
                <span className="text-neutral-500 font-mono">OOS Mean Rank IC</span>
                <span className="col-span-2 text-emerald-400 font-mono font-bold">{modelCard.oos_mean_ic.toFixed(3)}</span>
              </div>
              <div className="grid grid-cols-3 text-xs">
                <span className="text-neutral-500 font-mono">IC Information Ratio</span>
                <span className="col-span-2 text-neutral-300 font-mono font-semibold">{modelCard.oos_ic_ir.toFixed(2)}</span>
              </div>
              <div className="grid grid-cols-3 text-xs">
                <span className="text-neutral-500 font-mono">Expected Calib. Error</span>
                <span className="col-span-2 text-neutral-300 font-mono font-semibold">{(modelCard.ece * 100).toFixed(1)}% ECE</span>
              </div>
              <div className="grid grid-cols-3 text-xs">
                <span className="text-neutral-500 font-mono">Approved Certifier</span>
                <span className="col-span-2 text-neutral-200 font-semibold">{modelCard.approved_by}</span>
              </div>
              <div className="grid grid-cols-3 text-xs">
                <span className="text-neutral-500 font-mono">Git Commit SHA</span>
                <span className="col-span-2 text-neutral-400 font-mono">{modelCard.code_commit}</span>
              </div>
              <div className="grid grid-cols-3 text-xs">
                <span className="text-neutral-500 font-mono">Feature Snapshot</span>
                <span className="col-span-2 text-neutral-400 font-mono">{modelCard.data_snapshot}</span>
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-[#1F1F1F] pt-4 text-xs bg-[#050505]/40 p-4 rounded border border-[#1F1F1F]">
            <span className="font-mono text-neutral-450 font-bold block mb-1.5 uppercase tracking-wider text-[10px]">
              Assigned Model Features Exposure
            </span>
            <div className="flex flex-wrap gap-2">
              {modelCard.features.map((feat) => (
                <span key={feat} className="bg-[#0D0D0D] border border-[#1F1F1F] text-neutral-300 font-mono text-[10px] px-3 py-1 rounded">
                  {feat}
                </span>
              ))}
            </div>
            <div className="mt-4 text-[10px] text-neutral-500 leading-relaxed font-sans">
              <span className="font-semibold text-neutral-400 block mb-0.5">Underlying Model Limitations</span>
              {modelCard.known_limitations}
            </div>
          </div>
        </div>
      )}

      {/* 2. Data Lineage Tab */}
      {activeTab === "lineage" && (
        <div id="data-lineage-tab-content" className="bg-[#050505]/40 border border-[#1F1F1F] rounded-xl p-5">
          <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest block mb-4 text-center">
            Point-In-Time Pipeline Ingestion & Calculation Lineage
          </span>

          <div className="flex flex-col lg:flex-row items-stretch justify-center gap-4">
            {lineage.map((node, idx) => (
              <div key={node.id} className="flex-1 flex flex-col lg:flex-row items-center gap-4">
                <div className="w-full bg-[#0D0D0D] border border-[#1F1F1F] p-4 rounded-xl text-center relative group hover:border-neutral-700 transition-all">
                  <div className="absolute top-2 right-2 text-[9px] font-mono text-neutral-500 uppercase">
                    {node.type}
                  </div>
                  <div className="w-7 h-7 rounded bg-[#050505] border border-[#1F1F1F] text-emerald-400 flex items-center justify-center mx-auto mb-3">
                    {node.type === "data" ? <Database className="w-3.5 h-3.5" /> : <LinkIcon className="w-3.5 h-3.5" />}
                  </div>
                  <h4 className="text-xs font-serif italic text-white">{node.label}</h4>
                  <span className="text-[10px] text-neutral-500 font-mono block mt-1 uppercase tracking-widest">
                    {node.id}
                  </span>
                </div>
                {idx < lineage.length - 1 && (
                  <ArrowRight className="w-5 h-5 text-neutral-700 rotate-90 lg:rotate-0" />
                )}
              </div>
            ))}
          </div>

          <div className="mt-5 p-3.5 bg-[#0D0D0D]/30 rounded border border-[#1F1F1F] text-[10px] text-neutral-500 leading-normal font-sans">
            <span className="font-semibold text-neutral-400 block mb-0.5">Lineage Assurance</span>
            Every stock-selection score can be audited backward to its exact point-of-time raw inputs, preventing survivorship and look-ahead biases. Certified by OpenLineage specifications.
          </div>
        </div>
      )}

      {/* 3. Hash-Chain Ledger Tab */}
      {activeTab === "audit" && (
        <div id="hash-chain-tab-content" className="bg-[#050505]/40 border border-[#1F1F1F] rounded-xl p-5">
          <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-3 mb-4">
            <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest">
              Cryptographically Chained Audit Ledger
            </span>
            <div className="flex items-center gap-1.5 text-neutral-500 text-[10px] font-mono">
              <Lock className="w-3 h-3" />
              Chained Records: {auditChain.length}
            </div>
          </div>

          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 scrollbar-thin">
            {auditChain.map((rec, idx) => (
              <div key={rec.hash} className="bg-[#0D0D0D] border border-[#1F1F1F] rounded p-4 flex flex-col gap-2 relative">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-[#1F1F1F]/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-neutral-250">
                      [{rec.agent}]
                    </span>
                    <span className="text-[10px] font-mono text-neutral-400">
                      Executed: <span className="text-emerald-400">{rec.tool}()</span>
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-neutral-500">
                    {new Date(rec.ts).toLocaleTimeString()}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-2 text-[10px] font-mono leading-relaxed mt-1">
                  <div className="md:col-span-6 text-neutral-500 truncate">
                    Previous Hash: <span className="text-neutral-400">{rec.prev}</span>
                  </div>
                  <div className="md:col-span-6 text-neutral-500 truncate text-left md:text-right">
                    Current Block Hash: <span className="text-emerald-400 font-bold">{rec.hash}</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-[9px] font-mono bg-[#050505]/60 px-3 py-1.5 rounded border border-[#1F1F1F]">
                  <div className="text-neutral-500">
                    Parameters: <span className="text-neutral-300">{JSON.stringify(rec.args)}</span>
                  </div>
                  <div className="text-neutral-500 truncate">
                    Result Commit: <span className="text-emerald-400">{rec.result_hash}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 p-3 bg-[#0D0D0D]/50 rounded border border-[#1F1F1F] text-[10px] text-neutral-500 leading-relaxed font-sans">
            <span className="font-semibold text-neutral-400 block mb-0.5">Audit-Defensible Ledger Guarantee</span>
            The ledger uses a SHA256-based hash chain. Any retro-active alteration of model parameters or scoring results invalidates the cryptographic signature, preventing uncertified deployments.
          </div>
        </div>
      )}
    </div>
  );
}
