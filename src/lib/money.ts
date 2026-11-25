import Decimal from 'decimal.js'

Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_UP })

/** Valores em ETH sempre trafegam como string decimal. Ex.: "0.125" */
export type EthString = string

export const ETH_DECIMALS = 4

export function eth(value: EthString | number | Decimal): Decimal {
  return new Decimal(value)
}

export function addEth(a: EthString, b: EthString): EthString {
  return eth(a).plus(eth(b)).toFixed()
}

export function subEth(a: EthString, b: EthString): EthString {
  return eth(a).minus(eth(b)).toFixed()
}

export function mulEth(a: EthString, quantity: number): EthString {
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error('Quantidade deve ser um inteiro nao negativo')
  }
  return eth(a).times(quantity).toFixed()
}

export function sumEth(values: EthString[]): EthString {
  return values.reduce((acc, v) => eth(acc).plus(eth(v)), eth(0)).toFixed()
}

export function isValidEth(value: string): boolean {
  return /^\d+(\.\d+)?$/.test(value)
}

/** Apresentacao: 4 casas decimais, sem perder a precisao do valor original. */
export function formatEth(value: EthString): string {
  return `${eth(value).toFixed(ETH_DECIMALS)} ETH`
}
