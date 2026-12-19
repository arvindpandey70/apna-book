import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Calculator, Check, Delete, Target, X } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';

type FillTarget = HTMLInputElement | HTMLTextAreaElement;

const FILLABLE_INPUT_TYPES = new Set(['number', 'text', 'tel', 'search', '']);

const isFillable = (el: EventTarget | null): el is FillTarget => {
  if (el instanceof HTMLTextAreaElement) return !el.readOnly && !el.disabled;
  if (el instanceof HTMLInputElement) {
    return FILLABLE_INPUT_TYPES.has(el.type) && !el.readOnly && !el.disabled;
  }
  return false;
};

// Recursive-descent evaluator for + - * / % and parentheses (no eval).
const evaluateExpression = (raw: string): number | null => {
  const src = raw.replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '').replace(/\s+/g, '');
  if (!src) return null;
  if (/[^0-9+\-*/().%]/.test(src)) return null;

  let pos = 0;
  const peek = () => src[pos];

  const parseExpr = (): number => {
    let value = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = src[pos++];
      const rhs = parseTerm();
      value = op === '+' ? value + rhs : value - rhs;
    }
    return value;
  };

  const parseTerm = (): number => {
    let value = parseFactor();
    while (peek() === '*' || peek() === '/') {
      const op = src[pos++];
      const rhs = parseFactor();
      value = op === '*' ? value * rhs : value / rhs;
    }
    return value;
  };

  const parseFactor = (): number => {
    if (peek() === '+') { pos++; return parseFactor(); }
    if (peek() === '-') { pos++; return -parseFactor(); }
    let value: number;
    if (peek() === '(') {
      pos++;
      value = parseExpr();
      if (peek() !== ')') throw new Error('Missing )');
      pos++;
    } else {
      const match = /^\d*\.?\d+|^\d+\./.exec(src.slice(pos));
      if (!match) throw new Error('Number expected');
      pos += match[0].length;
      value = parseFloat(match[0]);
    }
    while (peek() === '%') { pos++; value /= 100; }
    return value;
  };

  try {
    const result = parseExpr();
    if (pos !== src.length || !Number.isFinite(result)) return null;
    return Math.round(result * 100) / 100;
  } catch {
    return null;
  }
};

const setNativeValue = (el: FillTarget, value: string) => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  setter ? setter.call(el, value) : (el.value = value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
};

const KEYS: string[][] = [
  ['C', '(', ')', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '-'],
  ['1', '2', '3', '+'],
  ['%', '0', '.', '⌫'],
];

const OPERATOR_KEYS = new Set(['÷', '×', '-', '+', '%', '(', ')', '⌫']);

export const OPEN_VOUCHER_CALCULATOR_EVENT = 'open-voucher-calculator';

export const VoucherCalculatorButton: React.FC<{ size?: number; className?: string }> = ({
  size = 18,
  className,
}) => {
  const { theme } = useAppContext();
  return (
    <button
      type="button"
      title="Calculator"
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => window.dispatchEvent(new CustomEvent(OPEN_VOUCHER_CALCULATOR_EVENT))}
      className={
        className ??
        `p-2 rounded-md ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`
      }
    >
      <Calculator size={size} />
    </button>
  );
};

const VoucherCalculator: React.FC = () => {
  const { theme } = useAppContext();
  const isDark = theme === 'dark';

  const [open, setOpen] = useState(false);
  const [expression, setExpression] = useState('');
  const [targetLabel, setTargetLabel] = useState<string | null>(null);
  const [noFieldWarning, setNoFieldWarning] = useState(false);
  const lastFocusedRef = useRef<FillTarget | null>(null);
  const displayRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  const preview = evaluateExpression(expression);

  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      if (popupRef.current?.contains(e.target as Node)) return;
      if (isFillable(e.target)) lastFocusedRef.current = e.target;
    };
    document.addEventListener('focusin', onFocusIn);
    return () => document.removeEventListener('focusin', onFocusIn);
  }, []);

  const openCalculator = useCallback(() => {
    const target = lastFocusedRef.current;
    const usable = target && document.body.contains(target) ? target : null;
    if (!usable) lastFocusedRef.current = null;

    const current = usable?.value?.trim() ?? '';
    setExpression(current && !isNaN(Number(current)) && Number(current) !== 0 ? current : '');

    let label: string | null = null;
    if (usable) {
      const row = usable.closest('tr');
      const drCr = row?.querySelector('select') as HTMLSelectElement | null;
      const drCrText = drCr?.selectedOptions?.[0]?.text?.trim();
      label = drCrText && /^(dr|cr)$/i.test(drCrText)
        ? `${drCrText} amount`
        : usable.getAttribute('placeholder') || usable.getAttribute('name') || 'selected field';
    }
    setTargetLabel(label);
    setNoFieldWarning(false);
    setOpen(true);
  }, []);

  const closeCalculator = useCallback(() => {
    setOpen(false);
    setNoFieldWarning(false);
    const target = lastFocusedRef.current;
    if (target && document.body.contains(target)) target.focus();
  }, []);

  const confirm = useCallback(() => {
    const result = evaluateExpression(expression);
    if (result === null) return;
    const target = lastFocusedRef.current;
    if (!target || !document.body.contains(target)) {
      setNoFieldWarning(true);
      return;
    }
    setNativeValue(target, String(result));
    closeCalculator();
  }, [expression, closeCalculator]);

  useEffect(() => {
    const onOpen = () => openCalculator();
    window.addEventListener(OPEN_VOUCHER_CALCULATOR_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_VOUCHER_CALCULATOR_EVENT, onOpen);
  }, [openCalculator]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyC' || e.key.toLowerCase() === 'c')) {
        e.preventDefault();
        if (open) closeCalculator();
        else openCalculator();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, openCalculator, closeCalculator]);

  useEffect(() => {
    if (open) requestAnimationFrame(() => displayRef.current?.focus());
  }, [open]);

  const pressKey = (key: string) => {
    if (key === 'C') setExpression('');
    else if (key === '⌫') setExpression((prev) => prev.slice(0, -1));
    else setExpression((prev) => prev + key);
    displayRef.current?.focus();
  };

  const evaluateInPlace = () => {
    const result = evaluateExpression(expression);
    if (result !== null) setExpression(String(result));
  };

  const onDisplayKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      confirm();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeCalculator();
    } else if (e.key === '=') {
      e.preventDefault();
      evaluateInPlace();
    }
  };

  const keyClass = (key: string) => {
    const base =
      'h-12 rounded-xl text-lg font-semibold select-none transition-all duration-150 active:scale-95 focus:outline-none';
    if (key === 'C') {
      return `${base} ${isDark ? 'bg-red-900/50 text-red-300 hover:bg-red-900' : 'bg-red-50 text-red-600 hover:bg-red-100'}`;
    }
    if (OPERATOR_KEYS.has(key)) {
      return `${base} ${isDark ? 'bg-slate-700 text-indigo-300 hover:bg-slate-600' : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'}`;
    }
    return `${base} ${isDark ? 'bg-slate-800 text-slate-100 hover:bg-slate-700' : 'bg-slate-100 text-slate-900 hover:bg-slate-200'}`;
  };

  const showError = preview === null && expression.trim() !== '';
  const kbdClass = `mr-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`;

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 print:hidden">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onMouseDown={closeCalculator}
          />
          <div
            ref={popupRef}
            role="dialog"
            aria-label="Calculator"
            className={`relative w-full max-w-[340px] overflow-hidden rounded-2xl border shadow-2xl ${isDark
              ? 'bg-slate-900 border-slate-700 text-slate-100'
              : 'bg-white border-slate-200 text-slate-900'}`}
          >
            <div className="px-4 pt-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold">
                  <Calculator size={18} className="text-indigo-500" />
                  Calculator
                </div>
                <button
                  type="button"
                  onClick={closeCalculator}
                  title="Close (Esc)"
                  className={`rounded p-1 ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
                >
                  <X size={18} />
                </button>
              </div>

              <p
                className={`mb-2 flex items-center gap-1.5 text-xs ${noFieldWarning
                  ? 'font-semibold text-red-500'
                  : isDark ? 'text-slate-400' : 'text-slate-500'}`}
              >
                {targetLabel ? <Target size={13} /> : <AlertCircle size={13} />}
                <span className="truncate">
                  {targetLabel
                    ? <>OK will fill: <span className="font-semibold text-indigo-500">{targetLabel}</span></>
                    : 'Please first select the field (Dr/Cr)'}
                </span>
              </p>

              <div className={`rounded-xl border px-3 py-2 ${isDark ? 'bg-slate-800 border-slate-600' : 'bg-slate-50 border-slate-300'}`}>
                <input
                  ref={displayRef}
                  value={expression}
                  onChange={(e) => setExpression(e.target.value)}
                  onKeyDown={onDisplayKeyDown}
                  placeholder="0"
                  className={`w-full bg-transparent text-right font-mono text-base outline-none ${isDark ? 'text-slate-400' : 'text-slate-500'}`}
                />
                <div className={`truncate text-right font-mono text-3xl font-bold ${showError ? 'text-red-500' : ''}`}>
                  {showError ? 'Invalid' : (preview ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </div>
              </div>
            </div>

            <div className="p-4">
              <div className="grid grid-cols-4 gap-2.5">
                {KEYS.flat().map((key) => (
                  <button key={key} type="button" onClick={() => pressKey(key)} className={keyClass(key)}>
                    {key === '⌫' ? <Delete size={20} className="mx-auto" /> : key}
                  </button>
                ))}
              </div>

              <div className="mt-2.5 grid grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={closeCalculator}
                  className={`h-12 rounded-xl border text-sm font-semibold transition active:scale-95 ${isDark
                    ? 'border-slate-600 hover:bg-slate-800'
                    : 'border-slate-300 hover:bg-slate-100'}`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={evaluateInPlace}
                  className={`h-12 rounded-xl text-xl font-bold transition active:scale-95 ${isDark
                    ? 'bg-slate-700 hover:bg-slate-600'
                    : 'bg-slate-200 hover:bg-slate-300'}`}
                >
                  =
                </button>
                <button
                  type="button"
                  onClick={confirm}
                  disabled={preview === null}
                  className="col-span-2 flex h-12 items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-bold text-white transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Check size={18} />
                  OK
                </button>
              </div>

              <div className={`mt-3 flex items-center justify-center gap-3 text-[11px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                <span><kbd className={kbdClass}>Enter</kbd> OK</span>
                <span><kbd className={kbdClass}>=</kbd> Result</span>
                <span><kbd className={kbdClass}>Esc</kbd> Close</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default VoucherCalculator;
