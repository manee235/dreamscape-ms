import React, { useEffect, useState, useMemo } from 'react'
import { supabase } from '../supabase'
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Calendar,
  Filter,
  CreditCard,
  AlertCircle,
  CheckCircle2,
  Clock,
  Search,
  Printer,
  Download,
  Users,
  FolderOpen,
  ArrowUpRight,
  Layers,
  Sparkles,
  ChevronDown,
  Check,
  RefreshCw,
  Ruler,
  PieChart,
} from 'lucide-react'

// Sri Lankan Rupee currency formatter
function fmt(val) {
  return 'Rs. ' + Number(val || 0).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function fmtCompact(val) {
  const n = Number(val || 0)
  if (n >= 1000000) return 'Rs. ' + (n / 1000000).toFixed(2) + 'M'
  if (n >= 1000) return 'Rs. ' + (n / 1000).toFixed(1) + 'K'
  return 'Rs. ' + n.toLocaleString('en-LK')
}

// ─── INTERACTIVE SVG DONUT / PIE CHART COMPONENT ──────────────────────────────
const CATEGORY_PALETTE = ['#059669', '#38bdf8', '#8b5cf6', '#f59e0b', '#ec4899', '#14b8a6', '#6366f1']

function InteractiveDonutChart({
  title,
  subtitle,
  icon: Icon,
  data = [],
  centerMain,
  centerSub,
  valueFormatter = (v) => v,
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null)

  const total = useMemo(() => {
    return data.reduce((acc, d) => acc + (Number(d.value) || 0), 0)
  }, [data])

  const slices = useMemo(() => {
    if (total <= 0) return []
    let currentAngle = -Math.PI / 2
    return data
      .filter((d) => Number(d.value) > 0)
      .map((d) => {
        const val = Number(d.value) || 0
        const ratio = val / total
        const sliceAngle = ratio * 2 * Math.PI
        const startAngle = currentAngle
        const endAngle = currentAngle + sliceAngle
        currentAngle = endAngle
        const pct = Math.round(ratio * 100)
        return {
          ...d,
          val,
          ratio,
          pct,
          startAngle,
          endAngle,
        }
      })
  }, [data, total])

  const cx = 110
  const cy = 110
  const rOuter = 88
  const rInner = 56

  const activeSlice = hoveredIdx !== null ? slices[hoveredIdx] : null

  return (
    <div className="analytics-pie-card">
      <div className="pie-card-header">
        <div className="pie-header-icon-wrap">
          {Icon ? <Icon size={18} color="#059669" /> : <PieChart size={18} color="#059669" />}
        </div>
        <div className="pie-card-header-titles">
          <h3 className="pie-card-title">{title}</h3>
          <p className="pie-card-sub">{subtitle}</p>
        </div>
      </div>

      <div className="pie-chart-body">
        <div className="pie-svg-container">
          <svg
            viewBox="0 0 220 220"
            className="pie-svg"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {slices.length === 0 ? (
              <circle
                cx={cx}
                cy={cy}
                r={(rOuter + rInner) / 2}
                fill="none"
                stroke="var(--border-color)"
                strokeWidth={rOuter - rInner}
                opacity={0.3}
              />
            ) : (
              slices.map((slice, idx) => {
                const isHovered = hoveredIdx === idx
                const curOuter = isHovered ? rOuter + 6 : rOuter
                const curInner = isHovered ? rInner - 2 : rInner

                const angleDiff = slice.endAngle - slice.startAngle
                const effectiveEnd =
                  angleDiff >= 2 * Math.PI - 0.001
                    ? slice.startAngle + 2 * Math.PI - 0.0001
                    : slice.endAngle

                const x1 = cx + curOuter * Math.cos(slice.startAngle)
                const y1 = cy + curOuter * Math.sin(slice.startAngle)
                const x2 = cx + curOuter * Math.cos(effectiveEnd)
                const y2 = cy + curOuter * Math.sin(effectiveEnd)

                const x3 = cx + curInner * Math.cos(effectiveEnd)
                const y3 = cy + curInner * Math.sin(effectiveEnd)
                const x4 = cx + curInner * Math.cos(slice.startAngle)
                const y4 = cy + curInner * Math.sin(slice.startAngle)

                const largeArc = angleDiff > Math.PI ? 1 : 0

                const dPath = [
                  `M ${x1} ${y1}`,
                  `A ${curOuter} ${curOuter} 0 ${largeArc} 1 ${x2} ${y2}`,
                  `L ${x3} ${y3}`,
                  `A ${curInner} ${curInner} 0 ${largeArc} 0 ${x4} ${y4}`,
                  'Z',
                ].join(' ')

                return (
                  <path
                    key={idx}
                    d={dPath}
                    fill={slice.color}
                    opacity={hoveredIdx !== null && !isHovered ? 0.38 : 1}
                    className="pie-slice-path"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    style={{
                      transition: 'all 0.2s ease',
                      cursor: 'pointer',
                      filter: isHovered ? 'drop-shadow(0 6px 14px rgba(0,0,0,0.35))' : 'none',
                    }}
                  />
                )
              })
            )}

            {/* Center label */}
            <g className="pie-center-group" pointerEvents="none">
              <text
                x={cx}
                y={activeSlice ? cy - 4 : cy - 2}
                textAnchor="middle"
                className="pie-center-title"
                fill="var(--text-primary)"
              >
                {activeSlice ? `${activeSlice.pct}%` : centerMain}
              </text>
              <text
                x={cx}
                y={activeSlice ? cy + 14 : cy + 16}
                textAnchor="middle"
                className="pie-center-sub"
                fill="var(--text-muted)"
              >
                {activeSlice ? activeSlice.label : centerSub}
              </text>
            </g>
          </svg>
        </div>

        {/* Legend */}
        <div className="pie-legend-list">
          {slices.length === 0 ? (
            <div className="pie-empty-text">No recorded data in this period</div>
          ) : (
            slices.map((slice, idx) => {
              const isHovered = hoveredIdx === idx
              return (
                <div
                  key={idx}
                  className={`pie-legend-row ${isHovered ? 'hovered' : ''}`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <div className="pie-legend-left">
                    <span
                      className="pie-legend-dot"
                      style={{ background: slice.color }}
                    />
                    <span className="pie-legend-label" title={slice.label}>
                      {slice.label}
                    </span>
                  </div>
                  <div className="pie-legend-right">
                    <span className="pie-legend-value">
                      {valueFormatter(slice.val)}
                    </span>
                    <span
                      className="pie-legend-pct-chip"
                      style={{
                        background: `${slice.color}1c`,
                        color: slice.color,
                        borderColor: `${slice.color}45`,
                      }}
                    >
                      {slice.pct}%
                    </span>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}

export default function Analytics({ onNavigate }) {
  const [loading, setLoading] = useState(true)
  const [rawProjects, setRawProjects] = useState([])
  const [rawPayments, setRawPayments] = useState([])
  const [rawClients, setRawClients] = useState([])

  // Filtering states
  const [timePreset, setTimePreset] = useState('year') // 'week' | 'month' | '30days' | 'quarter' | 'year' | 'all' | 'custom'
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'settled' | 'partial' | 'unpaid'
  const [searchQuery, setSearchQuery] = useState('')
  const [chartMetric, setChartMetric] = useState('both') // 'both' | 'paid' | 'unpaid'
  const [activeBarIndex, setActiveBarIndex] = useState(null)
  const [activeTab, setActiveTab] = useState('projects') // 'projects' | 'clients' | 'breakdown'

  // Fetch live data from Supabase
  const loadData = async () => {
    try {
      setLoading(true)
      const [projRes, payRes, clientRes] = await Promise.all([
        supabase.from('projects').select('*').order('created_at', { ascending: false }),
        supabase.from('payments').select('*').order('payment_date', { ascending: false }),
        supabase.from('clients').select('id, name, phone, email'),
      ])

      setRawProjects(projRes.data || [])
      setRawPayments(payRes.data || [])
      setRawClients(clientRes.data || [])
    } catch (err) {
      console.error('Analytics load error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()

    // Realtime subscription
    const channel = supabase
      .channel('realtime-analytics-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'clients' }, () => loadData())
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  // Calculate Date Boundaries
  const dateRange = useMemo(() => {
    const now = new Date()
    let start = null
    let end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59)

    if (timePreset === 'week') {
      const day = now.getDay()
      const diff = now.getDate() - day + (day === 0 ? -6 : 1) // Monday
      start = new Date(now.setDate(diff))
      start.setHours(0, 0, 0, 0)
    } else if (timePreset === 'month') {
      start = new Date(now.getFullYear(), now.getMonth(), 1)
    } else if (timePreset === '30days') {
      start = new Date()
      start.setDate(start.getDate() - 30)
      start.setHours(0, 0, 0, 0)
    } else if (timePreset === 'quarter') {
      const q = Math.floor(now.getMonth() / 3)
      start = new Date(now.getFullYear(), q * 3, 1)
    } else if (timePreset === 'year') {
      start = new Date(now.getFullYear(), 0, 1)
    } else if (timePreset === 'custom') {
      start = customStart ? new Date(customStart + 'T00:00:00') : null
      end = customEnd ? new Date(customEnd + 'T23:59:59') : end
    }

    return { start, end }
  }, [timePreset, customStart, customEnd])

  // Map clients and project payments
  const processedData = useMemo(() => {
    const clientMap = new Map()
    rawClients.forEach((c) => clientMap.set(c.id, c))

    // Sum all payments by project_id
    const projectPaymentMap = new Map()
    const filteredPayments = rawPayments.filter((pm) => {
      if (!pm.payment_date) return true
      const d = new Date(pm.payment_date)
      if (dateRange.start && d < dateRange.start) return false
      if (dateRange.end && d > dateRange.end) return false
      return true
    })

    // Total payments per project in filtered range
    filteredPayments.forEach((pm) => {
      const cur = projectPaymentMap.get(pm.project_id) || 0
      projectPaymentMap.set(pm.project_id, cur + Number(pm.amount || 0))
    })

    // Also cumulative lifetime payments per project
    const lifetimePaymentMap = new Map()
    rawPayments.forEach((pm) => {
      const cur = lifetimePaymentMap.get(pm.project_id) || 0
      lifetimePaymentMap.set(pm.project_id, cur + Number(pm.amount || 0))
    })

    // Process projects with payment status
    const projects = rawProjects.map((p) => {
      const client = clientMap.get(p.client_id)
      const totalAmount = Number(p.total_amount || 0)
      const paidLifetime = lifetimePaymentMap.get(p.id) || 0
      const paidInRange = projectPaymentMap.get(p.id) || 0
      const unpaid = Math.max(0, totalAmount - paidLifetime)
      const percent = totalAmount > 0 ? Math.min(100, Math.round((paidLifetime / totalAmount) * 100)) : 0

      let payStatus = 'unpaid'
      if (percent >= 100) payStatus = 'settled'
      else if (percent > 0) payStatus = 'partial'

      // Extract sqft if present
      let sqft = ''
      if (p.description) {
        const m = p.description.match(/\[Area:\s*([0-9,.]+)\s*sq\.ft/i)
        if (m) sqft = m[1].replace(/,/g, '')
      }

      return {
        ...p,
        clientName: client?.name || 'Valued Client',
        clientPhone: client?.phone || '',
        totalAmount,
        paidLifetime,
        paidInRange,
        unpaid,
        percent,
        payStatus,
        sqft,
      }
    })

    // Filter projects by status & search
    const filteredProjects = projects.filter((p) => {
      if (statusFilter !== 'all' && p.payStatus !== statusFilter) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchName = p.project_name?.toLowerCase().includes(q)
        const matchClient = p.clientName?.toLowerCase().includes(q)
        const matchType = p.project_type?.toLowerCase().includes(q)
        if (!matchName && !matchClient && !matchType) return false
      }
      return true
    })

    // Overall KPI metrics
    const totalBilled = filteredProjects.reduce((s, p) => s + p.totalAmount, 0)
    const totalPaid = filteredProjects.reduce((s, p) => s + p.paidLifetime, 0)
    const totalUnpaid = filteredProjects.reduce((s, p) => s + p.unpaid, 0)
    const overallCollectionRate = totalBilled > 0 ? Math.round((totalPaid / totalBilled) * 100) : 0
    const settledCount = filteredProjects.filter((p) => p.payStatus === 'settled').length
    const partialCount = filteredProjects.filter((p) => p.payStatus === 'partial').length
    const unpaidCount = filteredProjects.filter((p) => p.payStatus === 'unpaid').length

    // Client Debt / Paid ranking
    const clientAggMap = new Map()
    filteredProjects.forEach((p) => {
      const cId = p.client_id || 'unknown'
      const existing = clientAggMap.get(cId) || {
        clientId: cId,
        clientName: p.clientName,
        clientPhone: p.clientPhone,
        projectCount: 0,
        totalBilled: 0,
        totalPaid: 0,
        totalUnpaid: 0,
      }
      existing.projectCount += 1
      existing.totalBilled += p.totalAmount
      existing.totalPaid += p.paidLifetime
      existing.totalUnpaid += p.unpaid
      clientAggMap.set(cId, existing)
    })
    const clientRanking = Array.from(clientAggMap.values()).sort((a, b) => b.totalUnpaid - a.totalUnpaid)

    // Category / Project Type Breakdown
    const categoryMap = new Map()
    filteredProjects.forEach((p) => {
      const cat = p.project_type || 'General Design'
      const cur = categoryMap.get(cat) || { type: cat, count: 0, billed: 0, paid: 0, unpaid: 0 }
      cur.count += 1
      cur.billed += p.totalAmount
      cur.paid += p.paidLifetime
      cur.unpaid += p.unpaid
      categoryMap.set(cat, cur)
    })
    const categoryBreakdown = Array.from(categoryMap.values()).sort((a, b) => b.billed - a.billed)

    return {
      projects: filteredProjects,
      totalBilled,
      totalPaid,
      totalUnpaid,
      overallCollectionRate,
      settledCount,
      partialCount,
      unpaidCount,
      clientRanking,
      categoryBreakdown,
      filteredPayments,
    }
  }, [rawProjects, rawPayments, rawClients, dateRange, statusFilter, searchQuery])

  // Build Monthly / Periodic Bar Chart Data
  const chartData = useMemo(() => {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const curYear = new Date().getFullYear()

    // Aggregate payments & project unpaid by month
    const monthlyStats = monthNames.map((name, idx) => ({
      month: name,
      monthIdx: idx,
      paid: 0,
      unpaid: 0,
      totalBilled: 0,
    }))

    // Add payments to corresponding month
    rawPayments.forEach((pm) => {
      if (!pm.payment_date) return
      const d = new Date(pm.payment_date)
      if (d.getFullYear() === curYear) {
        const m = d.getMonth()
        if (m >= 0 && m < 12) {
          monthlyStats[m].paid += Number(pm.amount || 0)
        }
      }
    })

    // Add projects total & unpaid to creation month
    rawProjects.forEach((p) => {
      const dStr = p.created_at || p.start_date
      if (!dStr) return
      const d = new Date(dStr)
      if (d.getFullYear() === curYear) {
        const m = d.getMonth()
        if (m >= 0 && m < 12) {
          const tot = Number(p.total_amount || 0)
          monthlyStats[m].totalBilled += tot
        }
      }
    })

    // Calculate unpaid per month
    monthlyStats.forEach((ms) => {
      ms.unpaid = Math.max(0, ms.totalBilled - ms.paid)
    })

    // Find highest value for scaling
    const maxVal = Math.max(
      1,
      ...monthlyStats.map((m) => Math.max(m.paid, m.unpaid, m.totalBilled))
    )

    const viewW = 740
    const viewH = 240
    const padLeft = 60
    const padRight = 20
    const padTop = 30
    const padBottom = 35
    const chartW = viewW - padLeft - padRight
    const chartH = viewH - padTop - padBottom
    const count = 12
    const groupW = chartW / count
    const barWidth = Math.max(10, Math.floor(groupW * 0.36))

    const bars = monthlyStats.map((m, idx) => {
      const paidRatio = m.paid / maxVal
      const unpaidRatio = m.unpaid / maxVal
      const paidH = Math.max(m.paid > 0 ? 5 : 2, Math.round(paidRatio * chartH))
      const unpaidH = Math.max(m.unpaid > 0 ? 5 : 2, Math.round(unpaidRatio * chartH))

      const groupCenterX = padLeft + idx * groupW + groupW / 2
      const paidX = groupCenterX - barWidth - 1
      const unpaidX = groupCenterX + 1

      const paidY = padTop + chartH - paidH
      const unpaidY = padTop + chartH - unpaidH

      return {
        ...m,
        groupCenterX,
        paidX,
        unpaidX,
        paidY,
        unpaidY,
        paidH,
        unpaidH,
        barWidth,
      }
    })

    return {
      bars,
      maxVal,
      viewW,
      viewH,
      chartH,
      padTop,
      padLeft,
      curYear,
    }
  }, [rawPayments, rawProjects])

  const selectedBar = activeBarIndex !== null ? chartData.bars[activeBarIndex] : null

  return (
    <div className="analytics-page-container">
      {/* Top Header */}
      <div className="analytics-header">
        <div>
          <h1 className="analytics-title">Analytics &amp; Financial Reports</h1>
          <p className="analytics-sub">
            Real-time revenue collections, paid vs. unpaid debt analysis, and project metrics
          </p>
        </div>
        <div className="analytics-header-actions">
          <button className="btn btn-outline" onClick={loadData} title="Refresh data">
            <RefreshCw size={15} className={loading ? 'spin-icon' : ''} />
            <span>Refresh</span>
          </button>
          <button
            className="btn btn-primary"
            onClick={() => window.print()}
            title="Print or Save PDF report"
          >
            <Printer size={15} />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* ─── EXECUTIVE KPI SUMMARY METRIC CARDS ─── */}
      <div className="analytics-kpi-grid">
        {/* Card 1: Total Billed */}
        <div className="analytics-kpi-card">
          <div className="kpi-icon-wrap blue">
            <FolderOpen size={20} color="#2563eb" />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Total Contract Value</span>
            <div className="kpi-value">{fmt(processedData.totalBilled)}</div>
            <div className="kpi-sub">
              <span>{processedData.projects.length} House Plan Projects</span>
            </div>
          </div>
        </div>

        {/* Card 2: Total Paid (Revenue) */}
        <div className="analytics-kpi-card emerald-glow">
          <div className="kpi-icon-wrap emerald">
            <CheckCircle2 size={20} color="#059669" />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Total Amount Paid (Received)</span>
            <div className="kpi-value emerald-text">{fmt(processedData.totalPaid)}</div>
            <div className="kpi-sub">
              <TrendingUp size={13} color="#059669" />
              <strong style={{ color: '#059669' }}>
                {processedData.overallCollectionRate}% of Total Billed
              </strong>
            </div>
          </div>
        </div>

        {/* Card 3: Total Unpaid (Pending Debt) */}
        <div className="analytics-kpi-card rose-glow">
          <div className="kpi-icon-wrap rose">
            <AlertCircle size={20} color="#f43f5e" />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Remaining Unpaid (Debt Balance)</span>
            <div className="kpi-value rose-text">{fmt(processedData.totalUnpaid)}</div>
            <div className="kpi-sub">
              <Clock size={13} color="#f43f5e" />
              <span>{100 - processedData.overallCollectionRate}% Outstanding</span>
            </div>
          </div>
        </div>

        {/* Card 4: Settlement Health Ratio */}
        <div className="analytics-kpi-card">
          <div className="kpi-icon-wrap amber">
            <CreditCard size={20} color="#f59e0b" />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Settlement Distribution</span>
            <div className="kpi-progress-bar-wrap">
              <div
                className="kpi-progress-segment settled"
                style={{
                  width: `${(processedData.settledCount / Math.max(1, processedData.projects.length)) * 100}%`,
                }}
                title={`Settled: ${processedData.settledCount}`}
              />
              <div
                className="kpi-progress-segment partial"
                style={{
                  width: `${(processedData.partialCount / Math.max(1, processedData.projects.length)) * 100}%`,
                }}
                title={`Partial: ${processedData.partialCount}`}
              />
              <div
                className="kpi-progress-segment unpaid"
                style={{
                  width: `${(processedData.unpaidCount / Math.max(1, processedData.projects.length)) * 100}%`,
                }}
                title={`Unpaid: ${processedData.unpaidCount}`}
              />
            </div>
            <div className="kpi-legend-row">
              <span className="legend-item settled">● {processedData.settledCount} Settled</span>
              <span className="legend-item partial">● {processedData.partialCount} Partial</span>
              <span className="legend-item unpaid">● {processedData.unpaidCount} Due</span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── GRAPHICAL CHARTS ROW: BAR CHART (LEFT) + SINGLE PIE CHART (RIGHT) IN SAME ROW ─── */}
      <div className="analytics-charts-row">
        {/* Left Section: Reduced Width Bar Chart with Integrated Filters */}
        <div className="analytics-chart-card">
          <div className="analytics-chart-header">
            <div>
              <h2 className="analytics-card-title">
                Monthly Revenue vs. Unpaid Collections ({chartData.curYear})
              </h2>
              <p className="analytics-card-sub">
                Comparative actual collections (Paid) versus pending customer debt (Unpaid)
              </p>
            </div>
            <div className="chart-legend-pills">
              <span className="chart-pill-legend paid">
                <span className="legend-square paid" /> Paid Collections
              </span>
              <span className="chart-pill-legend unpaid">
                <span className="legend-square unpaid" /> Unpaid / Outstanding
              </span>
            </div>
          </div>

          {/* FILTERS INTEGRATED DIRECTLY IN BAR CHART SECTION */}
          <div className="chart-inline-filters-bar">
            <div className="timeframe-pill-group">
              {[
                { id: 'week', label: 'Week' },
                { id: 'month', label: 'Month' },
                { id: '30days', label: '30 Days' },
                { id: 'quarter', label: 'Quarter' },
                { id: 'year', label: 'Year' },
                { id: 'all', label: 'All' },
                { id: 'custom', label: 'Custom' },
              ].map((tf) => (
                <button
                  key={tf.id}
                  className={`timeframe-pill ${timePreset === tf.id ? 'active' : ''}`}
                  onClick={() => setTimePreset(tf.id)}
                >
                  {tf.label}
                </button>
              ))}
            </div>

            <div className="filter-group-inline">
              <select
                className="analytics-select-compact"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter status"
              >
                <option value="all">All Projects ({rawProjects.length})</option>
                <option value="settled">Fully Settled ({processedData.settledCount})</option>
                <option value="partial">Partially Paid ({processedData.partialCount})</option>
                <option value="unpaid">Unpaid Due ({processedData.unpaidCount})</option>
              </select>
            </div>
          </div>

          {/* Custom Date Pickers */}
          {timePreset === 'custom' && (
            <div className="custom-range-row inline-custom">
              <div className="date-input-wrap">
                <label>From:</label>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                />
              </div>
              <div className="date-input-wrap">
                <label>To:</label>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Dynamic Comparative Dual Bar Chart SVG */}
          <div className="analytics-svg-wrapper">
            <svg
              width="100%"
              height="100%"
              viewBox={`0 0 ${chartData.viewW} ${chartData.viewH}`}
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="paidBarGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00d293" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
                <linearGradient id="unpaidBarGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fb7185" />
                  <stop offset="100%" stopColor="#e11d48" />
                </linearGradient>
              </defs>

              {/* Y-Axis Grid Lines & Values */}
              {[1, 0.75, 0.5, 0.25, 0].map((step, idx) => {
                const y = chartData.padTop + (1 - step) * chartData.chartH
                return (
                  <g key={idx}>
                    <line
                      x1={chartData.padLeft}
                      y1={y}
                      x2={chartData.viewW - 10}
                      y2={y}
                      stroke="var(--border-color)"
                      strokeDasharray={step === 0 ? 'none' : '3 4'}
                      strokeWidth={step === 0 ? 1.5 : 1}
                      opacity={step === 0 ? 0.8 : 0.45}
                    />
                    <text
                      x={chartData.padLeft - 10}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="9.5"
                      fill="var(--text-muted)"
                      fontFamily="var(--font-family)"
                    >
                      {fmtCompact(chartData.maxVal * step)}
                    </text>
                  </g>
                )
              })}

              {/* Bars for Each Month */}
              {chartData.bars.map((bar, idx) => {
                const isActive = activeBarIndex === idx
                const rx = 4

                return (
                  <g
                    key={bar.month}
                    onClick={() => setActiveBarIndex(isActive ? null : idx)}
                    onMouseEnter={() => setActiveBarIndex(idx)}
                    style={{ cursor: 'pointer' }}
                  >
                    {/* Active highlight background column */}
                    {isActive && (
                      <rect
                        x={bar.groupCenterX - bar.barWidth - 6}
                        y={chartData.padTop}
                        width={bar.barWidth * 2 + 14}
                        height={chartData.chartH}
                        fill="rgba(5, 150, 105, 0.08)"
                        rx="6"
                      />
                    )}

                    {/* Paid Bar (Emerald) */}
                    <rect
                      x={bar.paidX}
                      y={bar.paidY}
                      width={bar.barWidth}
                      height={bar.paidH}
                      rx={rx}
                      fill="url(#paidBarGradient)"
                      opacity={isActive ? 1 : 0.88}
                    />

                    {/* Unpaid Bar (Rose/Red) */}
                    <rect
                      x={bar.unpaidX}
                      y={bar.unpaidY}
                      width={bar.barWidth}
                      height={bar.unpaidH}
                      rx={rx}
                      fill="url(#unpaidBarGradient)"
                      opacity={isActive ? 1 : 0.82}
                    />

                    {/* X-Axis Month Label */}
                    <text
                      x={bar.groupCenterX}
                      y={chartData.viewH - 12}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isActive ? 700 : 500}
                      fill={isActive ? '#059669' : 'var(--text-muted)'}
                      fontFamily="var(--font-family)"
                    >
                      {bar.month}
                    </text>
                  </g>
                )
              })}
            </svg>

            {/* Interactive Floating Detail Tooltip */}
            {selectedBar && (
              <div
                className="analytics-bar-tooltip"
                style={{
                  left: `${(selectedBar.groupCenterX / chartData.viewW) * 100}%`,
                }}
              >
                <div className="tooltip-title">{selectedBar.month} {chartData.curYear} Breakdown</div>
                <div className="tooltip-row emerald">
                  <span>● Paid Collected:</span>
                  <strong>{fmt(selectedBar.paid)}</strong>
                </div>
                <div className="tooltip-row rose">
                  <span>● Unpaid Balance:</span>
                  <strong>{fmt(selectedBar.unpaid)}</strong>
                </div>
                <div className="tooltip-row billed">
                  <span>Total Billed:</span>
                  <span>{fmt(selectedBar.totalBilled)}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Section: Single Pie Chart in the Exact Same Row */}
        <InteractiveDonutChart
          title="Revenue Settlement Ratio"
          subtitle="Collected revenue vs pending customer debt"
          icon={CreditCard}
          data={[
            { label: 'Paid Collected', value: processedData.totalPaid, color: '#059669' },
            { label: 'Unpaid Due', value: processedData.totalUnpaid, color: '#f43f5e' },
          ]}
          centerMain={`${processedData.overallCollectionRate}%`}
          centerSub="Collected"
          valueFormatter={fmtCompact}
        />
      </div>

      {/* ─── DESCRIPTIVE ANALYTICAL TABLES WITH TABS ─── */}
      <div className="analytics-table-card">
        <div className="analytics-table-header">
          <div className="table-tabs-nav">
            <button
              className={`table-tab-btn ${activeTab === 'projects' ? 'active' : ''}`}
              onClick={() => setActiveTab('projects')}
            >
              <FolderOpen size={15} />
              <span>Project Financial Ledger ({processedData.projects.length})</span>
            </button>
            <button
              className={`table-tab-btn ${activeTab === 'clients' ? 'active' : ''}`}
              onClick={() => setActiveTab('clients')}
            >
              <Users size={15} />
              <span>Customer Debt Ranking ({processedData.clientRanking.length})</span>
            </button>
            <button
              className={`table-tab-btn ${activeTab === 'breakdown' ? 'active' : ''}`}
              onClick={() => setActiveTab('breakdown')}
            >
              <Layers size={15} />
              <span>Design Category Metrics ({processedData.categoryBreakdown.length})</span>
            </button>
          </div>

          {/* Search Box */}
          <div className="table-search-box">
            <Search size={14} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Search projects or clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* ─── TAB 1: PROJECT FINANCIAL LEDGER TABLE ─── */}
        {activeTab === 'projects' && (
          <div className="analytics-table-responsive">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Project &amp; Client</th>
                  <th>Area (sq.ft)</th>
                  <th>Contract Value</th>
                  <th>Amount Paid</th>
                  <th>Unpaid Debt</th>
                  <th>Collection Rate</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {processedData.projects.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                      No project records match the current timeframe or search filters.
                    </td>
                  </tr>
                ) : (
                  processedData.projects.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="cell-primary-title">{p.project_name}</div>
                        <div className="cell-sub-text">{p.clientName}</div>
                      </td>
                      <td>
                        {p.sqft ? (
                          <span className="sqft-badge" title="House Plan Area">
                            <Ruler size={10} /> {Number(p.sqft).toLocaleString()} sq.ft
                          </span>
                        ) : (
                          <span className="cell-sub-text">—</span>
                        )}
                      </td>
                      <td>
                        <strong className="cell-number">{fmt(p.totalAmount)}</strong>
                      </td>
                      <td>
                        <span className="cell-paid-number">{fmt(p.paidLifetime)}</span>
                      </td>
                      <td>
                        <span className={`cell-unpaid-number ${p.unpaid > 0 ? 'debt' : 'clear'}`}>
                          {p.unpaid > 0 ? fmt(p.unpaid) : '✓ Settled'}
                        </span>
                      </td>
                      <td>
                        <div className="progress-cell-wrap">
                          <div className="cell-mini-bar">
                            <div
                              className="cell-mini-fill"
                              style={{
                                width: `${p.percent}%`,
                                backgroundColor: p.percent >= 100 ? '#059669' : p.percent > 0 ? '#38bdf8' : '#e2e8f0',
                              }}
                            />
                          </div>
                          <span className="cell-percent">{p.percent}%</span>
                        </div>
                      </td>
                      <td>
                        <span className={`status-pill ${p.payStatus}`}>
                          {p.payStatus === 'settled' && 'Settled'}
                          {p.payStatus === 'partial' && 'Partial'}
                          {p.payStatus === 'unpaid' && 'Unpaid'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-outline btn-xs"
                          onClick={() => onNavigate('payments')}
                          title="Record payment or view receipts"
                        >
                          <CreditCard size={12} />
                          <span>Pay</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* ─── TAB 2: CUSTOMER DEBT & PAYMENT RANKING ─── */}
        {activeTab === 'clients' && (
          <div className="analytics-table-responsive">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Customer Name &amp; Phone</th>
                  <th>Projects</th>
                  <th>Total Billed</th>
                  <th>Total Paid</th>
                  <th>Outstanding Debt</th>
                  <th>Collection Ratio</th>
                </tr>
              </thead>
              <tbody>
                {processedData.clientRanking.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                      No client financial records found.
                    </td>
                  </tr>
                ) : (
                  processedData.clientRanking.map((c) => {
                    const ratio = c.totalBilled > 0 ? Math.round((c.totalPaid / c.totalBilled) * 100) : 100
                    return (
                      <tr key={c.clientId}>
                        <td>
                          <div className="cell-primary-title">{c.clientName}</div>
                          <div className="cell-sub-text">{c.clientPhone || 'No phone'}</div>
                        </td>
                        <td>
                          <span className="pref-tag">{c.projectCount} Projects</span>
                        </td>
                        <td>
                          <strong className="cell-number">{fmt(c.totalBilled)}</strong>
                        </td>
                        <td>
                          <span className="cell-paid-number">{fmt(c.totalPaid)}</span>
                        </td>
                        <td>
                          <span className={`cell-unpaid-number ${c.totalUnpaid > 0 ? 'debt' : 'clear'}`}>
                            {c.totalUnpaid > 0 ? fmt(c.totalUnpaid) : '✓ Zero Debt'}
                          </span>
                        </td>
                        <td>
                          <div className="progress-cell-wrap">
                            <div className="cell-mini-bar">
                              <div
                                className="cell-mini-fill"
                                style={{
                                  width: `${ratio}%`,
                                  backgroundColor: ratio >= 100 ? '#059669' : '#f59e0b',
                                }}
                              />
                            </div>
                            <span className="cell-percent">{ratio}%</span>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* ─── TAB 3: CATEGORY / PLAN TYPE METRICS ─── */}
        {activeTab === 'breakdown' && (
          <div className="analytics-table-responsive">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Design / Plan Category</th>
                  <th>Projects Count</th>
                  <th>Total Contract Volume</th>
                  <th>Revenue Paid</th>
                  <th>Pending Balance</th>
                  <th>Settled Ratio</th>
                </tr>
              </thead>
              <tbody>
                {processedData.categoryBreakdown.map((cat) => {
                  const catRatio = cat.billed > 0 ? Math.round((cat.paid / cat.billed) * 100) : 100
                  return (
                    <tr key={cat.type}>
                      <td>
                        <strong className="cell-primary-title">{cat.type}</strong>
                      </td>
                      <td>
                        <span className="pref-tag">{cat.count} Plans</span>
                      </td>
                      <td>
                        <span className="cell-number">{fmt(cat.billed)}</span>
                      </td>
                      <td>
                        <span className="cell-paid-number">{fmt(cat.paid)}</span>
                      </td>
                      <td>
                        <span className={`cell-unpaid-number ${cat.unpaid > 0 ? 'debt' : 'clear'}`}>
                          {cat.unpaid > 0 ? fmt(cat.unpaid) : '✓ Settled'}
                        </span>
                      </td>
                      <td>
                        <div className="progress-cell-wrap">
                          <div className="cell-mini-bar">
                            <div
                              className="cell-mini-fill"
                              style={{
                                width: `${catRatio}%`,
                                backgroundColor: catRatio >= 100 ? '#059669' : '#38bdf8',
                              }}
                            />
                          </div>
                          <span className="cell-percent">{catRatio}%</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
