import { useState } from "react";
import { Terminal, Send, Play, ShieldAlert, Sparkles, CheckCircle, Database, Award } from "lucide-react";
import { AgentChatMessage } from "../types";

interface AgentWorkbenchProps {
  onTaskCompleted: () => void;
}

const SAMPLE_TASKS = [
  "Stand up a survivorship-safe mid-cap ranking pipeline scored daily on AWS, fully audited.",
  "Run full compliance audit on the Champion model registry, checking PII and immutable hash-chains.",
  "Optimize hyperparameters for LightGBM LambdaMART under purged cross-validation.",
];

export default function AgentWorkbench({ onTaskCompleted }: AgentWorkbenchProps) {
  const [messages, setMessages] = useState<AgentChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [crewStatus, setCrewStatus] = useState<{ [key: string]: "idle" | "active" | "completed" }>({
    "Data Engineer": "idle",
    "Feature Agent": "idle",
    "Modelling Agent": "idle",
    "Compliance Agent": "idle",
  });

  const runAgentPipeline = async (promptText: string) => {
    if (!promptText.trim()) return;
    setIsRunning(true);
    setMessages([]);
    setCrewStatus({
      "Data Engineer": "active",
      "Feature Agent": "idle",
      "Modelling Agent": "idle",
      "Compliance Agent": "idle",
    });

    try {
      const res = await fetch("/api/run-agent-task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: promptText }),
      });
      const data = await res.json();
      const serverMsgs = data.messages || [];

      // Stagger-print the messages to make it look like a real live execution of the multi-agent graph!
      for (let i = 0; i < serverMsgs.length; i++) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        const msg = serverMsgs[i];
        
        setMessages((prev) => [...prev, msg]);

        // Dynamically update crew states
        if (msg.sender === "Data Engineer") {
          setCrewStatus({
            "Data Engineer": "completed",
            "Feature Agent": "active",
            "Modelling Agent": "idle",
            "Compliance Agent": "idle",
          });
        } else if (msg.sender === "Feature Agent") {
          setCrewStatus({
            "Data Engineer": "completed",
            "Feature Agent": "completed",
            "Modelling Agent": "active",
            "Compliance Agent": "idle",
          });
        } else if (msg.sender === "Modelling Agent") {
          setCrewStatus({
            "Data Engineer": "completed",
            "Feature Agent": "completed",
            "Modelling Agent": "completed",
            "Compliance Agent": "active",
          });
        } else if (msg.sender === "Compliance Agent") {
          setCrewStatus({
            "Data Engineer": "completed",
            "Feature Agent": "completed",
            "Modelling Agent": "completed",
            "Compliance Agent": "completed",
          });
        }
      }

      onTaskCompleted(); // Grant points or level advancement to the user!
    } catch (err) {
      console.error(err);
    } finally {
      setIsRunning(false);
    }
  };

  const handleSend = () => {
    if (!inputText.trim()) return;
    runAgentPipeline(inputText);
    setInputText("");
  };

  return (
    <div id="agent-workbench-root" className="bg-[#0D0D0D] border border-[#1F1F1F] rounded-xl p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-serif italic text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-emerald-400" />
            Agentic Build & Governance Console
          </h2>
          <p className="text-xs text-neutral-400 font-sans mt-0.5">
            Command a specialized crew of AI quant agents to deploy governed AWS pipelines
          </p>
        </div>
        <div className="flex gap-2">
          {SAMPLE_TASKS.map((task, idx) => (
            <button
              key={idx}
              id={`sample-task-btn-${idx}`}
              disabled={isRunning}
              onClick={() => {
                setInputText(task);
                runAgentPipeline(task);
              }}
              className="text-[10px] font-sans bg-[#050505] border border-[#1F1F1F] hover:border-neutral-700 disabled:opacity-40 disabled:hover:border-[#1F1F1F] text-neutral-300 px-3 py-1.5 rounded transition-colors cursor-pointer"
            >
              Task #{idx + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Crew Status Monitor */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <span className="text-xs font-mono font-bold text-neutral-400 uppercase tracking-wider border-b border-[#1F1F1F] pb-2 block">
            Crew Status Monitor
          </span>
          <div className="flex flex-col gap-3">
            {[
              {
                id: "Data Engineer",
                role: "Ingests raw exchange bhavcopy and aligns PIT timestamps",
                avatar: "DE",
              },
              {
                id: "Feature Agent",
                role: "Winsorizes, normalizes, and OLS-residualises factor exposures",
                avatar: "FE",
              },
              {
                id: "Modelling Agent",
                role: "Trains LambdaMART scorers, calibrates scores, computes IC",
                avatar: "MD",
              },
              {
                id: "Compliance Agent",
                role: "Scans for PII leakage, generates model cards and audit chains",
                avatar: "CO",
              },
            ].map((agent) => {
              const status = crewStatus[agent.id];
              return (
                <div
                  key={agent.id}
                  id={`crew-card-${agent.id.replace(/\s+/g, "-")}`}
                  className={`p-3.5 border rounded-xl flex items-center gap-3 transition-all ${
                    status === "active"
                      ? "bg-emerald-950/20 border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.1)]"
                      : status === "completed"
                      ? "bg-emerald-500/5 border-emerald-500/20"
                      : "bg-[#050505] border-[#1F1F1F]"
                  }`}
                >
                  <div className={`w-8 h-8 rounded flex items-center justify-center font-mono font-bold text-xs ${
                    status === "active"
                      ? "bg-emerald-500 text-black"
                      : status === "completed"
                      ? "bg-emerald-500/5 text-emerald-400 border border-emerald-500/20"
                      : "bg-[#0D0D0D] text-neutral-500 border border-[#1F1F1F]"
                  }`}>
                    {agent.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-semibold block ${
                        status === "active" ? "text-emerald-400 font-bold" : "text-neutral-200"
                      }`}>
                        {agent.id}
                      </span>
                      <span className={`text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded-full ${
                        status === "active" ? "bg-emerald-500/20 text-emerald-400 animate-pulse" :
                        status === "completed" ? "bg-emerald-500/5 text-emerald-400" :
                        "bg-[#0D0D0D] text-neutral-600"
                      }`}>
                        {status}
                      </span>
                    </div>
                    <span className="text-[10px] text-neutral-450 block mt-1 leading-normal truncate">
                      {agent.role}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-[#050505] p-4 border border-[#1F1F1F] rounded-xl flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-[10px] leading-relaxed text-neutral-400 font-sans">
              <span className="font-semibold text-neutral-350 block mb-0.5">Strict Digital Guardrails Enabled</span>
              Under least-privilege IAM control. Any state-changing actions (S3 deletes, SageMaker deploys) are subject to automated audit-gate triggers.
            </div>
          </div>
        </div>

        {/* Console Execution Log */}
        <div className="lg:col-span-8 bg-[#050505] border border-[#1F1F1F] rounded-xl p-4 flex flex-col h-[400px]">
          <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-3 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#1F1F1F]"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-[#1F1F1F]"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-[#1F1F1F]"></div>
              <span className="text-[11px] font-mono text-neutral-500 ml-1">agent_graph_orchestration.log</span>
            </div>
            {isRunning && (
              <span className="text-[10px] font-mono text-neutral-400 animate-pulse flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
                Executing Pipeline Nodes...
              </span>
            )}
          </div>

          {/* Messages list */}
          <div id="messages-log-list" className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1 font-mono scrollbar-thin scrollbar-thumb-slate-800">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-neutral-600 gap-2">
                <Terminal className="w-8 h-8 stroke-1 text-neutral-750" />
                <span className="text-xs">No active pipeline. Enter a command below to stand up AWS quant infrastructure.</span>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div key={msg.id || idx} className="text-xs leading-relaxed border-b border-[#1F1F1F]/60 pb-2.5">
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="text-neutral-500">{msg.timestamp}</span>
                    <span className={`font-bold ${
                      msg.sender === "orchestrator" ? "text-emerald-400" :
                      msg.sender === "Data Engineer" ? "text-amber-400" :
                      msg.sender === "Feature Agent" ? "text-purple-400" :
                      msg.sender === "Modelling Agent" ? "text-rose-450" :
                      "text-emerald-400"
                    }`}>
                      [{msg.sender}]
                    </span>
                  </div>
                  <p className="text-neutral-200 mt-1 pl-4 font-sans">{msg.text}</p>
                  
                  {msg.isToolCall && msg.toolDetails && (
                    <div className="mt-2 ml-4 p-2.5 bg-[#0D0D0D] border border-[#1F1F1F]">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                          <Database className="w-3 h-3" />
                          Tool Call: {msg.toolDetails.name}()
                        </span>
                        <span className="text-[9px] bg-emerald-500/5 text-emerald-400 border border-emerald-500/20 px-1.5 rounded">
                          Validated Approval
                        </span>
                      </div>
                      <div className="mt-1 grid grid-cols-2 gap-2 text-[9px] font-mono">
                        <div className="text-neutral-500">
                          Args: <span className="text-neutral-300">{JSON.stringify(msg.toolDetails.args)}</span>
                        </div>
                        <div className="text-neutral-500 text-right">
                          Result: <span className="text-emerald-400">{JSON.stringify(msg.toolDetails.result)}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Form input */}
          <div className="border-t border-[#1F1F1F] pt-3 mt-3 flex gap-2">
            <input
              id="workbench-prompt-input"
              type="text"
              disabled={isRunning}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="Deploy a survivorship-safe value-momentum pipeline on AWS S3..."
              className="flex-1 bg-[#0D0D0D] border border-[#1F1F1F] rounded px-3 py-2 text-xs text-neutral-100 placeholder-neutral-600 focus:border-emerald-500/60 focus:outline-none"
            />
            <button
              id="send-prompt-btn"
              disabled={isRunning || !inputText.trim()}
              onClick={handleSend}
              className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:bg-[#121212] disabled:text-neutral-600 disabled:cursor-not-allowed text-black font-bold uppercase tracking-wider px-3 rounded flex items-center justify-center transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
