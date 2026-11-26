// Dreamscape MS - Pricing by Square Feet Utility
// Standard rate + tiered discount rates configuration and calculation helpers

export const DEFAULT_RATE_PER_SQFT = 150

// ─── BASE RATE ────────────────────────────────────────────────────────────────

export function getStoredRatePerSqft() {
  try {
    const val = localStorage.getItem('dms_rate_per_sqft')
    if (val !== null && !isNaN(Number(val)) && Number(val) > 0) {
      return Number(val)
    }
  } catch {
    // fallback
  }
  return DEFAULT_RATE_PER_SQFT
}

export function setStoredRatePerSqft(rate) {
  try {
    const num = Number(rate)
    if (!isNaN(num) && num > 0) {
      localStorage.setItem('dms_rate_per_sqft', String(num))
      window.dispatchEvent(new CustomEvent('dms_rate_updated', { detail: { rate: num } }))
      return true
    }
  } catch {
    // fallback
  }
  return false
}

// ─── TIERED DISCOUNT RATES ────────────────────────────────────────────────────
//
// Tiers are stored as an ordered array of { minSqft, ratePerSqft, label }
// The tier whose minSqft is the highest value BELOW the project area is applied.
// Example:
//   base rate = Rs. 150 (for < 2500 sq.ft)
//   tier 1 = Rs. 130 for >= 2500 sq.ft
//   tier 2 = Rs. 110 for >= 3500 sq.ft
//
// DEFAULT TIERS
export const DEFAULT_TIERS = [
  { id: 't1', minSqft: 2500, ratePerSqft: 130, label: 'Large Plan (2500+)' },
  { id: 't2', minSqft: 3500, ratePerSqft: 110, label: 'XL Plan (3500+)' },
]

export function getStoredTiers() {
  try {
    const raw = localStorage.getItem('dms_pricing_tiers')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch {
    // fallback
  }
  return DEFAULT_TIERS
}

export function setStoredTiers(tiers) {
  try {
    if (Array.isArray(tiers)) {
      localStorage.setItem('dms_pricing_tiers', JSON.stringify(tiers))
      window.dispatchEvent(new CustomEvent('dms_tiers_updated', { detail: { tiers } }))
      return true
    }
  } catch {
    // fallback
  }
  return false
}

// ─── TIERED CALCULATION ───────────────────────────────────────────────────────

/**
 * Returns the effective rate per sqft for a given area, considering tiers.
 * @param {number} sqft - Project area in sq. ft.
 * @param {number} [baseRate] - Base rate (defaults to stored)
 * @param {Array}  [tiers]    - Tier array (defaults to stored)
 * @returns {{ rate: number, tierLabel: string, isTiered: boolean }}
 */
export function getEffectiveRate(sqft, baseRate, tiers) {
  const area = Number(sqft) || 0
  const base = baseRate ?? getStoredRatePerSqft()
  const tierList = tiers ?? getStoredTiers()

  // Sort descending by minSqft so we match the highest threshold first
  const sorted = [...tierList].sort((a, b) => b.minSqft - a.minSqft)
  for (const tier of sorted) {
    if (area >= tier.minSqft) {
      return {
        rate: Number(tier.ratePerSqft),
        tierLabel: tier.label || `>= ${tier.minSqft} sq.ft`,
        isTiered: true,
        savings: (base - Number(tier.ratePerSqft)) * area,
      }
    }
  }
  return { rate: base, tierLabel: 'Standard Rate', isTiered: false, savings: 0 }
}

/**
 * Calculate total price for a given area with tiered rates applied.
 * @param {number} sqft
 * @param {number} [baseRate]
 * @param {Array}  [tiers]
 * @returns {{ total: number, rate: number, tierLabel: string, isTiered: boolean, savings: number }}
 */
export function calculateTieredPrice(sqft, baseRate, tiers) {
  const area = Number(sqft) || 0
  const eff = getEffectiveRate(area, baseRate, tiers)
  return {
    total: area * eff.rate,
    rate: eff.rate,
    tierLabel: eff.tierLabel,
    isTiered: eff.isTiered,
    savings: eff.savings,
  }
}

// ─── FORMATTING ───────────────────────────────────────────────────────────────

export function formatRatePerSqft(rate) {
  return 'Rs. ' + Number(rate || DEFAULT_RATE_PER_SQFT).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + ' / sq. ft.'
}

export function parseSqftFromDescription(desc = '') {
  if (!desc) return { sqft: '', rate: '', cleanDesc: '' }
  const match = desc.match(/\[Area:\s*([0-9,.]+)\s*sq\.ft(?:\s*@\s*Rs\.\s*([0-9,.]+)\/sq\.ft)?\]/i)
  if (match) {
    const sqft = match[1].replace(/,/g, '')
    const rate = match[2] ? match[2].replace(/,/g, '') : ''
    const cleanDesc = desc.replace(match[0], '').trim()
    return { sqft, rate, cleanDesc }
  }
  return { sqft: '', rate: '', cleanDesc: desc }
}

export function buildDescriptionWithSqft(desc = '', sqft = '', rate = '') {
  const clean = (desc || '').replace(/\[Area:[^\]]+\]/gi, '').trim()
  const sqftNum = parseFloat(sqft)
  if (!isNaN(sqftNum) && sqftNum > 0) {
    const eff = getEffectiveRate(sqftNum)
    const rateNum = parseFloat(rate) || eff.rate
    const tierNote = eff.isTiered ? ` [${eff.tierLabel}]` : ''
    const tag = `[Area: ${sqftNum.toLocaleString('en-LK')} sq.ft @ Rs. ${rateNum.toFixed(2)}/sq.ft${tierNote}]`
    return clean ? `${clean}\n${tag}` : tag
  }
  return clean
}
