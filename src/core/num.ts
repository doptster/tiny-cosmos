// Thin wrapper around break_eternity so the rest of the game never imports it directly.
import Decimal from 'break_eternity.js';

export { Decimal };
export type Num = Decimal;
export type NumLike = Decimal | number | string;

export const D = (x: NumLike): Decimal => new Decimal(x);
export const ZERO = (): Decimal => new Decimal(0);

export type Notation = 'short' | 'sci';

const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc', 'SxDc', 'SpDc', 'OcDc', 'NoDc', 'Vg'];

function trim(n: number, digits: number): string {
  return n.toFixed(digits).replace(/\.?0+$/, '');
}

/** Format a number for display: 950, 1.23K, 45.6M, 1.23e72 */
export function fmt(value: NumLike, notation: Notation = 'short'): string {
  const d = value instanceof Decimal ? value : new Decimal(value);
  if (d.lt(0)) return '-' + fmt(d.neg(), notation);
  if (d.lt(10)) return trim(d.toNumber(), 1);
  if (d.lt(1000)) return Math.floor(d.toNumber()).toString();
  const exp = Math.floor(d.log10().toNumber());
  if (notation === 'short') {
    const tier = Math.floor(exp / 3);
    if (tier < SUFFIXES.length) {
      const mant = d.div(Decimal.pow(10, tier * 3)).toNumber();
      return trim(mant, mant < 100 ? 2 : 1) + SUFFIXES[tier];
    }
  }
  const mant = d.div(Decimal.pow(10, exp)).toNumber();
  return trim(mant, 2) + 'e' + exp.toLocaleString('en-US');
}

/** Whole-number formatter for counts (owned generators, constants). */
export function fmtInt(n: number): string {
  return n < 1e6 ? Math.floor(n).toLocaleString('en-US') : fmt(n);
}

/** 3725000 -> "1h 2m" ; 42000 -> "42s" */
export function fmtTime(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec.toString().padStart(2, '0')}s`;
  return `${sec}s`;
}

/** Countdown style "0:24" / "12:05" */
export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
}
