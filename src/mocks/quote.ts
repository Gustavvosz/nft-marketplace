import type { CartItem, Quote, QuoteIssue, QuoteLine } from '@/api/types'
import { eth, mulEth, sumEth } from '@/lib/money'
import type { Db } from './db'
import { COUPONS, NETWORK_FEE_ETH } from './fixtures'

function hash(s: string): string {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(16)
}

export function computeQuote(db: Db, items: CartItem[], couponCode: string | null): Quote {
  const issues: QuoteIssue[] = []
  const lines: QuoteLine[] = []
  let version = 0

  for (const it of items) {
    const nft = db.nfts.find((n) => n.id === it.nftId)
    if (!nft) {
      issues.push({ code: 'NFT_REMOVED', nftId: it.nftId, message: 'NFT indisponivel' })
      continue
    }
    version += nft.version
    const ed = nft.editions.find((e) => e.id === it.editionId)
    const max = ed?.available ?? 0
    if (!ed || max === 0) {
      issues.push({ code: 'OUT_OF_STOCK', nftId: nft.id, message: `${nft.name} esgotado nesta edicao` })
    } else if (it.quantity > max) {
      issues.push({ code: 'QUANTITY_EXCEEDED', nftId: nft.id, message: `${nft.name}: maximo de ${max} unidades` })
    }
    lines.push({
      nftId: nft.id,
      editionId: it.editionId,
      name: nft.name,
      tokenId: nft.tokenId,
      image: nft.images[0],
      quantity: it.quantity,
      maxQuantity: max,
      unitPriceEth: nft.priceEth,
      lineTotalEth: mulEth(nft.priceEth, it.quantity),
    })
  }

  const subtotal = sumEth(lines.map((l) => l.lineTotalEth))
  let discount = '0'
  if (couponCode) {
    const c = COUPONS[couponCode.toUpperCase()]
    if (!c) issues.push({ code: 'COUPON_INVALID', message: 'Cupom invalido' })
    else if (c.expired) issues.push({ code: 'COUPON_EXPIRED', message: 'Cupom expirado' })
    else {
      const raw = c.type === 'percent' ? eth(subtotal).times(c.value).div(100) : eth(c.value)
      discount = (raw.gt(subtotal) ? eth(subtotal) : raw).toDecimalPlaces(4).toFixed()
    }
  }
  const fee = lines.length ? NETWORK_FEE_ETH : '0'
  const total = eth(subtotal).minus(discount).plus(fee).toFixed()

  const quoteId = hash(
    JSON.stringify([lines.map((l) => [l.nftId, l.editionId, l.quantity, l.unitPriceEth, l.maxQuantity]), couponCode, total]),
  )
  return {
    quoteId,
    version,
    lines,
    couponCode,
    subtotalEth: subtotal,
    discountEth: discount,
    networkFeeEth: fee,
    totalEth: total,
    issues,
    valid: issues.length === 0 && lines.length > 0,
  }
}
