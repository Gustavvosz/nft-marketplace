import { eth } from './money'

/** Mantem a precisao do valor, com no minimo `min` casas (ex.: 1.19, 26.846). */
export function fmtEth(value: string, min = 2): string {
  const d = eth(value)
  return d.toFixed(Math.max(min, d.decimalPlaces()))
}
export const fmtEthUnit = (value: string) => `${fmtEth(value)} ETH`
