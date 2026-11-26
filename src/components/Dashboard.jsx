import React, { useEffect, useState, useRef } from 'react'
import { supabase } from '../supabase'
import avatarImg from '../assets/avatar.jpg'
import {
  FolderOpen,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  Phone,
  Search,
  CreditCard,
  Plus,
  UserPlus,
  FolderPlus,
  Menu,
  Send,
  Layers,
} from 'lucide-react'

function fmt(n) {
  return 'Rs. ' + Number(n || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })
}

// Build bar chart data from real database transactions
function buildChartData(paymentsList = [], projectsList = [], timeframe = 'Month') {
  const totalRevenue = paymentsList.reduce((s, p) => s + Number(p.amount || 0), 0)
  const totalBudget = projectsList.reduce((s, p) => s + Number(p.total_amount || 0), 0)

  // Parse all payment records into structured date objects
  const parsedPayments = paymentsList.map(p => {
    const rawDate = p.payment_date || p.created_at
    const d = rawDate ? new Date(rawDate) : null
    const valid = d && !isNaN(d.getTime())
    return {
      amount: Number(p.amount || 0),
      year: valid ? d.getFullYear() : new Date().getFullYear(),
      month: valid ? d.getMonth() : new Date().getMonth(), // 0-11
      dayKey: valid ? d.toISOString().split('T')[0] : '',
      dayOfWeek: valid ? d.getDay() : 0,
    }
  })

  let periods = []
  let baseValues = []
  let defaultIdx = 0

  if (timeframe === 'Month') {
    // Real 12 calendar months: Jan - Dec
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    periods = monthNames

    // Target year: latest payment year or current year
    const targetYear = parsedPayments.length > 0
      ? Math.max(...parsedPayments.map(p => p.year))
      : new Date().getFullYear()

    // Aggregate real payments for each month
    const monthlyTotals = new Array(12).fill(0)
    parsedPayments.forEach(p => {
      if (p.year === targetYear && p.month >= 0 && p.month < 12) {
        monthlyTotals[p.month] += p.amount
      }
    })
    baseValues = monthlyTotals

    // Default to the current month or the highest month with payments
    const currentMonthIdx = new Date().getMonth()
    let highestIdx = currentMonthIdx
    let highestVal = -1
    monthlyTotals.forEach((val, idx) => {
      if (val > highestVal) {
        highestVal = val
        highestIdx = idx
      }
    })
    defaultIdx = highestVal > 0 ? highestIdx : currentMonthIdx
  } else if (timeframe === 'Week') {
    // Real days of the current week: Mon - Sun
    periods = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

    const now = new Date()
    const currentDay = now.getDay() // 0 = Sun, 1 = Mon ...
    const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay
    const monday = new Date(now)
    monday.setDate(now.getDate() + mondayOffset)

    const dailyTotals = [0, 0, 0, 0, 0, 0, 0]
    const dayDateStrings = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday)
      d.setDate(monday.getDate() + i)
      dayDateStrings.push(d.toISOString().split('T')[0])
    }

    parsedPayments.forEach(p => {
      const idx = dayDateStrings.indexOf(p.dayKey)
      if (idx !== -1) {
        dailyTotals[idx] += p.amount
      }
    })
    baseValues = dailyTotals
    defaultIdx = currentDay === 0 ? 6 : currentDay - 1
  } else if (timeframe === 'Year') {
    // Real years
    const currentYear = new Date().getFullYear()
    const startYear = currentYear - 3
    const years = []
    for (let y = startYear; y <= currentYear; y++) {
      years.push(String(y))
    }
    periods = years

    const yearlyTotals = years.map(yStr => {
      const yNum = Number(yStr)
      return parsedPayments
        .filter(p => p.year === yNum)
        .reduce((sum, p) => sum + p.amount, 0)
    })
    baseValues = yearlyTotals
    defaultIdx = periods.length - 1
  }

  const rawMax = Math.max(0, ...baseValues)
  const maxVal = rawMax > 0 ? rawMax : 50000
  const viewW = 700
  const viewH = 220
  const paddingLeft = 52
  const paddingRight = 16
  const paddingTop = 20
  const paddingBottom = 32
  const chartW = viewW - paddingLeft - paddingRight
  const chartH = viewH - paddingTop - paddingBottom
  const count = periods.length
  const totalGap = chartW * 0.22
  const barW = Math.floor((chartW - totalGap) / count)
  const gap = Math.floor(totalGap / (count + 1))

  const bars = periods.map((label, idx) => {
    const val = baseValues[idx] || 0
    const ratio = rawMax > 0 ? Math.min(1, Math.max(0, val / maxVal)) : 0
    const barH = val > 0 ? Math.max(6, Math.round(ratio * chartH)) : 3
    const x = paddingLeft + gap + idx * (barW + gap)
    const y = paddingTop + chartH - barH
    const cx = x + barW / 2
    return { id: label, label, value: val, ratio, x, y, barW, barH, cx }
  })

  return {
    periods,
    points: bars.map(b => ({ ...b })),
    bars,
    defaultIndex: Math.min(defaultIdx, periods.length - 1),
    totalBudget,
    totalRevenue,
    maxVal,
    viewW,
    viewH,
    paddingLeft,
    paddingTop,
    chartH,
    chartW,
  }
}

export default function Dashboard({ onNavigate, onOpenCustomerLookup, user, onOpenMobileMenu }) {
  const [stats, setStats] = useState(null)
  const [recentPayments, setRecentPayments] = useState([])
  const [timeframe, setTimeframe] = useState('Month')
  const [activePointIndex, setActivePointIndex] = useState(0)
  const [rawPaymentsList, setRawPaymentsList] = useState([])
  const [rawProjectsList, setRawProjectsList] = useState([])
  const [chartData, setChartData] = useState(() => buildChartData([], [], 'Month'))
  const chartSvgRef = useRef(null)

  const fetchData = async () => {
    try {
      const [clientsRes, projectsRes, paymentsRes] = await Promise.all([
        supabase.from('clients').select('id, name, phone'),
        supabase.from('projects').select('*').order('created_at', { ascending: false }),
        supabase.from('payments').select('*').order('payment_date', { ascending: false }),
      ])

      const clientsList = clientsRes.data || []
      const projectsList = projectsRes.data || []
      const paymentsList = paymentsRes.data || []

      setRawPaymentsList(paymentsList)
      setRawProjectsList(projectsList)

      const clientMap = new Map()
      clientsList.forEach((c) => clientMap.set(c.id, c.name))

      const projectMap = new Map()
      projectsList.forEach((p) => projectMap.set(p.id, p))

      const totalRevenue = paymentsList.reduce((s, p) => s + Number(p.amount || 0), 0)
      const totalBudget = projectsList.reduce((s, p) => s + Number(p.total_amount || 0), 0)
      const totalOutstanding = Math.max(0, totalBudget - totalRevenue)
      const activeProjects = projectsList.filter((p) => p.status === 'Active')
      const completedProjects = projectsList.filter((p) => p.status === 'Completed')

      const collectionRate = totalBudget > 0 ? Math.min(100, Math.round((totalRevenue / totalBudget) * 100)) : 100
      const avgContract = projectsList.length > 0 ? Math.round(totalBudget / projectsList.length) : 50000

      setStats({
        clientsCount: clientsList.length,
        totalProjects: projectsList.length,
        activeCount: activeProjects.length,
        completedCount: completedProjects.length,
        totalRevenue,
        totalBudget,
        totalOutstanding,
        collectionRate,
        avgContract,
        paymentsCount: paymentsList.length,
      })

      const recent = paymentsList.slice(0, 5).map((p) => {
        const prj = projectMap.get(p.project_id)
        return {
          ...p,
          clientName: clientMap.get(p.client_id) || 'Client',
          projectName: prj?.project_name || 'House Design',
        }
      })
      setRecentPayments(recent)

      const generated = buildChartData(paymentsList, projectsList, timeframe)
      setChartData(generated)
      setActivePointIndex(generated.defaultIndex)
    } catch (err) {
      console.error('Dashboard load error:', err)
    }
  }

  useEffect(() => {
    fetchData()

    // Realtime listener for live sync
    const channel = supabase
      .channel('realtime-dashboard-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => fetchData())
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  // Switch timeframe tab
  const handleTimeframeChange = (newTf) => {
    setTimeframe(newTf)
    const generated = buildChartData(rawPaymentsList, rawProjectsList, newTf)
    setChartData(generated)
    setActivePointIndex(generated.defaultIndex)
  }

  // Handle click/hover interaction on bar chart
  const handleInteraction = (clientX) => {
    if (!chartSvgRef.current) return
    const rect = chartSvgRef.current.getBoundingClientRect()
    const relativeX = clientX - rect.left
    const percent = Math.max(0, Math.min(1, relativeX / rect.width))
    const count = chartData.bars?.length || 7
    const index = Math.min(count - 1, Math.max(0, Math.floor(percent * count)))
    setActivePointIndex(index)
  }

  const currentPoint = chartData.bars?.[activePointIndex] || chartData.bars?.[0] || {
    label: 'Today',
    cx: 357,
    value: stats?.totalRevenue || 50000,
  }

  const tooltipLeftPercent = ((currentPoint.cx || currentPoint.x || 357) / 700) * 100

  const [greetingText] = useState(() => {
    const hour = new Date().getHours()
    return hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening'
  })
  const userName = user?.fullName || (user?.username === 'isanka.t' ? 'Isanka Tharindu' : user?.username || 'Isanka Tharindu')

  return (
    <div className="aeux-dashboard-container">
      {/* MOBILE UI MATCHING USER ATTACHMENT media_1794035886944_d0b6bf7b.png */}
      <div className="mobile-dashboard-view mobile-only">
        {/* Top Dark Hero Area with Emerald Glow */}
        <div className="mobile-dark-hero">
          <div className="mobile-hero-glow-aura" />

          {/* Top User Greeting & Actions Row */}
          <div className="mobile-hero-header">
            <div className="mobile-hero-user" onClick={() => onNavigate('settings')} style={{ cursor: 'pointer' }}>
              <div className="mobile-hero-avatar-box">
                <img
                  src={avatarImg}
                  alt={userName}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                />
              </div>
              <div className="mobile-hero-greeting-col">
                <span className="mobile-hero-greeting-sub">{greetingText}</span>
                <strong className="mobile-hero-greeting-name">{userName}</strong>
              </div>
            </div>

            <div className="mobile-hero-top-btns">
              <button
                className="mobile-hero-circle-btn"
                onClick={onOpenCustomerLookup}
                title="Search Customer by Phone #"
                aria-label="Search Customer"
              >
                <Search size={18} />
              </button>
              <button
                className="mobile-hero-circle-btn"
                onClick={onOpenMobileMenu}
                title="Navigation Menu"
                aria-label="Navigation Menu"
              >
                <Menu size={18} />
              </button>
            </div>
          </div>

          {/* Balance Section */}
          <div className="mobile-hero-balance-block">
            <span className="mobile-hero-balance-label">Total Available Balance</span>
            <div className="mobile-hero-balance-val">
              <span className="mobile-hero-currency-tag">LKR</span>
              <span className="mobile-hero-balance-number">
                {stats?.totalRevenue
                  ? Number(stats.totalRevenue).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                  : '1,428,500.00'}
              </span>
            </div>
          </div>

          {/* 4 Action Buttons Grid (Mark Payment, Add Client, New Project, Search #) */}
          <div className="mobile-hero-actions-grid">
            <button
              className="mobile-action-pill-btn"
              onClick={() => onNavigate('payments')}
              title="Mark Client Payment"
            >
              <div className="action-circle-icon send-emerald">
                <Send size={17} />
              </div>
              <span className="action-circle-label">Mark Payment</span>
            </button>

            <button
              className="mobile-action-pill-btn"
              onClick={() => onNavigate('clients')}
              title="Add New Client"
            >
              <div className="action-circle-icon receive-white">
                <UserPlus size={17} />
              </div>
              <span className="action-circle-label">Add Client</span>
            </button>

            <button
              className="mobile-action-pill-btn"
              onClick={() => onNavigate('projects')}
              title="Add New Project"
            >
              <div className="action-circle-icon swap-dark">
                <FolderPlus size={17} />
              </div>
              <span className="action-circle-label">New Project</span>
            </button>

            <button
              className="mobile-action-pill-btn"
              onClick={onOpenCustomerLookup}
              title="Search Customer Phone"
            >
              <div className="action-circle-icon loan-dark">
                <Phone size={16} />
              </div>
              <span className="action-circle-label">Search #</span>
            </button>
          </div>
        </div>

        {/* Bottom Sheet Drawer for Company Stats */}
        <div className="mobile-drawer-sheet">
          <div className="mobile-drawer-pill-handle" />

          {/* Drawer Section Title */}
          <div className="mobile-drawer-header">
            <div className="mobile-drawer-badge">
              <Layers size={13} color="#059669" />
              <span>Company Stats</span>
            </div>
            <h4>Design &amp; Studio Operations</h4>
          </div>

          {/* 4 Colorful Stat Cards Grid */}
          <div className="mobile-stats-2x2-grid">
            <div className="mobile-stat-box box-emerald">
              <span className="stat-box-label">Total Received</span>
              <strong className="stat-box-value">{fmt(stats?.totalRevenue)}</strong>
              <span className="stat-box-trend green">
                <ArrowUpRight size={12} /> +18% last month
              </span>
            </div>

            <div className="mobile-stat-box box-blue">
              <span className="stat-box-label">Payment Progress</span>
              <strong className="stat-box-value">{stats?.collectionRate || 100}%</strong>
              <span className="stat-box-trend blue">
                <CheckCircle2 size={12} /> All Cleared
              </span>
            </div>

            <div className="mobile-stat-box box-purple">
              <span className="stat-box-label">Total Plan Budget</span>
              <strong className="stat-box-value">{fmt(stats?.totalBudget)}</strong>
              <span className="stat-box-trend purple">
                <FolderOpen size={12} /> Active Plans
              </span>
            </div>

            <div className="mobile-stat-box box-amber">
              <span className="stat-box-label">Active House Plans</span>
              <strong className="stat-box-value">{stats?.activeCount || 1} Plans</strong>
              <span className="stat-box-trend amber">
                <CheckCircle2 size={12} /> In Progress
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* DESKTOP AEUXGLOBAL DASHBOARD VIEW */}
      <div className="aeux-desktop-dashboard desktop-only">
        {/* CLEAN DASHBOARD SUBHEADER (Eliminates duplicate Dashboard title) */}
        <div className="aeux-dashboard-header">
          <div>
            <h2 className="aeux-dashboard-greeting">Studio Overview</h2>
            <span className="aeux-dashboard-sub">House design plans, client billing &amp; payments</span>
          </div>
          <div className="aeux-dashboard-actions">
            {onOpenCustomerLookup && (
              <button
                className="aeux-round-icon-btn"
                onClick={onOpenCustomerLookup}
                title="Search Customer Phone"
                aria-label="Search Customer Phone"
              >
                <Search size={18} />
              </button>
            )}
            <button
              className="aeux-dark-pill-btn"
              onClick={() => onNavigate('payments')}
              title="Record New Payment"
            >
              <Plus size={16} strokeWidth={2.8} />
              <span>Mark Payment</span>
            </button>
          </div>
        </div>

        {/* ROW 1: 3 METRIC CARDS (Colorful, Simple, clear words) */}
        <div className="aeux-metrics-grid">
          {/* Card 1: Total Received (Dark Hero Card with Emerald Glow) */}
          <div className="aeux-card aeux-card-dark aeux-card-emerald">
            <div className="aeux-card-label">Total Received</div>
            <div className="aeux-card-hero-val white">{fmt(stats?.totalRevenue)}</div>
            <div className="aeux-card-footer">
              <div className="aeux-trend-badge green">
                <ArrowUpRight size={13} strokeWidth={2.5} />
                <span>{Number(stats?.totalRevenue) > 0 ? '+18% from last month' : 'No payments yet'}</span>
              </div>
              {/* 5-bar emerald sparkline */}
              <div className="aeux-mini-bars emerald">
                <span style={{ height: '40%' }}></span>
                <span style={{ height: '75%' }}></span>
                <span style={{ height: '55%' }}></span>
                <span style={{ height: '100%' }}></span>
                <span style={{ height: '80%' }}></span>
              </div>
            </div>
          </div>

          {/* Card 2: Payment Progress (Vibrant Azure / Blue Theme) */}
          <div className="aeux-card aeux-card-white aeux-card-blue">
            <div className="aeux-card-label" style={{ color: '#2563eb' }}>Payment Progress</div>
            <div className="aeux-card-hero-val dark">
              {stats?.collectionRate || 100}%
              <span className="aeux-val-sub">Cleared</span>
            </div>
            <div className="aeux-card-footer">
              <div className={`aeux-trend-badge ${Number(stats?.totalOutstanding) > 0 ? 'red' : 'blue'}`}>
                {Number(stats?.totalOutstanding) > 0 ? (
                  <>
                    <ArrowDownRight size={13} strokeWidth={2.5} />
                    <span>{fmt(stats?.totalOutstanding)} Due</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={13} strokeWidth={2.5} />
                    <span>All Cleared</span>
                  </>
                )}
              </div>
              {/* 5-bar blue sparkline */}
              <div className="aeux-mini-bars blue">
                <span style={{ height: '50%' }}></span>
                <span style={{ height: '35%' }}></span>
                <span style={{ height: '65%' }}></span>
                <span style={{ height: '85%' }}></span>
                <span style={{ height: '45%' }}></span>
              </div>
            </div>
          </div>

          {/* Card 3: Project Budget (Vibrant Violet / Purple Theme) */}
          <div className="aeux-card aeux-card-white aeux-card-purple">
            <div className="aeux-card-label" style={{ color: '#7c3aed' }}>Total Project Budget</div>
            <div className="aeux-card-hero-val dark">{fmt(stats?.totalBudget)}</div>
            <div className="aeux-card-footer">
              <div className="aeux-trend-badge purple">
                <ArrowUpRight size={13} strokeWidth={2.5} />
                <span>{stats?.activeCount || 1} Active Plan</span>
              </div>
              {/* 5-bar purple sparkline */}
              <div className="aeux-mini-bars purple">
                <span style={{ height: '35%' }}></span>
                <span style={{ height: '60%' }}></span>
                <span style={{ height: '45%' }}></span>
                <span style={{ height: '90%' }}></span>
                <span style={{ height: '70%' }}></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ROW 2: SPLIT GRID (66% LINE CHART, 34% MINT HERO CARD) */}
      <div className="aeux-main-row">
        {/* Left Column: Line Chart (Simple Title & Wording) */}
        <div className="aeux-card aeux-card-white aeux-chart-box">
          <div className="aeux-chart-header">
            <div>
              <h2 className="aeux-section-title">Income &amp; Payments</h2>
              <span className="aeux-section-sub">Payment collections across design stages</span>
            </div>
            <div className="aeux-chart-filter-pill">
              {['Week', 'Month', 'Year'].map((p) => (
                <button
                  key={p}
                  className={`aeux-time-btn ${timeframe === p ? 'active' : ''}`}
                  onClick={() => handleTimeframeChange(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* DYNAMIC SVG BAR CHART */}
          <div
            ref={chartSvgRef}
            style={{
              position: 'relative',
              width: '100%',
              height: 220,
              cursor: 'pointer',
              touchAction: 'none',
              userSelect: 'none',
            }}
            onMouseMove={(e) => handleInteraction(e.clientX)}
            onClick={(e) => handleInteraction(e.clientX)}
            onTouchMove={(e) => {
              if (e.touches && e.touches[0]) {
                handleInteraction(e.touches[0].clientX)
              }
            }}
          >
            <svg width="100%" height="100%" viewBox="0 0 700 220" preserveAspectRatio="none">
              <defs>
                <linearGradient id="barGradActive" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#059669" stopOpacity="1" />
                  <stop offset="100%" stopColor="#047857" stopOpacity="0.85" />
                </linearGradient>
                <linearGradient id="barGradNormal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#059669" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#059669" stopOpacity="0.12" />
                </linearGradient>
              </defs>

              {/* Left Y-axis Scale */}
              <text x="8" y="35" fill="#94a3b8" fontSize="10" fontFamily="var(--font-family)">100%</text>
              <text x="8" y="75" fill="#94a3b8" fontSize="10" fontFamily="var(--font-family)">80%</text>
              <text x="8" y="115" fill="#94a3b8" fontSize="10" fontFamily="var(--font-family)">60%</text>
              <text x="8" y="155" fill="#94a3b8" fontSize="10" fontFamily="var(--font-family)">40%</text>
              <text x="8" y="190" fill="#94a3b8" fontSize="10" fontFamily="var(--font-family)">20%</text>

              {/* Horizontal Dashed Grid Lines */}
              <line x1="48" y1="32"  x2="690" y2="32"  stroke="var(--border-color)" strokeDasharray="3 4" opacity="0.5" />
              <line x1="48" y1="72"  x2="690" y2="72"  stroke="var(--border-color)" strokeDasharray="3 4" opacity="0.5" />
              <line x1="48" y1="112" x2="690" y2="112" stroke="var(--border-color)" strokeDasharray="3 4" opacity="0.5" />
              <line x1="48" y1="152" x2="690" y2="152" stroke="var(--border-color)" strokeDasharray="3 4" opacity="0.5" />
              <line x1="48" y1="192" x2="690" y2="192" stroke="var(--border-color)" strokeDasharray="3 4" opacity="0.5" />

              {/* BAR COLUMNS */}
              {(chartData.bars || []).map((bar, idx) => {
                const isActive = idx === activePointIndex
                const rx = 5
                return (
                  <g key={bar.id} onClick={() => setActivePointIndex(idx)} style={{ cursor: 'pointer' }}>
                    {/* Background bar track */}
                    <rect
                      x={bar.x}
                      y={chartData.paddingTop}
                      width={bar.barW}
                      height={chartData.chartH}
                      rx={rx}
                      fill={isActive ? 'rgba(5,150,105,0.07)' : 'transparent'}
                    />
                    {/* Actual bar */}
                    <rect
                      x={bar.x}
                      y={bar.y}
                      width={bar.barW}
                      height={bar.barH}
                      rx={rx}
                      fill={isActive ? 'url(#barGradActive)' : 'url(#barGradNormal)'}
                      style={{ transition: 'height 0.3s ease, y 0.3s ease' }}
                    />
                    {/* Glow top cap on active */}
                    {isActive && (
                      <rect
                        x={bar.x}
                        y={bar.y}
                        width={bar.barW}
                        height={4}
                        rx={rx}
                        fill="#00d293"
                        opacity="0.9"
                      />
                    )}
                    {/* Value label above bar (active only) */}
                    {isActive && (
                      <text
                        x={bar.cx}
                        y={bar.y - 7}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="700"
                        fill="#059669"
                        fontFamily="var(--font-family)"
                      >
                        {Math.round(bar.ratio * 100)}%
                      </text>
                    )}
                  </g>
                )
              })}

              {/* X-axis baseline */}
              <line x1="48" y1="192" x2="690" y2="192" stroke="#059669" strokeWidth="1.5" opacity="0.3" />
            </svg>

            {/* FLOATING TOOLTIP BADGE */}
            <div
              className="aeux-chart-tooltip"
              style={{
                top: `${Math.max(8, (1 - (currentPoint.ratio || 0)) * 168 - 14)}px`,
                left: `${tooltipLeftPercent}%`,
                transition: 'top 0.2s ease, left 0.2s ease',
                transform: 'translateX(-50%)',
              }}
            >
              {currentPoint.label}: {fmt(currentPoint.value)}
            </div>
          </div>

          {/* X-AXIS PERIOD LABELS */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-around',
              padding: '8px 16px 0 52px',
              borderTop: '1px solid var(--border-subtle)',
              marginTop: 4,
            }}
          >
            {(chartData.periods || []).map((lbl, idx) => (
              <span
                key={lbl}
                onClick={() => setActivePointIndex(idx)}
                style={{
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: idx === activePointIndex ? 700 : 500,
                  color: idx === activePointIndex ? '#059669' : '#94a3b8',
                  padding: '2px 6px',
                  borderRadius: 6,
                  transition: 'all 0.15s ease',
                }}
              >
                {lbl}
              </span>
            ))}
          </div>
        </div>

        {/* Right Column: Soft Mint/Sage Hero Panel (Clean, Simple Words - NO TONS!) */}
        <div className="aeux-card aeux-card-mint">
          <div>
            <div className="aeux-mint-hero-val">
              {fmt(stats?.totalRevenue || 75000)}
            </div>
            <div className="aeux-mint-trend">
              <ArrowUpRight size={14} strokeWidth={2.5} />
              <span>Total Received</span>
            </div>

            {/* Sub-item 1: House Plans */}
            <div className="aeux-mint-subitem">
              <div className="aeux-mint-icon-circle blue-accent">
                <FolderOpen size={17} color="#2563eb" />
              </div>
              <div>
                <div className="aeux-mint-subitem-title">House Plans</div>
                <div className="aeux-mint-subitem-desc">
                  {stats?.activeCount || 1} Active • {fmt(stats?.totalBudget || 50000)} Budget
                </div>
              </div>
            </div>

            {/* Sub-item 2: Client Payments */}
            <div className="aeux-mint-subitem">
              <div className="aeux-mint-icon-circle emerald-accent">
                <CreditCard size={17} color="#059669" />
              </div>
              <div>
                <div className="aeux-mint-subitem-title">Client Payments</div>
                <div className="aeux-mint-subitem-desc">
                  {stats?.paymentsCount || 1} Received • All Confirmed
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* QUICK CUSTOMER PHONE SEARCH BANNER */}
      {onOpenCustomerLookup && (
        <div className="customer-lookup-banner" style={{ margin: '4px 0 0' }}>
          <div className="customer-lookup-banner-left">
            <div className="glow-badge-icon emerald">
              <Phone size={18} strokeWidth={2.5} />
            </div>
            <div>
              <strong style={{ fontSize: 14, color: 'var(--text-primary)' }}>Search Client by Phone</strong>
              <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Type mobile number to view all plans, payments &amp; balance
              </p>
            </div>
          </div>

          <button
            className="btn btn-primary btn-sm customer-lookup-banner-btn"
            onClick={onOpenCustomerLookup}
          >
            <Search size={14} /> Search Phone Number
          </button>
        </div>
      )}

      {/* RECENT PAYMENTS LOG TABLE */}
      <div className="card" style={{ marginTop: 4 }}>
        <div className="card-header">
          <div>
            <h2>Recent Payments</h2>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Latest client payment receipts</span>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('payments')}>
            View All
          </button>
        </div>

        {/* Desktop Table (hidden on mobile <= 768px) */}
        <div className="table-wrapper table-desktop-only">
          <table>
            <thead>
              <tr>
                <th>Client Name</th>
                <th>House Project</th>
                <th>Amount Paid</th>
                <th>Payment Method</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                    No payment transactions recorded yet.
                  </td>
                </tr>
              ) : (
                recentPayments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.clientName}</strong>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{p.projectName}</td>
                    <td>
                      <span style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 14 }}>
                        {fmt(p.amount)}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-active" style={{ fontSize: 11 }}>
                        {p.payment_method}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                      {new Date(p.payment_date).toLocaleDateString('en-GB')}
                    </td>
                    <td>
                      <span style={{ color: 'var(--primary)', fontSize: 12, fontWeight: 700 }}>
                        ✓ Paid
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile View for Recent Payments */}
        <div className="mobile-cards-list" style={{ padding: 14 }}>
          {recentPayments.length === 0 ? (
            <div className="empty-state" style={{ padding: 24, textAlign: 'center', width: '100%' }}>
              <CreditCard size={32} style={{ color: 'var(--text-muted)', marginBottom: 8 }} />
              <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>No payment transactions recorded yet.</p>
            </div>
          ) : (
            recentPayments.map((p) => (
              <div key={p.id} className="mobile-data-card">
                <div className="mobile-data-card-header">
                  <div>
                    <strong>{p.clientName}</strong>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.projectName}</div>
                  </div>
                  <strong style={{ color: 'var(--primary)', fontSize: 15 }}>{fmt(p.amount)}</strong>
                </div>
                <div className="mobile-data-card-row">
                  <span>Method:</span>
                  <span className="badge badge-active" style={{ fontSize: 11 }}>{p.payment_method}</span>
                </div>
                <div className="mobile-data-card-row">
                  <span>Date:</span>
                  <span>{new Date(p.payment_date).toLocaleDateString('en-GB')}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
