'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  Calculator,
  ChevronDown,
  ChevronUp,
  Lock,
  RotateCcw,
  Table2,
} from 'lucide-react';
import { useAuthModal } from '@/context/AuthModalContext';
import { getAuthToken } from '@/utils/auth';
import {
  getEffectiveCalculatorConfig,
  runToolCalculation,
} from '@/utils/toolCalculators';

function DonutChart({ chart, revealed, isSweeping }) {
  if (!chart) return null;

  const pVal = Math.max(0, Number(chart.primaryValue) || 0);
  const sVal = Math.max(0, Number(chart.secondaryValue) || 0);
  const total = pVal + sVal;

  const size = 176;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const secondaryRatio = revealed && total > 0 ? sVal / total : 0.38;
  const targetDash = Math.max(0, Math.min(circumference, circumference * secondaryRatio));
  const secondaryDash = isSweeping ? 0 : targetDash;

  return (
    <div className="flex flex-col items-center">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-medium text-slate-600 mb-3">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#eef0ff] border border-[#c7d0ff] shrink-0" />
          <span>{chart.primaryLabel}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#5367ff] shrink-0" />
          <span>{chart.secondaryLabel}</span>
        </span>
      </div>

      {/* Ring */}
      <div
        className={`relative flex items-center justify-center transition-transform duration-500 ease-out ${
          isSweeping ? 'scale-95' : 'scale-100'
        }`}
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#eef0ff"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={revealed ? '#5367ff' : '#cbd5e1'}
            strokeWidth={strokeWidth}
            strokeDasharray={`${secondaryDash} ${circumference}`}
            strokeLinecap="butt"
            className={
              isSweeping
                ? 'transition-none'
                : 'transition-[stroke-dasharray,stroke] duration-700 ease-out'
            }
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          {revealed ? (
            <>
              <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                {total > 0 ? `${Math.round(secondaryRatio * 100)}% Gain` : 'Share'}
              </span>
              <span className="text-xs font-bold text-slate-800 mt-0.5 line-clamp-1">
                {chart.secondaryLabel}
              </span>
            </>
          ) : (
            <span className="inline-flex flex-col items-center gap-1 text-slate-400">
              <Lock size={16} />
              <span className="text-[10px] font-semibold">Click Calculate</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function SliderInputRow({
  label,
  value,
  min,
  max,
  step,
  prefix = '',
  suffix = '',
  disabled = false,
  lockHint = '',
  onChange,
}) {
  const numericVal = Number(value) || 0;
  const pct =
    max > min
      ? Math.max(0, Math.min(100, ((numericVal - min) / (max - min)) * 100))
      : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <label className="text-[13px] font-medium text-slate-700 truncate">
            {label}
          </label>
          {disabled && lockHint ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
              <Lock size={10} />
              {lockHint}
            </span>
          ) : null}
        </div>

        <div
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 min-w-[104px] justify-end border transition-colors ${
            disabled
              ? 'bg-slate-100 text-slate-600 border-slate-200'
              : 'bg-[#ebf9f5] text-[#00896b] border-transparent focus-within:border-[#00b386]/60'
          }`}
        >
          {prefix ? (
            <span className="text-xs font-bold select-none">{prefix}</span>
          ) : null}
          <input
            type="number"
            value={value}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === '') {
                onChange('');
                return;
              }
              onChange(Number(raw));
            }}
            onBlur={() => {
              const n = Number(value);
              if (Number.isNaN(n) || n < min) onChange(min);
              else if (n > max) onChange(max);
            }}
            className="w-20 bg-transparent text-right text-sm font-bold outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          {suffix ? (
            <span className="text-xs font-bold select-none">{suffix}</span>
          ) : null}
        </div>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.max(min, Math.min(max, numericVal))}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          background: disabled
            ? '#e2e8f0'
            : `linear-gradient(to right, #00b386 ${pct}%, #e2e8f0 ${pct}%)`,
        }}
        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer disabled:cursor-not-allowed accent-[#00b386]"
      />
    </div>
  );
}

export default function InteractiveCalculatorWidget({ tool }) {
  const { data: session } = useSession();
  const { openAuthModal } = useAuthModal();

  const calculatorType = tool?.calculatorType || 'ppf';
  const config = useMemo(() => getEffectiveCalculatorConfig(tool), [tool]);

  const [amount, setAmount] = useState(config.defaultAmount);
  const [rate, setRate] = useState(config.defaultRate);
  const [tenure, setTenure] = useState(config.defaultTenure);
  const [salaryHikePct, setSalaryHikePct] = useState(
    Number(config.extraConfig?.annualSalaryHikePct ?? 5)
  );
  const [gstInclusive, setGstInclusive] = useState(false);
  const [dobStr, setDobStr] = useState('2000-01-01');
  const [refDateStr, setRefDateStr] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  // Result stays gated behind Calculate click (+ registration popup if guest)
  const [hasCalculated, setHasCalculated] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [isSweeping, setIsSweeping] = useState(false);
  const sweepTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (sweepTimerRef.current) clearTimeout(sweepTimerRef.current);
    };
  }, []);

  const triggerPieSweep = () => {
    if (sweepTimerRef.current) clearTimeout(sweepTimerRef.current);
    setIsSweeping(true);
    sweepTimerRef.current = window.setTimeout(() => {
      setIsSweeping(false);
    }, 45);
  };

  const isLoggedIn = Boolean(session?.user || getAuthToken(session));
  const isRevealed = hasCalculated;

  const showTenureField =
    calculatorType !== 'gst' &&
    calculatorType !== 'percentage' &&
    calculatorType !== 'age';

  const result = useMemo(
    () =>
      runToolCalculation({
        calculatorType,
        amount: amount === '' ? config.minAmount : amount,
        rate: rate === '' ? config.minRate : rate,
        tenure: tenure === '' ? config.minTenure : tenure,
        tenureUnit: config.tenureUnit,
        salaryHikePct,
        gstInclusive,
        dobStr,
        refDateStr,
      }),
    [
      calculatorType,
      amount,
      rate,
      tenure,
      config.minAmount,
      config.minRate,
      config.minTenure,
      config.tenureUnit,
      salaryHikePct,
      gstInclusive,
      dobStr,
      refDateStr,
    ]
  );

  const handleCalculateClick = () => {
    setHasCalculated(true);
    setShowSchedule(true);
    triggerPieSweep();
  };

  const handleUnlockFullTable = () => {
    openAuthModal({
      mode: 'register',
      title: `Unlock Complete ${tool?.name || 'Calculator'} Schedule`,
      subtitle:
        'Sign in or register for free to view all years and complete breakdown rows.',
      onSuccess: () => {
        setHasCalculated(true);
        setShowSchedule(true);
      },
    });
  };

  const handleReset = () => {
    if (sweepTimerRef.current) clearTimeout(sweepTimerRef.current);
    setAmount(config.defaultAmount);
    setRate(config.defaultRate);
    setTenure(config.defaultTenure);
    setSalaryHikePct(Number(config.extraConfig?.annualSalaryHikePct ?? 5));
    setGstInclusive(false);
    setDobStr('2000-01-01');
    setRefDateStr(new Date().toISOString().slice(0, 10));
    setHasCalculated(false);
    setShowSchedule(false);
    setIsSweeping(false);
  };

  const amountPrefix =
    calculatorType === 'percentage' || calculatorType === 'age' ? '' : '₹';

  return (
    <div className="bg-white border border-slate-200 rounded-lg sm:rounded-xl shadow-xs overflow-hidden">
      <div className="p-3 sm:p-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          {/* Left Side: Inputs & Summary Breakdown */}
          <div className="lg:col-span-7 space-y-4">
            {calculatorType === 'age' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[13px] font-medium text-slate-700 mb-1.5">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={dobStr}
                    onChange={(e) => setDobStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-medium bg-[#ebf9f5] text-[#00896b] border border-emerald-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b386]/40"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-slate-700 mb-1.5">
                    Age at Date Of
                  </label>
                  <input
                    type="date"
                    value={refDateStr}
                    onChange={(e) => setRefDateStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-medium bg-[#ebf9f5] text-[#00896b] border border-emerald-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b386]/40"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <SliderInputRow
                  label={config.amountLabel}
                  value={amount}
                  min={config.minAmount}
                  max={config.maxAmount}
                  step={config.stepAmount}
                  prefix={amountPrefix}
                  onChange={setAmount}
                />

                {showTenureField ? (
                  <SliderInputRow
                    label={config.tenureLabel}
                    value={tenure}
                    min={config.minTenure}
                    max={config.maxTenure}
                    step={config.stepTenure}
                    suffix={config.tenureUnit === 'months' ? 'Mo' : 'Yr'}
                    onChange={setTenure}
                  />
                ) : null}

                <SliderInputRow
                  label={config.rateLabel}
                  value={rate}
                  min={config.minRate}
                  max={config.maxRate}
                  step={config.stepRate}
                  suffix="%"
                  disabled={config.isRateEditable === false}
                  lockHint={config.isRateEditable === false ? 'Fixed Rate' : ''}
                  onChange={setRate}
                />

                {calculatorType === 'epf' ? (
                  <SliderInputRow
                    label="Annual salary increase"
                    value={salaryHikePct}
                    min={0}
                    max={25}
                    step={1}
                    suffix="%"
                    onChange={setSalaryHikePct}
                  />
                ) : null}

                {calculatorType === 'gst' ? (
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-[13px] font-medium text-slate-700">
                      Tax Calculation Type
                    </span>
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setGstInclusive(false)}
                        className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                          !gstInclusive
                            ? 'bg-white text-[#00896b] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Exclusive (Add GST)
                      </button>
                      <button
                        type="button"
                        onClick={() => setGstInclusive(true)}
                        className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                          gstInclusive
                            ? 'bg-white text-[#00896b] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Inclusive
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {/* Breakdown Summary Rows */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              {result.summary.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span
                    className={
                      item.highlight
                        ? 'font-semibold text-slate-800'
                        : 'text-slate-500 font-medium'
                    }
                  >
                    {item.label}
                  </span>

                  {isRevealed ? (
                    <span
                      className={`tabular-nums font-bold ${
                        item.highlight
                          ? 'text-base sm:text-lg text-slate-900'
                          : 'text-slate-800'
                      }`}
                    >
                      {item.value}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 bg-slate-50 border border-slate-200/80 px-2.5 py-0.5 rounded-md select-none">
                      <Lock size={11} />
                      Click Calculate
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Right Side: Groww Donut & Calculate CTA */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center lg:border-l lg:border-slate-100 lg:pl-5 pt-2 lg:pt-0">
            {result.chart ? (
              <DonutChart
                chart={result.chart}
                revealed={isRevealed}
                isSweeping={isSweeping}
              />
            ) : (
              <div className="w-40 h-40 rounded-full border-[14px] border-[#eef0ff] flex flex-col items-center justify-center text-center px-3">
                <Calculator size={26} className="text-[#5367ff] mb-1" />
                <span className="text-xs font-bold text-slate-700">
                  {isRevealed ? result.summary[0]?.value : 'Ready to Calculate'}
                </span>
              </div>
            )}

            <div className="mt-4 w-full max-w-[240px] flex flex-col gap-2">
              <button
                type="button"
                onClick={handleCalculateClick}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#00b386] hover:bg-[#009e76] active:scale-[0.99] text-white font-bold text-sm px-5 py-2.5 rounded-lg shadow-xs transition-all cursor-pointer"
              >
                <Calculator size={16} />
                {isRevealed ? 'RECALCULATE' : 'CALCULATE NOW'}
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 py-1 transition-colors cursor-pointer"
              >
                <RotateCcw size={12} />
                Reset to defaults
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Year-Wise / Amortization Schedule */}
      {isRevealed && result.schedule?.rows?.length > 0 ? (
        <div className="border-t border-slate-200 bg-slate-50/70">
          <button
            type="button"
            onClick={() => setShowSchedule((prev) => !prev)}
            className="w-full flex items-center justify-between px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100/80 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Table2 size={15} className="text-[#00896b]" />
              {result.schedule.title} ({result.schedule.rows.length}{' '}
              {result.schedule.rows.length === 1 ? 'period' : 'periods'})
            </span>
            {showSchedule ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showSchedule ? (
            <div className="px-2 sm:px-5 pb-3">
              <div className="sm:hidden text-[11px] font-medium text-slate-500 mb-1.5 flex items-center justify-between">
                <span>Swipe horizontally to view all columns</span>
                <span className="text-[#00896b] font-semibold">→</span>
              </div>
              {(() => {
                const allRows = result.schedule.rows;
                const totalRows = allRows.length;
                const freeRowLimit =
                  totalRows <= 3
                    ? totalRows
                    : Math.min(4, Math.max(2, Math.floor(totalRows / 3)));
                const isTableGated = !isLoggedIn && totalRows > freeRowLimit;
                const visibleRows = isTableGated
                  ? allRows.slice(0, freeRowLimit)
                  : allRows;
                const lockedPreviewRows = isTableGated
                  ? allRows.slice(freeRowLimit, freeRowLimit + 3)
                  : [];

                return (
                  <div className="border border-slate-200 rounded-md bg-white shadow-2xs relative overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[520px] text-left border-collapse text-[11px] sm:text-xs">
                      <thead>
                        <tr className="bg-[#00896b] text-white font-bold">
                          {result.schedule.columns.map((col, idx) => (
                            <th
                              key={col}
                              className={`py-2 px-2.5 sm:py-2.5 sm:px-3.5 whitespace-nowrap border-b border-emerald-700/30 border-r border-white/20 last:border-r-0 ${
                                idx === 0
                                  ? 'text-left sticky left-0 z-10 bg-[#00896b]'
                                  : 'text-right'
                              }`}
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-slate-700 tabular-nums">
                        {visibleRows.map((row, idx) => (
                          <tr
                            key={idx}
                            className="group odd:bg-white even:bg-slate-50/70 hover:bg-[#ebf9f5]/45 transition-colors"
                          >
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`py-2 px-2.5 sm:px-3.5 whitespace-nowrap border-r border-slate-200 last:border-r-0 ${
                                  cIdx > 0 ? 'text-right' : 'text-left'
                                } ${
                                  cIdx === 0
                                    ? 'font-semibold text-slate-900 sticky left-0 z-10 bg-white group-even:bg-slate-50 group-hover:bg-[#ebf9f5]'
                                    : cIdx === row.length - 1
                                    ? 'font-bold text-[#00896b]'
                                    : ''
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}

                        {lockedPreviewRows.map((row, idx) => (
                          <tr
                            key={`locked-${idx}`}
                            aria-hidden="true"
                            className="odd:bg-white even:bg-slate-50/70 select-none pointer-events-none"
                          >
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`py-2 px-2.5 sm:px-3.5 whitespace-nowrap border-r border-slate-200 last:border-r-0 blur-[4px] opacity-65 ${
                                  cIdx > 0 ? 'text-right' : 'text-left'
                                } ${
                                  cIdx === 0
                                    ? 'font-semibold text-slate-900 sticky left-0 z-10 bg-white'
                                    : cIdx === row.length - 1
                                    ? 'font-bold text-[#00896b]'
                                    : ''
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>

                    {isTableGated ? (
                      <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-center bg-gradient-to-t from-white via-white/95 to-white/30 px-2.5 pt-6 pb-2.5">
                        <div className="bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg shadow-sm px-3 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4 max-w-lg w-full">
                          <div className="flex items-center gap-2 text-center sm:text-left min-w-0">
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#ebf9f5] text-[#00896b] shrink-0">
                              <Lock size={12} />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 leading-tight">
                                {totalRows - freeRowLimit} More Periods Locked
                              </div>
                              <div className="text-[10.5px] text-slate-500 leading-tight truncate">
                                Sign in free to view full {totalRows}-period table
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={handleUnlockFullTable}
                            className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 bg-[#00b386] hover:bg-[#009e76] text-white text-[11px] font-bold px-3 py-1.5 rounded-md shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Lock size={11} />
                            Unlock Full Table (Free)
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })()}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

