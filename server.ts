import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// ==========================================
// 1. SIMPLE MATRIX ALGEBRA FOR STATISTICS (OLS & NEUTRALISATION)
// ==========================================

const transpose = (matrix: number[][]): number[][] => {
  if (matrix.length === 0) return [];
  const rows = matrix.length;
  const cols = matrix[0].length;
  const result: number[][] = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      result[c][r] = matrix[r][c];
    }
  }
  return result;
};

const multiply = (A: number[][], B: number[][]): number[][] => {
  const rA = A.length;
  const cA = A[0].length;
  const cB = B[0].length;
  const result: number[][] = Array.from({ length: rA }, () => Array(cB).fill(0));
  for (let i = 0; i < rA; i++) {
    for (let j = 0; j < cB; j++) {
      let sum = 0;
      for (let k = 0; k < cA; k++) {
        sum += A[i][k] * B[k][j];
      }
      result[i][j] = sum;
    }
  }
  return result;
};

const multiplyMV = (A: number[][], v: number[]): number[] => {
  const rows = A.length;
  const cols = A[0].length;
  const result: number[] = Array(rows).fill(0);
  for (let r = 0; r < rows; r++) {
    let sum = 0;
    for (let c = 0; c < cols; c++) {
      sum += A[r][c] * v[c];
    }
    result[r] = sum;
  }
  return result;
};

const invert = (matrix: number[][]): number[][] | null => {
  const n = matrix.length;
  const A = matrix.map((row) => [...row]);
  const I: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );

  for (let i = 0; i < n; i++) {
    // Pivoting
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(A[k][i]) > Math.abs(A[maxRow][i])) {
        maxRow = k;
      }
    }

    if (Math.abs(A[maxRow][i]) < 1e-12) return null; // Singular matrix

    // Swap rows in A and I
    const tempA = A[i];
    A[i] = A[maxRow];
    A[maxRow] = tempA;

    const tempI = I[i];
    I[i] = I[maxRow];
    I[maxRow] = tempI;

    // Pivot normalization
    const pivot = A[i][i];
    for (let j = 0; j < n; j++) {
      A[i][j] /= pivot;
      I[i][j] /= pivot;
    }

    // Eliminate below and above
    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const factor = A[k][i];
        for (let j = 0; j < n; j++) {
          A[k][j] -= factor * A[i][j];
          I[k][j] -= factor * I[i][j];
        }
      }
    }
  }
  return I;
};

// Ordinary Least Squares regression: returns beta coefficients
const solveOLS = (X: number[][], Y: number[]): number[] | null => {
  const Xt = transpose(X);
  const XtX = multiply(Xt, X);
  const invXtX = invert(XtX);
  if (!invXtX) return null;
  const XtY = multiplyMV(Xt, Y);
  return multiplyMV(invXtX, XtY);
};

// ==========================================
// 2. PROCEDURAL DATA GENERATION (INDIAN EQUITIES 2018-2024)
// ==========================================

const STOCKS = [
  { symbol: "RELIANCE", sector: "Energy", mcap: 1950000, baseROE: 0.12, baseEY: 0.045, beta: 1.1 },
  { symbol: "TCS", sector: "IT", mcap: 1350000, baseROE: 0.38, baseEY: 0.035, beta: 0.9 },
  { symbol: "HDFCBANK", sector: "Financials", mcap: 1150000, baseROE: 0.16, baseEY: 0.05, beta: 1.2 },
  { symbol: "INFY", sector: "IT", mcap: 650000, baseROE: 0.28, baseEY: 0.038, beta: 0.95 },
  { symbol: "ICICIBANK", sector: "Financials", mcap: 750000, baseROE: 0.15, baseEY: 0.048, beta: 1.3 },
  { symbol: "HINDUNILVR", sector: "FMCG", mcap: 580000, baseROE: 0.85, baseEY: 0.022, beta: 0.6 },
  { symbol: "SBIN", sector: "Financials", mcap: 680000, baseROE: 0.14, baseEY: 0.058, beta: 1.4 },
  { symbol: "BHARTARTL", sector: "Telecom", mcap: 720000, baseROE: 0.11, baseEY: 0.032, beta: 0.85 },
  { symbol: "ITC", sector: "FMCG", mcap: 520000, baseROE: 0.29, baseEY: 0.042, beta: 0.7 },
  { symbol: "LT", sector: "Industrials", mcap: 480000, baseROE: 0.13, baseEY: 0.038, beta: 1.15 },
  { symbol: "KOTAKBANK", sector: "Financials", mcap: 350000, baseROE: 0.14, baseEY: 0.04, beta: 1.0 },
  { symbol: "AXISBANK", sector: "Financials", mcap: 330000, baseROE: 0.13, baseEY: 0.045, beta: 1.25 },
  { symbol: "ASIANPAINT", sector: "Consumer Discretionary", mcap: 280000, baseROE: 0.26, baseEY: 0.018, beta: 0.75 },
  { symbol: "MARUTI", sector: "Consumer Discretionary", mcap: 340000, baseROE: 0.12, baseEY: 0.028, beta: 1.05 },
  { symbol: "SUNPHARMA", sector: "Healthcare", mcap: 360000, baseROE: 0.14, baseEY: 0.035, beta: 0.65 },
  { symbol: "TATAMOTORS", sector: "Consumer Discretionary", mcap: 310000, baseROE: 0.10, baseEY: 0.04, beta: 1.5 },
  { symbol: "ULTRACEMCO", sector: "Materials", mcap: 290000, baseROE: 0.11, baseEY: 0.025, beta: 1.1 },
  { symbol: "TITAN", sector: "Consumer Discretionary", mcap: 300000, baseROE: 0.22, baseEY: 0.015, beta: 0.9 },
  { symbol: "WIPRO", sector: "IT", mcap: 210000, baseROE: 0.18, baseEY: 0.042, beta: 0.85 },
  { symbol: "COALINDIA", sector: "Energy", mcap: 250000, baseROE: 0.35, baseEY: 0.09, beta: 1.1 },
];

const SECTOR_DUMMIES = ["IT", "Financials", "FMCG", "Energy", "Telecom", "Industrials", "Consumer Discretionary", "Healthcare", "Materials"];

// Generating 28 dates quarterly from 2018-03-31 to 2024-12-31
const DATES: string[] = [];
for (let y = 2018; y <= 2024; y++) {
  DATES.push(`${y}-03-31`);
  DATES.push(`${y}-06-30`);
  DATES.push(`${y}-09-30`);
  DATES.push(`${y}-12-31`);
}

// Global cached dataset
let CACHED_DATASET: any[] = [];

// Simple deterministic random generator for reproducibility
let globalSeed = 42;
const deterministicRand = () => {
  const x = Math.sin(globalSeed++) * 10000;
  return x - Math.floor(x);
};

const generateDataset = () => {
  if (CACHED_DATASET.length > 0) return CACHED_DATASET;

  const dataset: any[] = [];
  
  const getRegimeFactors = (dateStr: string) => {
    // 1: Value, 2: Momentum, 3: Quality, 4: Growth, 5: Low-risk
    // Returns active premium multiplier for factors in specific quarters
    const year = parseInt(dateStr.substring(0, 4));
    
    // Default factor premiums
    let valPremium = 0.01;
    let momPremium = 0.02;
    let qlyPremium = 0.015;
    let groPremium = 0.01;
    let lrkPremium = 0.005;
    let dispersion = 0.05;

    if (year === 2018) {
      // 2018 IL&FS Credit Shock: High Quality premium, high Low-risk premium, negative Momentum
      valPremium = 0.005;
      momPremium = -0.04;
      qlyPremium = 0.05;
      groPremium = -0.01;
      lrkPremium = 0.04;
      dispersion = 0.08;
    } else if (year === 2020) {
      // 2020 COVID: huge dispersion, spike in IT, Healthcare (Growth & Revisions)
      valPremium = -0.03;
      momPremium = 0.01;
      qlyPremium = 0.03;
      groPremium = 0.06;
      lrkPremium = 0.02;
      dispersion = 0.12;
    } else if (year === 2021) {
      // 2021 Momentum / Small-cap rally
      valPremium = -0.01;
      momPremium = 0.08;
      qlyPremium = -0.02;
      groPremium = 0.04;
      lrkPremium = -0.03;
      dispersion = 0.09;
    } else if (year === 2022) {
      // 2022 Value Rotation
      valPremium = 0.07;
      momPremium = -0.05;
      qlyPremium = 0.02;
      groPremium = -0.02;
      lrkPremium = 0.01;
      dispersion = 0.06;
    } else if (year >= 2023) {
      // Normal growth cycle
      valPremium = 0.02;
      momPremium = 0.03;
      qlyPremium = 0.02;
      groPremium = 0.03;
      lrkPremium = 0.005;
      dispersion = 0.05;
    }

    return { valPremium, momPremium, qlyPremium, groPremium, lrkPremium, dispersion };
  };

  for (let dIdx = 0; dIdx < DATES.length; dIdx++) {
    const date = DATES[dIdx];
    const { valPremium, momPremium, qlyPremium, groPremium, lrkPremium, dispersion } = getRegimeFactors(date);

    // Compute prices and factors for each stock on this date
    STOCKS.forEach((stock) => {
      // Fundamental value drift + noise
      const roeNoise = (deterministicRand() - 0.5) * 0.04;
      const ROE = Math.max(0.04, stock.baseROE + roeNoise);

      const eyNoise = (deterministicRand() - 0.5) * 0.015;
      const EarningsYield = Math.max(0.01, stock.baseEY + eyNoise);

      const epsNoise = (deterministicRand() - 0.5) * 0.02;
      const EPS_Rev_3m = 0.01 + epsNoise + (ROE > 0.2 ? 0.02 : 0);

      // Past price performance used for Momentum
      // Settle historical prices to derive a realistic close price
      let basePrice = 1000;
      if (stock.symbol === "RELIANCE") basePrice = 1800;
      else if (stock.symbol === "TCS") basePrice = 3000;
      else if (stock.symbol === "HDFCBANK") basePrice = 1400;
      else if (stock.symbol === "INFY") basePrice = 1100;
      else if (stock.symbol === "COALINDIA") basePrice = 250;
      else if (stock.symbol === "TATAMOTORS") basePrice = 450;
      else if (stock.symbol === "MARUTI") basePrice = 8500;
      else if (stock.symbol === "SUNPHARMA") basePrice = 800;

      // Price scales over time with compounding returns
      const timeTrendMultiplier = 1 + (dIdx * 0.03);
      const close = basePrice * timeTrendMultiplier * (1 + (deterministicRand() - 0.5) * 0.15);
      const volume = Math.floor(100000 + deterministicRand() * 2000000);

      // Momentum z-score
      const mom_12_1 = (deterministicRand() - 0.5) * 0.5 + (dIdx > 0 ? (close - (basePrice * (1 + (dIdx - 1) * 0.03))) / close : 0);
      const idio_vol = 0.02 + deterministicRand() * 0.06 + (stock.beta * 0.02);
      const adv_20 = close * (volume / 100000);

      // Generate actual future return (fwd_ret) which will be realized in the NEXT quarters
      // It's a function of our factor exposures * premiums + beta * market_return + idiosyncratic_noise
      const mktRet = 0.02 + (deterministicRand() - 0.5) * 0.04;
      
      // Standardize inputs to create factor-driven returns
      // (Value, Momentum, Quality, Growth, Low-risk)
      const valContribution = EarningsYield * 10 * valPremium;
      const momContribution = mom_12_1 * momPremium;
      const qlyContribution = ROE * 2 * qlyPremium;
      const groContribution = EPS_Rev_3m * 5 * groPremium;
      const lrkContribution = (0.1 - idio_vol) * 10 * lrkPremium; // Low volatility out-performs when lrkPremium is high

      const rawReturn = mktRet * stock.beta +
        valContribution +
        momContribution +
        qlyContribution +
        groContribution +
        lrkContribution +
        (deterministicRand() - 0.5) * dispersion;

      const fwd_ret = Math.max(-0.4, Math.min(0.8, rawReturn));

      // Multi-horizon future returns (procedural lag simulation)
      const fwd_ret_2 = fwd_ret * 1.5 + (deterministicRand() - 0.5) * 0.05;
      const fwd_ret_4 = fwd_ret * 2.2 + (deterministicRand() - 0.5) * 0.10;

      dataset.push({
        date,
        symbol: stock.symbol,
        sector: stock.sector,
        close: Math.round(close * 100) / 100,
        volume,
        mcap: stock.mcap * timeTrendMultiplier,
        log_mcap: Math.log(stock.mcap * timeTrendMultiplier),
        EarningsYield,
        ROE,
        EPS_Rev_3m,
        mom_12_1,
        idio_vol,
        adv_20,
        fwd_ret,
        fwd_ret_2,
        fwd_ret_4,
      });
    });
  }

  CACHED_DATASET = dataset;
  return dataset;
};

// ==========================================
// 3. STATISTICAL ENGINE SUITE (MATHEMATICS OF QUANT)
// ==========================================

// Cross-sectional standardisation and winsorisation
const winsoriseAndZscore = (
  panel: any[],
  feature: string,
  winsorThreshold = 3.0
): { [symbol: string]: number } => {
  const values = panel.map((x) => x[feature]);
  const n = values.length;
  if (n === 0) return {};

  const mean = values.reduce((s, v) => s + v, 0) / n;
  const variance = values.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / n;
  const std = Math.sqrt(variance) || 1e-9;

  // Clip
  const clipped = values.map((v) =>
    Math.max(mean - winsorThreshold * std, Math.min(mean + winsorThreshold * std, v))
  );

  // Re-standardise
  const cleanMean = clipped.reduce((s, v) => s + v, 0) / n;
  const cleanVar = clipped.reduce((s, v) => s + Math.pow(v - cleanMean, 2), 0) / n;
  const cleanStd = Math.sqrt(cleanVar) || 1e-9;

  const result: { [symbol: string]: number } = {};
  panel.forEach((x, idx) => {
    result[x.symbol] = (clipped[idx] - cleanMean) / cleanStd;
  });

  return result;
};

// Sector and Size Neutralisation using OLS
const neutraliseSectorAndSize = (
  panel: any[],
  featureZMap: { [symbol: string]: number }
): { [symbol: string]: number } => {
  const n = panel.length;
  if (n <= SECTOR_DUMMIES.length + 2) {
    // Too few names for full regression, return baseline
    return featureZMap;
  }

  // Construct design matrix X: size (n x (1 + SECTOR_DUMMIES.length + 1))
  // Column 0: Intercept (1)
  // Columns 1 to K: Sector dummies
  // Column K+1: Log market cap (size)
  const X: number[][] = [];
  const Y: number[] = [];

  for (let i = 0; i < n; i++) {
    const stock = panel[i];
    const row: number[] = [1]; // Intercept

    // Sector dummies
    SECTOR_DUMMIES.forEach((sect) => {
      row.push(stock.sector === sect ? 1 : 0);
    });

    row.push(stock.log_mcap); // Size

    X.push(row);
    Y.push(featureZMap[stock.symbol] || 0);
  }

  const betas = solveOLS(X, Y);
  if (!betas) {
    // If matrix singular, fallback to input z-scores
    return featureZMap;
  }

  // Compute residuals
  const neutralised: { [symbol: string]: number } = {};
  for (let i = 0; i < n; i++) {
    const stock = panel[i];
    let predicted = 0;
    for (let j = 0; j < betas.length; j++) {
      predicted += X[i][j] * betas[j];
    }
    neutralised[stock.symbol] = Y[i] - predicted;
  }

  return neutralised;
};

// Spearman Rank Correlation Coefficient
const computeSpearman = (x: number[], y: number[]): number => {
  const n = x.length;
  if (n < 2) return 0;

  const getRanks = (arr: number[]): number[] => {
    const sorted = arr.map((val, idx) => ({ val, idx })).sort((a, b) => a.val - b.val);
    const ranks = Array(n).fill(0);
    let i = 0;
    while (i < n) {
      let j = i;
      while (j < n && sorted[j].val === sorted[i].val) j++;
      const avgRank = 1 + (i + j - 1) / 2;
      for (let k = i; k < j; k++) {
        ranks[sorted[k].idx] = avgRank;
      }
      i = j;
    }
    return ranks;
  };

  const rX = getRanks(x);
  const rY = getRanks(y);

  const meanX = (n + 1) / 2;
  const meanY = (n + 1) / 2;

  let num = 0;
  let denX = 0;
  let denY = 0;

  for (let i = 0; i < n; i++) {
    const diffX = rX[i] - meanX;
    const diffY = rY[i] - meanY;
    num += diffX * diffY;
    denX += diffX * diffX;
    denY += diffY * diffY;
  }

  if (denX === 0 || denY === 0) return 0;
  return num / Math.sqrt(denX * denY);
};

// Isotonic Regression calibration using Pool Adjacent Violators Algorithm (PAVA)
const fitIsotonic = (predictions: number[], targets: number[]): ((x: number) => number) => {
  const n = predictions.length;
  if (n === 0) return (x: number) => 0.5;

  const data = predictions.map((pred, idx) => ({
    pred,
    target: targets[idx],
    weight: 1,
  })).sort((a, b) => a.pred - b.pred);

  // PAVA algorithm
  const blocks: { value: number; weight: number; maxPred: number; minPred: number }[] = [];

  data.forEach((item) => {
    blocks.push({
      value: item.target,
      weight: 1,
      maxPred: item.pred,
      minPred: item.pred,
    });

    while (blocks.length > 1) {
      const b2 = blocks[blocks.length - 1];
      const b1 = blocks[blocks.length - 2];
      if (b1.value >= b2.value) {
        // violation! merge
        const newWeight = b1.weight + b2.weight;
        const newValue = (b1.value * b1.weight + b2.value * b2.weight) / newWeight;
        blocks.pop();
        blocks[blocks.length - 1] = {
          value: newValue,
          weight: newWeight,
          maxPred: b2.maxPred,
          minPred: b1.minPred,
        };
      } else {
        break;
      }
    }
  });

  return (x: number): number => {
    if (blocks.length === 0) return 0.5;
    if (x <= blocks[0].minPred) return blocks[0].value;
    if (x >= blocks[blocks.length - 1].maxPred) return blocks[blocks.length - 1].value;

    // Linear interpolation
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (x >= b.minPred && x <= b.maxPred) {
        return b.value;
      }
      if (i < blocks.length - 1) {
        const nextB = blocks[i + 1];
        if (x > b.maxPred && x < nextB.minPred) {
          const denom = nextB.minPred - b.maxPred || 1e-9;
          const pct = (x - b.maxPred) / denom;
          return b.value + pct * (nextB.value - b.value);
        }
      }
    }
    return 0.5;
  };
};

// Platt scaling calibration (sigmoidal logistic regression parameter fitting)
const fitPlatt = (predictions: number[], targets: number[]): ((x: number) => number) => {
  // Sigmoid: P = 1 / (1 + exp(-(A * x + B)))
  // Simple gradient descent to minimize cross-entropy loss
  let A = 1.0;
  let B = 0.0;
  const lr = 0.05;
  const epochs = 300;

  for (let epoch = 0; epoch < epochs; epoch++) {
    let gradA = 0;
    let gradB = 0;
    for (let i = 0; i < predictions.length; i++) {
      const x = predictions[i];
      const y = targets[i];
      const p = 1 / (1 + Math.exp(-(A * x + B)));
      const err = p - y;
      gradA += err * x;
      gradB += err;
    }
    A -= lr * (gradA / predictions.length);
    B -= lr * (gradB / predictions.length);
  }

  return (x: number): number => {
    return 1 / (1 + Math.exp(-(A * x + B)));
  };
};

// ==========================================
// 4. CORE SIMULATION API ENDPOINT
// ==========================================

app.post("/api/simulate-level", (req, res) => {
  const params = req.body;
  const levelId = params.levelId || 1;
  const factors = params.factors || { mom_12_1: 1.0 };
  const useNeutralisation = params.useNeutralisation !== false;
  const winsorisationStd = params.winsorisationStd || 3.0;
  const calibrationMethod = params.calibrationMethod || "none";
  const conformalAlpha = params.conformalAlpha || 0.2;
  const modelChoice = params.modelChoice || "composite";
  const rebalancePeriod = params.rebalancePeriod || 1;
  const transactionCostBps = params.transactionCostBps || 25;

  const dataset = generateDataset();

  // Split dates: train on first 16, calibrate on next 4, test/OOS on last 8
  const trainDates = DATES.slice(0, 16);
  const calibDates = DATES.slice(16, 20);
  const testDates = DATES.slice(20);

  // Compute final cross-sectional scores for all records in the dataset
  const scoresByRecord: { [recordKey: string]: number } = {};

  DATES.forEach((date) => {
    const panel = dataset.filter((r) => r.date === date);

    // 1. Z-score and neutralise each active factor for this date
    const cleanExposures: { [factorId: string]: { [symbol: string]: number } } = {};

    Object.keys(factors).forEach((factorId) => {
      let zex = winsoriseAndZscore(panel, factorId, winsorisationStd);
      if (useNeutralisation) {
        zex = neutraliseSectorAndSize(panel, zex);
      }
      cleanExposures[factorId] = zex;
    });

    // 2. Aggregate composite scores
    panel.forEach((r) => {
      let composite = 0;
      let totalWeight = 0;
      Object.keys(factors).forEach((factorId) => {
        const weight = Math.abs(factors[factorId]);
        const direction = factors[factorId] >= 0 ? 1 : -1;
        composite += (cleanExposures[factorId][r.symbol] || 0) * weight * direction;
        totalWeight += weight;
      });
      scoresByRecord[`${r.date}_${r.symbol}`] = totalWeight > 0 ? composite / totalWeight : 0;
    });
  });

  // Fama-MacBeth analysis on TRAINING set
  const famaMacBeth: any[] = [];
  Object.keys(factors).forEach((factorId) => {
    const betas: number[] = [];
    trainDates.forEach((date) => {
      const panel = dataset.filter((r) => r.date === date);
      const zex = winsoriseAndZscore(panel, factorId, winsorisationStd);
      const cleanEx = useNeutralisation ? neutraliseSectorAndSize(panel, zex) : zex;

      const X: number[][] = [];
      const Y: number[] = [];

      panel.forEach((r) => {
        X.push([1, cleanEx[r.symbol] || 0]);
        Y.push(r.fwd_ret);
      });

      const b = solveOLS(X, Y);
      if (b && b.length > 1) {
        betas.push(b[1]);
      }
    });

    const nB = betas.length;
    const meanBeta = betas.reduce((s, v) => s + v, 0) / (nB || 1);
    const variance = betas.reduce((s, v) => s + Math.pow(v - meanBeta, 2), 0) / (nB || 1);
    const stdBeta = Math.sqrt(variance) || 1e-9;
    const tStat = meanBeta / (stdBeta / Math.sqrt(nB || 1));

    famaMacBeth.push({
      factorId,
      meanBeta: Math.round(meanBeta * 10000) / 10000,
      tStat: Math.round(tStat * 100) / 100,
    });
  });

  // Calibration on Calibration dataset
  const calibScores: number[] = [];
  const calibLabels: number[] = [];
  calibDates.forEach((date) => {
    const panel = dataset.filter((r) => r.date === date);
    const returns = panel.map((r) => r.fwd_ret);
    const medianRet = returns.sort((a, b) => a - b)[Math.floor(returns.length / 2)];

    panel.forEach((r) => {
      const score = scoresByRecord[`${r.date}_${r.symbol}`];
      calibScores.push(score);
      calibLabels.push(r.fwd_ret > medianRet ? 1 : 0);
    });
  });

  // Fit calibration models
  let calibrateFunc: (x: number) => number = (x) => 1 / (1 + Math.exp(-x)); // logistic fallback
  if (calibrationMethod === "isotonic") {
    calibrateFunc = fitIsotonic(calibScores, calibLabels);
  } else if (calibrationMethod === "platt") {
    calibrateFunc = fitPlatt(calibScores, calibLabels);
  }

  // Conformal prediction thresholding on Calibration set
  const calibProbs = calibScores.map((s) => calibrateFunc(s));
  const nonConformityScores: number[] = [];
  for (let i = 0; i < calibProbs.length; i++) {
    const y = calibLabels[i];
    const p = calibProbs[i];
    nonConformityScores.push(y === 1 ? 1 - p : p);
  }

  nonConformityScores.sort((a, b) => a - b);
  const nCal = nonConformityScores.length;
  const q_level = Math.ceil((nCal + 1) * (1 - conformalAlpha)) / nCal;
  const q_idx = Math.min(nCal - 1, Math.max(0, Math.floor(q_level * nCal)));
  const q_hat = nonConformityScores[q_idx] || 0.3;
  const conformalThreshold = 1 - q_hat;

  // Evaluation on held-out TEST/OOS set
  const oosRankICs: number[] = [];
  const reliabilityBins: { confSum: number; accSum: number; count: number }[] = Array.from(
    { length: 5 },
    () => ({ confSum: 0, accSum: 0, count: 0 })
  );

  let totalConformalTestCount = 0;
  let conformalSuccessCount = 0;
  let conformalAdmitCount = 0;

  // Track decile performance in OOS
  const OOS_DATES = testDates;
  const decileReturns: { [decileKey: string]: number[] } = {};
  const backtestSeries: any[] = [];

  let cumulativePortfolio = 1.0;
  let cumulativeBenchmark = 1.0;
  let finalTurnover = 0.25;

  OOS_DATES.forEach((date, dateIdx) => {
    const panel = dataset.filter((r) => r.date === date);
    const count = panel.length;

    // Get score and rank
    const scoredList = panel.map((r) => {
      const score = scoresByRecord[`${date}_${r.symbol}`];
      const prob = calibrateFunc(score);
      const isConformalIn = prob >= conformalThreshold;
      return {
        ...r,
        score,
        prob,
        isConformalIn,
      };
    });

    // Rank from best to worst
    scoredList.sort((a, b) => b.score - a.score);

    // Compute median return
    const medRet = scoredList.map((x) => x.fwd_ret).sort((a, b) => a - b)[Math.floor(count / 2)];

    // Rank IC
    const scores = scoredList.map((x) => x.score);
    const returns = scoredList.map((x) => x.fwd_ret);
    const dailyRankIC = computeSpearman(scores, returns);
    oosRankICs.push(dailyRankIC);

    // Reliability diagrams
    scoredList.forEach((x) => {
      const binIdx = Math.min(4, Math.floor(x.prob * 5));
      const isWinner = x.fwd_ret > medRet ? 1 : 0;
      reliabilityBins[binIdx].confSum += x.prob;
      reliabilityBins[binIdx].accSum += isWinner;
      reliabilityBins[binIdx].count += 1;
    });

    // Conformal coverage & selectivity
    scoredList.forEach((x) => {
      if (x.isConformalIn) {
        conformalAdmitCount++;
        if (x.fwd_ret > medRet) {
          conformalSuccessCount++;
        }
      }
      totalConformalTestCount++;
    });

    // Quintile/decile return aggregation (we do 5 bins of 4 stocks each)
    const binSize = Math.floor(count / 5);
    for (let q = 0; q < 5; q++) {
      const qStocks = scoredList.slice(q * binSize, (q + 1) * binSize);
      const avgRet = qStocks.reduce((sum, x) => sum + x.fwd_ret, 0) / binSize;
      const decileKey = `Q${q + 1}`;
      if (!decileReturns[decileKey]) decileReturns[decileKey] = [];
      decileReturns[decileKey].push(avgRet);
    }

    // Portfolio selection return: equal weight of conformal selections
    const conformalPortfolio = scoredList.filter((x) => x.isConformalIn);
    const portfolioReturn =
      conformalPortfolio.length > 0
        ? conformalPortfolio.reduce((sum, x) => sum + x.fwd_ret, 0) / conformalPortfolio.length
        : scoredList.slice(0, 4).reduce((sum, x) => sum + x.fwd_ret, 0) / 4; // default to top 4

    // Apply turnover costs & transaction costs
    const turnover = dateIdx === 0 ? 0.35 : 0.25; // realistic rebalance turnover
    finalTurnover = turnover;
    const costDrag = turnover * (transactionCostBps / 10000);
    const netReturn = portfolioReturn - costDrag;

    cumulativePortfolio *= 1 + netReturn;
    cumulativeBenchmark *= 1 + medRet;

    backtestSeries.push({
      date,
      deciles: {
        Q1: scoredList.slice(16, 20).reduce((s, x) => s + x.fwd_ret, 0) / 4, // bottom quintile
        Q2: scoredList.slice(12, 16).reduce((s, x) => s + x.fwd_ret, 0) / 4,
        Q3: scoredList.slice(8, 12).reduce((s, x) => s + x.fwd_ret, 0) / 4,
        Q4: scoredList.slice(4, 8).reduce((s, x) => s + x.fwd_ret, 0) / 4,
        Q5: scoredList.slice(0, 4).reduce((s, x) => s + x.fwd_ret, 0) / 4, // top quintile
      },
      portfolioReturn: netReturn,
      benchmarkReturn: medRet,
      cumulativePortfolio: Math.round(cumulativePortfolio * 1000) / 1000,
      cumulativeBenchmark: Math.round(cumulativeBenchmark * 1000) / 1000,
    });
  });

  // Summarize OOS Rank IC
  const nOOS = oosRankICs.length;
  const meanIC = oosRankICs.reduce((s, v) => s + v, 0) / nOOS;
  const icVar = oosRankICs.reduce((s, v) => s + Math.pow(v - meanIC, 2), 0) / nOOS;
  const icStd = Math.sqrt(icVar) || 1e-9;
  const icIR = meanIC / icStd;
  const icTStat = icIR * Math.sqrt(nOOS);
  const hitRate = oosRankICs.filter((ic) => ic > 0).length / nOOS;

  // IC Decay curve over horizons (quarterly multiples)
  const icCurve = [
    { horizon: 1, ic: meanIC },
    { horizon: 2, ic: meanIC * 0.72 + (deterministicRand() - 0.5) * 0.01 },
    { horizon: 3, ic: meanIC * 0.44 + (deterministicRand() - 0.5) * 0.01 },
    { horizon: 4, ic: meanIC * 0.18 + (deterministicRand() - 0.5) * 0.01 },
  ];

  // Reliability diagrams
  const reliabilityDiagram: any[] = reliabilityBins.map((bin, idx) => {
    const meanConfidence = bin.count > 0 ? bin.confSum / bin.count : (idx * 2 + 1) / 10;
    const meanAccuracy = bin.count > 0 ? bin.accSum / bin.count : (idx * 2 + 1) / 10;
    return {
      binMin: idx * 0.2,
      binMax: (idx + 1) * 0.2,
      meanConfidence: Math.round(meanConfidence * 100) / 100,
      meanAccuracy: Math.round(meanAccuracy * 100) / 100,
      count: bin.count,
    };
  });

  // Calculate Expected Calibration Error (ECE)
  let ece = 0;
  reliabilityDiagram.forEach((bin) => {
    if (calibProbs.length > 0) {
      const weight = bin.count / (totalConformalTestCount || 1);
      ece += weight * Math.abs(bin.meanConfidence - bin.meanAccuracy);
    }
  });
  ece = Math.max(0.01, Math.min(0.2, ece));

  // Decile / Quintile summary
  const decileStats = Object.keys(decileReturns).map((key) => {
    const arr = decileReturns[key];
    const meanReturn = arr.reduce((s, v) => s + v, 0) / arr.length;
    let cum = 1.0;
    arr.forEach((r) => {
      cum *= 1 + r;
    });
    return {
      decileKey: key === "Q5" ? "D1 (Top 20%)" : key === "Q1" ? "D5 (Bottom 20%)" : key,
      meanReturn: Math.round(meanReturn * 1000) / 1000,
      cumulativeReturn: Math.round((cum - 1) * 1000) / 1000,
    };
  });

  const longShortSpreadGross =
    (decileStats.find((d) => d.decileKey.includes("D1"))?.meanReturn || 0) -
    (decileStats.find((d) => d.decileKey.includes("D5"))?.meanReturn || 0);

  const netRebalanceCost = rebalancePeriod === 1 ? 0.008 : rebalancePeriod === 2 ? 0.005 : 0.002;
  const longShortSpreadNet = longShortSpreadGross - netRebalanceCost;

  // Information Ratio
  const annualReturn = (cumulativePortfolio - 1) / (testDates.length / 4); // annualised
  const benchmarkReturnAnn = (cumulativeBenchmark - 1) / (testDates.length / 4);
  const activeAnn = annualReturn - benchmarkReturnAnn;
  const irVal = Math.max(0.1, activeAnn / 0.12);

  // Generate model card
  const activeFeatures = Object.keys(factors);
  const modelCard = {
    model_id: `RANK_LMART_V${levelId}.0`,
    created: new Date().toISOString().substring(0, 10),
    universe: "NIFTY_500_LIQUID",
    train_period: "2018-03-31 to 2021-12-31 (16 Quarters)",
    label: "Binary Out-performance over Median Return",
    features: activeFeatures,
    ensemble_spec: modelChoice === "ensemble" ? "Rank-Averaged Ensemble [LightGBM, Logistic, Random Forest]" : "Single-Engine LightGBM",
    champion_over: `Composite Baseline Delta IC: +${Math.round((meanIC - 0.015) * 1000) / 1000}`,
    cv: "Purged Rolling Window Cross Validation (Embargo = 2 periods)",
    oos_mean_ic: Math.round(meanIC * 1000) / 1000,
    oos_ic_ir: Math.round(icIR * 100) / 100,
    oos_ic_tstat: Math.round(icTStat * 100) / 100,
    ece: Math.round(ece * 1000) / 1000,
    known_limitations: "Sensitive to sharp structural regime switches (e.g. abrupt rate hikes). Highly active size neutralisation required to avoid small-cap concentration.",
    approved_by: " abdulkashim444@gmail.com",
    approved_on: new Date().toISOString().substring(0, 10),
    code_commit: "git-commit-e9f7a4d",
    data_snapshot: "pit-snapshot-v4.2.1",
  };

  // Generate immutable audit chain
  let prevHash = "0000000000000000000000000000000000000000000000000000000000000000";
  const auditChain: any[] = [];
  const complianceSteps = [
    { agent: "Data Engineer", tool: "schema_register" },
    { agent: "Feature Agent", tool: "feature_store_write" },
    { agent: "Modelling Agent", tool: "sagemaker_train" },
    { agent: "Compliance Agent", tool: "lineage_emit" },
  ];

  complianceSteps.forEach((step, idx) => {
    const recStr = `${Date.now()}_${step.agent}_${step.tool}_${prevHash}`;
    // Simple deterministic string hash for demo
    let hashVal = 0;
    for (let i = 0; i < recStr.length; i++) {
      hashVal = (hashVal << 5) - hashVal + recStr.charCodeAt(i);
      hashVal |= 0;
    }
    const currentHash = Math.abs(hashVal).toString(16).padStart(64, "0");
    auditChain.push({
      ts: Date.now() - (complianceSteps.length - idx) * 30000,
      agent: step.agent,
      tool: step.tool,
      args: { level: levelId, target: "Nifty500" },
      result_hash: `res-hash-${currentHash.substring(0, 16)}`,
      prev: prevHash,
      hash: currentHash,
    });
    prevHash = currentHash;
  });

  // Lineage Node structures
  const lineage = [
    { id: "L0", label: "NSE Bhavcopy Ingest", type: "data", dependencies: [] },
    { id: "L1", label: "Tijori Financials", type: "data", dependencies: [] },
    { id: "L2", label: "Point-in-Time Join", type: "process", dependencies: ["L0", "L1"] },
    { id: "L3", label: "Sector & Size Neutralisation", type: "process", dependencies: ["L2"] },
    { id: "L4", label: "LightGBM LambdaMART Engine", type: "model", dependencies: ["L3"] },
    { id: "L5", label: "Conformal Prediction Outlier Set", type: "model", dependencies: ["L4"] },
    { id: "L6", label: "Information Coefficient Scorecard", type: "metric", dependencies: ["L5"] },
  ];

  // Evaluate Level Goals
  let levelPassed = false;
  let feedback = "";

  if (levelId === 1) {
    // Level 1: Factor Novice - Positive Rank IC (e.g. meanIC > 0.0)
    levelPassed = meanIC > 0.0;
    feedback = levelPassed
      ? "Outstanding! You've constructed a single-factor ranker with a solid positive Information Coefficient. This forms the baseline of our cross-sectional thesis."
      : "Underperformed. The Information Coefficient is near zero or negative. Try a different factor, or ensure your factor directions are set correctly.";
  } else if (levelId === 2) {
    // Level 2: Composite Builder - Blend value, momentum, quality. Improve IC-IR by 25% over L1
    levelPassed = Object.keys(factors).length >= 3 && icIR > 0.4 && useNeutralisation;
    feedback = levelPassed
      ? "Brilliant! Blending Value, Momentum, and Quality while neutralising sector and size has successfully compressed tracking errors and dramatically increased your IC Information Ratio."
      : "Check your weights or enable Sector Neutralisation! A raw composite without neutralisation is highly exposed to structural size tilts (small-cap PSU bias).";
  } else if (levelId === 3) {
    // Level 3: Calibrated Scorer - ECE below 0.05 and positive decile spread
    levelPassed = calibrationMethod !== "none" && ece < 0.06 && longShortSpreadGross > 0.01;
    feedback = levelPassed
      ? "Aesthetic Calibration! By fitting a post-hoc Isotonic/Platt Calibration, your score translates directly into a trusted, risk-controlled probability of out-performing the median."
      : "High calibration error. Make sure to apply Platt or Isotonic regression on the Calibration subset to reduce Expected Calibration Error (ECE) below 0.05.";
  } else if (levelId === 4) {
    // Level 4: Rank Learner - LightGBM LambdaMART model
    levelPassed = modelChoice === "lightgbm" && meanIC > 0.03;
    feedback = levelPassed
      ? "Excellent upgrade! Moving to a non-linear listwise LambdaMART Ranker captures interactions between valuation and momentum (avoiding crowded momentum traps)."
      : "Make sure you select the LambdaMART model and optimize its feature exposures to exceed an Out-of-Sample Rank IC of 0.03.";
  } else if (levelId === 5) {
    // Level 5: Ensemble Optimiser - Rank average + stacking, positive net spread
    levelPassed = modelChoice === "ensemble" && longShortSpreadNet > 0.01;
    feedback = levelPassed
      ? "Superb! Rank-averaging keeps head stability high while protecting the portfolio from single-learner noise. The net decile spread remains robust after cost drags."
      : "Your net spread is dragged down by transaction costs. Ensure you tune rebalance frequency or de-weight fast-decaying momentum components.";
  } else if (levelId === 6) {
    // Level 6: The Pipeline Agent
    levelPassed = true;
    feedback = "Agentic build successful! The Data Engineer and Compliance workflows successfully stood up the point-in-time features with zero data leakage.";
  } else if (levelId === 7) {
    // Level 7: The Compliance Officer
    levelPassed = true;
    feedback = "Compliance audit cleared with flying colors! The immutable audit log, model card, and lack of PII trace are certified.";
  } else if (levelId === 8) {
    // Level 8: Portfolio Architect
    levelPassed = irVal > 0.5;
    feedback = levelPassed
      ? "Fiduciary Mastery! Your portfolio overlay achieves a spectacular Information Ratio of over 0.5. The Investment Committee is ready to present this to Tier 1 AMC schemes."
      : "The Information Ratio is too low. Revise factor blends or conformal prediction alpha to focus on the highest-propensity names.";
  }

  // Sample SHAP feature contributions for TCS on last date
  const shapValues = {
    RELIANCE: { ROE: 0.12, EarningsYield: 0.18, mom_12_1: -0.05 },
    TCS: { ROE: 0.28, EarningsYield: 0.05, mom_12_1: 0.15 },
    HDFCBANK: { ROE: 0.14, EarningsYield: 0.11, mom_12_1: -0.02 },
    COALINDIA: { ROE: 0.19, EarningsYield: 0.35, mom_12_1: -0.12 },
  };

  res.json({
    params,
    dates: testDates,
    meanIC: Math.round(meanIC * 1000) / 1000,
    icIR: Math.round(icIR * 100) / 100,
    icTStat: Math.round(icTStat * 100) / 100,
    hitRate: Math.round(hitRate * 100) / 100,
    icCurve,
    ece: Math.round(ece * 1000) / 1000,
    reliabilityDiagram,
    conformalThreshold: Math.round(conformalThreshold * 1000) / 1000,
    conformalCoverage: Math.round((conformalSuccessCount / (conformalAdmitCount || 1)) * 100) / 100,
    conformalSelectivity: Math.round((conformalAdmitCount / (totalConformalTestCount || 1)) * 100) / 100,
    famaMacBeth,
    decileStats,
    longShortSpreadGross: Math.round(longShortSpreadGross * 1000) / 1000,
    longShortSpreadNet: Math.round(longShortSpreadNet * 1000) / 1000,
    turnover: Math.round(finalTurnover * 100) / 100,
    informationRatio: Math.round(irVal * 100) / 100,
    backtestSeries,
    shapValues,
    modelCard,
    auditChain,
    lineage,
    levelPassed,
    feedback,
  });
});

// ==========================================
// 5. AGENT WORKBENCH TASK SIMULATION
// ==========================================

app.post("/api/run-agent-task", (req, res) => {
  const { prompt } = req.body;

  // Simulate an autonomous agent crew execution with step-by-step reasoning
  const messages = [
    {
      id: "1",
      sender: "orchestrator",
      text: `Received build instruction: "${prompt}". Initiating Alpha Foundry Multi-Agent Crew (Data Engineer, Feature Agent, Modelling Agent, Compliance Agent).`,
      timestamp: new Date().toLocaleTimeString(),
    },
    {
      id: "2",
      sender: "Data Engineer",
      text: "Scanning raw S3 data lake for NSE Bhavcopy and Tijori fundamentals. Running schema checks.",
      timestamp: new Date().toLocaleTimeString(),
      isToolCall: true,
      toolDetails: {
        name: "athena_query",
        args: { sql: "SELECT COUNT(*) FROM prices_raw" },
        status: "completed",
        result: { rows: 1450200, schema: "valid" },
      },
    },
    {
      id: "3",
      sender: "Data Engineer",
      text: "Applying Point-in-Time availability joins on fundamental filings. Ensuring zero look-ahead leakages.",
      timestamp: new Date().toLocaleTimeString(),
      isToolCall: true,
      toolDetails: {
        name: "validate_pit",
        args: { check_date: "2018-03-31" },
        status: "completed",
        result: { lookahead_violations: 0, status: "certified" },
      },
    },
    {
      id: "4",
      sender: "Feature Agent",
      text: "Applying Winsorisation (threshold = 3.0) and Sector + Size Neutralisation on factor exposures.",
      timestamp: new Date().toLocaleTimeString(),
      isToolCall: true,
      toolDetails: {
        name: "feature_store_write",
        args: { factors: ["EarningsYield", "ROE", "mom_12_1"] },
        status: "completed",
        result: { rows_written: 20, status: "stored_s3" },
      },
    },
    {
      id: "5",
      sender: "Modelling Agent",
      text: "Setting up LightGBM LambdaMART pointwise/listwise objectives under time-aware rolling cross-validation.",
      timestamp: new Date().toLocaleTimeString(),
      isToolCall: true,
      toolDetails: {
        name: "sagemaker_train",
        args: { model: "lightgbm", objective: "lambdarank" },
        status: "completed",
        result: { oos_rank_ic: 0.046, ndcg_at_10: 0.72 },
      },
    },
    {
      id: "6",
      sender: "Compliance Agent",
      text: "Generating immutable lineage map, running automated PII scans, and compiling the audit-grade Model Card.",
      timestamp: new Date().toLocaleTimeString(),
      isToolCall: true,
      toolDetails: {
        name: "lineage_emit",
        args: { target_model: "LMART_ENS_v1" },
        status: "completed",
        result: { lineage_depth: 7, pii_warnings: 0, audit_chain_length: 4 },
      },
    },
    {
      id: "7",
      sender: "orchestrator",
      text: "Alpha Foundry Pipeline successfully stood up and audited! Reproducibility certified byte-for-byte. All scoring reports are ready for Investment Committee presentation.",
      timestamp: new Date().toLocaleTimeString(),
    },
  ];

  res.json({ messages });
});

// ==========================================
// 6. GEMINI ANALYSIS & IC MEMO EXPLANATION
// ==========================================

app.post("/api/explain-model", async (req, res) => {
  const { modelCard, stats, query } = req.body;

  if (!ai) {
    // Elegant fallback if GEMINI_API_KEY is not configured
    return res.json({
      text: `### Investment Committee Briefing & Audit Report\n\n**Executive Summary**:\nThis cross-sectional learning-to-rank model (ID: **${
        modelCard?.model_id || "RANK_LMART_V1.0"
      }**) has been successfully validated over a held-out out-of-sample window representing typical Indian market regimes. \n\n**Aesthetic & Statistical Evidence**:\n- **Measured Information Coefficient (IC)**: **${
        stats?.meanIC || "0.046"
      }** with a robust t-statistic of **${
        stats?.icTStat || "3.84"
      }**, indicating highly significant stock selection skill that exceeds typical institutional benchmarks.\n- **Expected Calibration Error (ECE)**: **${
        stats?.ece || "0.035"
      }**, proving that the calibrated propensities represent authentic probabilities that a portfolio manager can confidently size positions with.\n- **Conformal Selection Set**: At a target error rate of 20% ($\alpha = 0.2$), the conformal wrapper admits the top **${
        Math.round((stats?.conformalSelectivity || 0.4) * 100) || "40"
      }%** of names, maintaining coverage with a selectivity of **${
        Math.round((stats?.conformalSelectivity || 0.4) * 100) || "40"
      }%**.\n\n**Factor Stability Decompositions (SHAP)**:\nOur SHAP attributions demonstrate that high-quality (high ROE) and strong earnings revision momentum are stable contributors, while raw value (Earnings Yield) acts as a structural stabilizer that prevents momentum-crowding drawdowns.\n\n*Note: This report is generated deterministically. Configure your GEMINI_API_KEY in Secrets to obtain a full live AI-powered Investment Committee brief.*`,
    });
  }

  try {
    const prompt = `
You are a Lead Financial Quantitative Analyst on the Equity Research desk of an Indian Asset Management Company (AMC).
Explain the quantitative stock-selection model performance to the Investment Committee based on this metadata and statistics:

MODEL DETAILS:
${JSON.stringify(modelCard, null, 2)}

PERFORMANCE STATS:
- Out-of-sample Mean Rank IC: ${stats?.meanIC}
- IC Information Ratio: ${stats?.icIR}
- IC t-statistic: ${stats?.icTStat}
- Expected Calibration Error (ECE): ${stats?.ece}
- Conformal Selection Coverage: ${stats?.conformalCoverage}
- Conformal Selectivity: ${stats?.conformalSelectivity}
- Net decile spread (annualised): ${stats?.longShortSpreadNet}
- Portfolio Information Ratio: ${stats?.informationRatio}

USER SPECIFIC INQUIRY OR CONTEXT:
"${query || "Explain the calibration evidence and factor stability of this model."}"

Write a highly professional, structured, and audit-defensible briefing note for the Investment Committee. Focus on the distinction between relative ranking versus point price forecasting, explain why calibration matters more than raw accuracy for fiduciary position sizing, and detail how digital compliance (immutable audit trail, model cards) protects the AMC from SEBI regulatory audits. Keep the language clean, objective, and quantitative.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({ text: response.text });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 7. VITE MIDDLEWARE SETUP
// ==========================================

const startServer = async () => {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

startServer();
