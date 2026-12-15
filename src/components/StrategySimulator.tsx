import React, { useState, useMemo } from 'react';
import { AviatorRound } from '../types/aviator';
import { Calculator, Play, DollarSign, ArrowUpRight, ArrowDownRight, RefreshCcw } from 'lucide-react';

interface StrategySimulatorProps {
  rounds: AviatorRound[];
}

export const StrategySimulator: React.FC<StrategySimulatorProps> = ({ rounds }) => {
  const [initialBalance, setInitialBalance] = useState<number>(500);
  const [baseBet, setBaseBet] = useState<number>(10);
  const [targetMultiplier, setTargetMultiplier] = useState<number>(2.0);
  const [strategyType, setStrategyType] = useState<'after_3_blues' | 'after_2_blues' | 'always' | 'post_pink'>('after_3_blues');
  const [useGale, setUseGale] = useState<boolean>(true);

  // Run simulation chronologically
  const simulation = useMemo(() => {
    if (rounds.length < 5) return null;
    const chronological = [...rounds].reverse();

    let balance = initialBalance;
    let peakBalance = initialBalance;
    let maxDrawdown = 0;
    let totalBets = 0;
    let wins = 0;
    let losses = 0;

    let inGale = false;
    let currentBet = baseBet;

    for (let i = 3; i < chronological.length; i++) {
      let shouldBet = false;

      if (strategyType === 'always') {
        shouldBet = true;
      } else if (strategyType === 'after_3_blues') {
        const r1 = chronological[i - 1].multiplier < 2.0;
        const r2 = chronological[i - 2].multiplier < 2.0;
        const r3 = chronological[i - 3].multiplier < 2.0;
        if (r1 && r2 && r3) shouldBet = true;
      } else if (strategyType === 'after_2_blues') {
        const r1 = chronological[i - 1].multiplier < 2.0;
        const r2 = chronological[i - 2].multiplier < 2.0;
        if (r1 && r2) shouldBet = true;
      } else if (strategyType === 'post_pink') {
        if (chronological[i - 1].multiplier >= 10.0) shouldBet = true;
      }

      if (shouldBet || inGale) {
        if (balance < currentBet) break; // Bankrupt

        totalBets++;
        const roundMult = chronological[i].multiplier;

        if (roundMult >= targetMultiplier) {
          // Win
          wins++;
          balance += currentBet * (targetMultiplier - 1);
          inGale = false;
          currentBet = baseBet;
        } else {
          // Loss
          losses++;
          balance -= currentBet;
          if (useGale && !inGale) {
            inGale = true;
            currentBet = baseBet * 2;
          } else {
            inGale = false;
            currentBet = baseBet;
          }
        }

        if (balance > peakBalance) peakBalance = balance;
        const currentDrawdown = peakBalance - balance;
        if (currentDrawdown > maxDrawdown) maxDrawdown = currentDrawdown;
      }
    }

    const netProfit = balance - initialBalance;
    const roi = initialBalance > 0 ? (netProfit / initialBalance) * 100 : 0;
    const winRate = totalBets > 0 ? (wins / totalBets) * 100 : 0;

    return {
      finalBalance: Number(balance.toFixed(2)),
      netProfit: Number(netProfit.toFixed(2)),
      roi: Number(roi.toFixed(1)),
      totalBets,
      wins,
      losses,
      winRate: Number(winRate.toFixed(1)),
      maxDrawdown: Number(maxDrawdown.toFixed(2)),
    };
  }, [rounds, initialBalance, baseBet, targetMultiplier, strategyType, useGale]);

  return (
    <div className="rounded-xl bg-slate-900/70 border border-slate-800/80 p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-emerald-400" />
            <h3 className="text-base font-bold text-white tracking-tight">
              Simulador de Gestão de Banca & Estratégias
            </h3>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Teste no Histórico Real
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Simule apostas automatizadas contra as rodadas reais para validar rentabilidade antes de arriscar.
          </p>
        </div>
      </div>

      {/* Simulator Inputs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 text-xs font-mono">
        <div>
          <label className="text-slate-400 block mb-1">Banca Inicial (R$)</label>
          <input
            type="number"
            min={10}
            step={10}
            value={initialBalance}
            onChange={(e) => setInitialBalance(Number(e.target.value) || 100)}
            className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-bold"
          />
        </div>

        <div>
          <label className="text-slate-400 block mb-1">Aposta Base (R$)</label>
          <input
            type="number"
            min={1}
            step={1}
            value={baseBet}
            onChange={(e) => setBaseBet(Number(e.target.value) || 5)}
            className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-bold"
          />
        </div>

        <div>
          <label className="text-slate-400 block mb-1">Multiplicador Alvo</label>
          <input
            type="number"
            min={1.1}
            max={100}
            step={0.1}
            value={targetMultiplier}
            onChange={(e) => setTargetMultiplier(Number(e.target.value) || 2.0)}
            className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-bold"
          />
        </div>

        <div>
          <label className="text-slate-400 block mb-1">Gatilho</label>
          <select
            value={strategyType}
            onChange={(e) => setStrategyType(e.target.value as any)}
            className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-white text-xs"
          >
            <option value="after_3_blues">Após 3 Azuis</option>
            <option value="after_2_blues">Após 2 Azuis</option>
            <option value="post_pink">Pós-Rosa (≥10x)</option>
            <option value="always">Todas as rodadas</option>
          </select>
        </div>

        <div>
          <label className="text-slate-400 block mb-1">Martingale / Gale</label>
          <select
            value={useGale ? 'true' : 'false'}
            onChange={(e) => setUseGale(e.target.value === 'true')}
            className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-white text-xs"
          >
            <option value="true">Gale 1 (Dobra)</option>
            <option value="false">Sem Gale (Mão Fixa)</option>
          </select>
        </div>
      </div>

      {/* Simulation Result Cards */}
      {simulation && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Banca Final</span>
            <div className="text-xl font-mono font-extrabold text-white mt-1">
              R$ {simulation.finalBalance.toFixed(2)}
            </div>
            <span
              className={`text-xs font-mono font-bold flex items-center gap-0.5 mt-0.5 ${
                simulation.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {simulation.netProfit >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
              {simulation.netProfit >= 0 ? '+' : ''}R$ {simulation.netProfit.toFixed(2)} ({simulation.roi}%)
            </span>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Taxa de Acerto</span>
            <div className="text-xl font-mono font-extrabold text-emerald-400 mt-1">
              {simulation.winRate}%
            </div>
            <span className="text-xs font-mono text-slate-400 mt-0.5 block">
              {simulation.wins} Greens / {simulation.losses} Reds
            </span>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Total de Entradas</span>
            <div className="text-xl font-mono font-extrabold text-slate-200 mt-1">
              {simulation.totalBets} apostas
            </div>
            <span className="text-xs font-mono text-slate-400 mt-0.5 block">
              em {rounds.length} rodadas analisadas
            </span>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Rebaixamento Máximo</span>
            <div className="text-xl font-mono font-extrabold text-rose-400 mt-1">
              R$ {simulation.maxDrawdown.toFixed(2)}
            </div>
            <span className="text-xs font-mono text-slate-400 mt-0.5 block">
              Risco máximo suportado
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
