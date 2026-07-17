export interface StockData {
  date: string;       // YYYY-MM-DD
  symbol: string;     // e.g. "RELIANCE"
  sector: string;     // e.g. "Energy"
  close: number;      // Adjusted close price in INR
  volume: number;     // Volume traded
  mcap: number;       // Market capitalization in Cr
  log_mcap: number;   // Log of market cap
  
  // Raw factor values
  EarningsYield: number; // Value
  ROE: number;           // Quality
  EPS_Rev_3m: number;    // Growth / Revisions
  mom_12_1: number;      // Momentum
  idio_vol: number;      // Low-Risk (lower is better, or inverted)
  adv_20: number;        // Flow / Microstructure (average daily value)
  
  // Future returns (computed for horizons)
  fwd_ret: number;       // 1-period forward return (e.g. 1 quarter)
  fwd_ret_2: number;     // 2-periods forward return
  fwd_ret_4: number;     // 4-periods forward return
}

export interface FactorDefinition {
  id: string;
  name: string;
  family: "Value" | "Momentum" | "Quality" | "Growth" | "Low-risk" | "Flow";
  description: string;
  direction: 1 | -1; // 1: higher is better, -1: lower is better
}

export interface SimulationParams {
  levelId: number;
  factors: { [factorId: string]: number }; // Weights for each factor
  useNeutralisation: boolean;
  winsorisationStd: number; // e.g. 3.0
  calibrationMethod: "isotonic" | "platt" | "none";
  conformalAlpha: number; // e.g. 0.2
  modelChoice: "composite" | "lightgbm" | "ensemble";
  rebalancePeriod: number; // e.g. 1, 2, 4
  transactionCostBps: number; // e.g. 25
  optunaEnabled?: boolean;
}

export interface FamaMacBethResult {
  factorId: string;
  meanBeta: number;
  tStat: number;
}

export interface ICCurvePoint {
  horizon: number;
  ic: number;
}

export interface ReliabilityPoint {
  binMin: number;
  binMax: number;
  meanConfidence: number;
  meanAccuracy: number;
  count: number;
}

export interface BacktestPoint {
  date: string;
  deciles: { [decileKey: string]: number }; // cumulative return of each decile
  portfolioReturn: number; // return of chosen conformal portfolio
  benchmarkReturn: number; // return of median or benchmark index
  cumulativePortfolio: number;
  cumulativeBenchmark: number;
}

export interface ModelCard {
  model_id: string;
  created: string;
  universe: string;
  train_period: string;
  label: string;
  features: string[];
  ensemble_spec: string;
  champion_over: string;
  cv: string;
  oos_mean_ic: number;
  oos_ic_ir: number;
  oos_ic_tstat: number;
  ece: number;
  known_limitations: string;
  approved_by: string;
  approved_on: string;
  code_commit: string;
  data_snapshot: string;
}

export interface AuditRecord {
  ts: number;
  agent: string;
  tool: string;
  args: any;
  result_hash: string;
  prev: string;
  hash: string;
}

export interface LineageNode {
  id: string;
  label: string;
  type: "data" | "process" | "model" | "metric";
  dependencies: string[];
}

export interface SimulationResult {
  params: SimulationParams;
  dates: string[];
  meanIC: number;
  icIR: number;
  icTStat: number;
  hitRate: number;
  icCurve: ICCurvePoint[];
  ece: number;
  reliabilityDiagram: ReliabilityPoint[];
  conformalThreshold: number;
  conformalCoverage: number;
  conformalSelectivity: number; // fraction of stocks admitted
  famaMacBeth: FamaMacBethResult[];
  decileStats: {
    decileKey: string;
    meanReturn: number;
    cumulativeReturn: number;
  }[];
  longShortSpreadGross: number;
  longShortSpreadNet: number;
  turnover: number;
  informationRatio: number;
  backtestSeries: BacktestPoint[];
  shapValues: { [symbol: string]: { [factorId: string]: number } };
  modelCard: ModelCard;
  auditChain: AuditRecord[];
  lineage: LineageNode[];
  levelPassed: boolean;
  feedback: string;
}

export interface Level {
  id: number;
  title: string;
  subtitle: string;
  goalDescription: string;
  instructions: string;
  constraints: string;
  passingCriteria: string;
  points: number;
  unlocked: boolean;
  passed: boolean;
}

export interface AgentChatMessage {
  id: string;
  sender: "user" | "orchestrator" | "Data Engineer" | "Feature Agent" | "Modelling Agent" | "Compliance Agent";
  text: string;
  timestamp: string;
  isToolCall?: boolean;
  toolDetails?: {
    name: string;
    args: any;
    status: "pending" | "approved" | "completed" | "blocked";
    result?: any;
  };
}
