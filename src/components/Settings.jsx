import React, { useState } from 'react'
import {
  Mail,
  Phone,
  Shield,
  Building,
  MapPin,
  Moon,
  Sun,
  LogOut,
  CheckCircle2,
  FileText,
  Printer,
  Sparkles,
  Ruler,
  Calculator,
  Check,
  User,
  Settings2,
  BarChart3,
  Plus,
  Trash2,
  Tag,
  TrendingDown,
  Info,
  Download,
  Palette,
} from 'lucide-react'
import logoSvg from '../assets/logo.svg'
import avatarImg from '../assets/avatar.jpg'
import {
  getStoredRatePerSqft,
  setStoredRatePerSqft,
  getStoredTiers,
  setStoredTiers,
  calculateTieredPrice,
} from '../utils/pricing'
import { printReceiptPDF, generateReceiptPDF } from '../utils/receiptGenerator'

// ─── TABS ─────────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'profile',  label: 'Profile Customization',  icon: User },
  { id: 'settings', label: 'Settings Customization', icon: Settings2 },
  { id: 'metrics',  label: 'Metrics Customization',  icon: BarChart3 },
]

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function fmtRs(n) {
  return 'Rs. ' + Number(n || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })
}

function uid() {
  return 't' + Math.random().toString(36).slice(2, 8)
}

// ─── COMPONENT ────────────────────────────────────────────────────────────────
export default function Settings({
  user,
  onLogout,
  theme,
  onToggleTheme,
  colorTheme = 'green',
  onChangeColorTheme,
  onNavigate,
}) {
  const [activeTab, setActiveTab] = useState('profile')

  // Color theme notification
  const [colorThemeSavedMsg, setColorThemeSavedMsg] = useState('')

  const handleSelectColorTheme = (t) => {
    if (onChangeColorTheme) onChangeColorTheme(t)
    setColorThemeSavedMsg(
      t === 'black'
        ? '✓ Black Theme activated — Sidebar and accents set to pure monochrome luxury'
        : '✓ Green Theme activated — Signature Obsidian Emerald restored'
    )
    setTimeout(() => setColorThemeSavedMsg(''), 3500)
  }

  // Profile tab state
  const [copied, setCopied] = useState(false)

  // Settings tab state
  const [rateSavedMsg, setRateSavedMsg] = useState('')

  // Metrics tab state  — base rate
  const [ratePerSqft, setRatePerSqft]   = useState(() => getStoredRatePerSqft())
  const [rateInput,   setRateInput]     = useState(() => String(getStoredRatePerSqft()))
  const [testSqft,    setTestSqft]      = useState('2000')

  // Metrics tab state — tiered discount tiers
  const [tiers, setTiers] = useState(() => getStoredTiers())
  const [tierSavedMsg, setTierSavedMsg] = useState('')
  // Editing buffer: { id, minSqft, ratePerSqft, label }
  const [editTiers, setEditTiers] = useState(() =>
    getStoredTiers().map(t => ({ ...t }))
  )

  // Testing Print Feature state
  const [testClient, setTestClient] = useState('Isanka Thiwanka (Sample Client)')
  const [testProject, setTestProject] = useState('Modern 2-Storey Luxury Residence')
  const [testAmount, setTestAmount] = useState('75000')
  const [testPrintMsg, setTestPrintMsg] = useState('')

  const username    = user?.username  || 'isanka.t'
  const displayName = user?.fullName  || (user?.username === 'isanka.t' ? 'Isanka Thiwanka' : user?.username || 'Admin User')

  const getTestReceiptPayload = () => ({
    receiptNo: 'TEST-RCP-' + Math.floor(100000 + Math.random() * 900000),
    clientName: testClient || 'Isanka Thiwanka (Sample Client)',
    clientPhone: '0779962051',
    clientEmail: 'inquiries@dreamscapedesigns.lk',
    projectName: testProject || 'Modern 2-Storey Luxury Residence',
    projectType: `Architectural House Planning (${Number(testSqft || 2500).toLocaleString()} sq.ft)`,
    amountPaid: parseFloat(testAmount) || 75000,
    totalAmount: ((parseFloat(testSqft) || 2500) * ratePerSqft) || 375000,
    totalPaid: (parseFloat(testAmount) || 75000) * 2,
    remainingAmount: Math.max(0, (((parseFloat(testSqft) || 2500) * ratePerSqft) || 375000) - (parseFloat(testAmount) || 75000) * 2),
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'Bank Transfer (Commercial Bank)',
    referenceNumber: 'TXN-TEST-998',
    notes: 'Official Testing Document — Verifies architectural arches logo rendering, LKR currency standard, and agency layout.',
  })

  const handleTestPrint = () => {
    try {
      const payload = getTestReceiptPayload()
      printReceiptPDF(payload)
      setTestPrintMsg('✓ Test document generated with official logo! Print dialog opened.')
      setTimeout(() => setTestPrintMsg(''), 4500)
    } catch (err) {
      console.error('Test print error:', err)
      setTestPrintMsg('⚠ Failed to trigger print dialog: ' + err.message)
      setTimeout(() => setTestPrintMsg(''), 4500)
    }
  }

  const handleTestDownload = () => {
    try {
      const payload = getTestReceiptPayload()
      generateReceiptPDF(payload)
      setTestPrintMsg('✓ Test PDF downloaded successfully! Check your downloads folder.')
      setTimeout(() => setTestPrintMsg(''), 4500)
    } catch (err) {
      console.error('Test download error:', err)
      setTestPrintMsg('⚠ Failed to download test PDF: ' + err.message)
      setTimeout(() => setTestPrintMsg(''), 4500)
    }
  }

  // ── handlers ────────────────────────────────────────────────────────────────
  const handleCopyPhone = () => {
    navigator.clipboard?.writeText('0779962051')
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSaveRate = (e) => {
    if (e) e.preventDefault()
    const num = parseFloat(rateInput)
    if (!isNaN(num) && num > 0) {
      setStoredRatePerSqft(num)
      setRatePerSqft(num)
      setRateSavedMsg(`Base rate updated to Rs. ${num.toLocaleString('en-LK', { minimumFractionDigits: 2 })} / sq. ft.`)
      setTimeout(() => setRateSavedMsg(''), 3500)
    }
  }

  const handlePresetSelect = (preset) => {
    setRateInput(String(preset))
    setStoredRatePerSqft(preset)
    setRatePerSqft(preset)
    setRateSavedMsg(`Rate updated to Rs. ${preset.toFixed(2)} / sq. ft.`)
    setTimeout(() => setRateSavedMsg(''), 3500)
  }

  // Tier editing
  const handleTierChange = (id, field, val) => {
    setEditTiers(prev => prev.map(t => t.id === id ? { ...t, [field]: val } : t))
  }

  const handleAddTier = () => {
    const lastMin = editTiers.length > 0
      ? Math.max(...editTiers.map(t => Number(t.minSqft) || 0)) + 500
      : 2500
    setEditTiers(prev => [...prev, {
      id: uid(),
      minSqft: lastMin,
      ratePerSqft: Math.max(50, ratePerSqft - 20 * (editTiers.length + 1)),
      label: `Tier ${prev.length + 1} (${lastMin}+)`,
    }])
  }

  const handleRemoveTier = (id) => {
    setEditTiers(prev => prev.filter(t => t.id !== id))
  }

  const handleSaveTiers = (e) => {
    if (e) e.preventDefault()
    // Validate
    for (const t of editTiers) {
      if (!Number(t.minSqft) || Number(t.minSqft) <= 0) {
        setTierSavedMsg('⚠ Each tier must have a valid minimum sq.ft.')
        setTimeout(() => setTierSavedMsg(''), 3000)
        return
      }
      if (!Number(t.ratePerSqft) || Number(t.ratePerSqft) <= 0) {
        setTierSavedMsg('⚠ Each tier must have a valid rate per sq.ft.')
        setTimeout(() => setTierSavedMsg(''), 3000)
        return
      }
    }
    const saved = editTiers.map(t => ({
      ...t,
      minSqft:     Number(t.minSqft),
      ratePerSqft: Number(t.ratePerSqft),
    })).sort((a, b) => a.minSqft - b.minSqft)
    setStoredTiers(saved)
    setTiers(saved)
    setEditTiers(saved.map(t => ({ ...t })))
    setTierSavedMsg('Discount tiers saved successfully!')
    setTimeout(() => setTierSavedMsg(''), 3500)
  }

  // Live preview calculation
  const sqftNum = parseFloat(testSqft) || 0
  const preview = calculateTieredPrice(sqftNum, parseFloat(rateInput) || ratePerSqft, tiers)

  // ── render ───────────────────────────────────────────────────────────────────
  return (
    <div className="settings-page-container">
      {/* Page Header */}
      <div className="settings-header">
        <div>
          <h1 className="settings-title">Studio Settings</h1>
          <p className="settings-sub">Manage administrator profile, agency branding &amp; system preferences</p>
        </div>
      </div>

      {/* TAB BAR */}
      <div className="settings-tabs-bar">
        {TABS.map(tab => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              className={`settings-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* ══════════════════════════════════════════════════════════════
          TAB 1 — PROFILE CUSTOMIZATION
      ══════════════════════════════════════════════════════════════ */}
      {activeTab === 'profile' && (
        <div className="settings-grid">
          {/* Profile Hero Card */}
          <div className="settings-card profile-hero-card" style={{ gridColumn: '1 / -1' }}>
            <div className="profile-hero-top">
              <div className="profile-avatar-large">
                <img
                  src={avatarImg}
                  alt={displayName}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                />
                <span className="profile-status-dot" title="Active Administrator" />
              </div>
              <div className="profile-hero-info">
                <div className="profile-hero-name-row">
                  <h2>{displayName}</h2>
                  <span className="profile-badge-pill">
                    <Shield size={12} /> Lead Architect
                  </span>
                </div>
                <p className="profile-hero-handle">@{username} · Dreamscape Administrator</p>
                <div className="profile-live-tag">
                  <span className="live-dot-pulse" />
                  <span>Live Supabase Cloud Sync</span>
                </div>
              </div>
            </div>

            <div className="profile-details-grid">
              <div className="profile-detail-item">
                <div className="profile-detail-icon"><Mail size={16} color="#059669" /></div>
                <div className="profile-detail-text">
                  <label>Official Email</label>
                  <span>inquiries@dreamscapedesigns.lk</span>
                </div>
              </div>

              <div className="profile-detail-item" onClick={handleCopyPhone} style={{ cursor: 'pointer' }} title="Click to copy">
                <div className="profile-detail-icon"><Phone size={16} color="#059669" /></div>
                <div className="profile-detail-text">
                  <label>Studio Hotline {copied && <strong style={{ color: '#059669' }}>· Copied!</strong>}</label>
                  <span>0779962051</span>
                </div>
              </div>

              <div className="profile-detail-item">
                <div className="profile-detail-icon"><Building size={16} color="#059669" /></div>
                <div className="profile-detail-text">
                  <label>Primary Office</label>
                  <span>252/2 Kanduboda, Bamunakotuwa</span>
                </div>
              </div>

              <div className="profile-detail-item">
                <div className="profile-detail-icon"><MapPin size={16} color="#059669" /></div>
                <div className="profile-detail-text">
                  <label>Operating Region</label>
                  <span>Kurunegala, North Western Province, Sri Lanka</span>
                </div>
              </div>
            </div>
          </div>

          {/* Agency Branding & Testing Print Feature */}
          <div className="settings-card" style={{ gridColumn: '1 / -1' }}>
            <div className="settings-card-header">
              <div className="settings-card-icon-sq"><Printer size={18} color="#059669" /></div>
              <div>
                <h3>Agency Branding &amp; PDF Receipt Print Testing</h3>
                <p>Test official PDF document generation with embedded architectural arches logo</p>
              </div>
            </div>

            {testPrintMsg && (
              <div className={`settings-save-toast ${testPrintMsg.startsWith('⚠') ? 'warn' : ''}`}>
                <CheckCircle2 size={16} />
                <span>{testPrintMsg}</span>
              </div>
            )}

            <div className="pdf-preview-snippet">
              <div className="pdf-preview-header">
                <div className="pdf-logo-box">
                  <img src={logoSvg} alt="Logo" style={{ width: 24, height: 24, objectFit: 'contain' }} />
                </div>
                <div>
                  <strong style={{ fontSize: 13, letterSpacing: 0.5, color: '#f8fafc' }}>DREAMSCAPE</strong>
                  <span style={{ display: 'block', fontSize: 9, color: '#059669', fontWeight: 700 }}>HOUSE DESIGN &amp; PLANNING AGENCY</span>
                  <span style={{ display: 'block', fontSize: 8, color: '#94a3b8' }}>252/2 Kanduboda, Bamunakotuwa | Tel: 0779962051</span>
                </div>
              </div>
              <div className="pdf-preview-status">
                <CheckCircle2 size={13} color="#059669" />
                <span>Official Arch Logo &amp; LKR Currency formatting active</span>
              </div>
            </div>

            {/* Test Print Configuration & Action Sandbox */}
            <div className="test-print-sandbox">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                <Sparkles size={14} color="#059669" />
                <strong style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>Testing Print Sandbox</strong>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>— Verify PDF logo and layout live</span>
              </div>

              <div className="test-print-inputs-grid">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4, display: 'block' }}>Sample Customer:</label>
                  <input
                    type="text"
                    value={testClient}
                    onChange={(e) => setTestClient(e.target.value)}
                    placeholder="e.g. Isanka Thiwanka"
                    style={{ width: '100%', fontSize: 13 }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4, display: 'block' }}>Sample Project:</label>
                  <input
                    type="text"
                    value={testProject}
                    onChange={(e) => setTestProject(e.target.value)}
                    placeholder="e.g. Luxury 2-Storey Villa"
                    style={{ width: '100%', fontSize: 13 }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4, display: 'block' }}>Test Payment (Rs.):</label>
                  <input
                    type="number"
                    value={testAmount}
                    onChange={(e) => setTestAmount(e.target.value)}
                    placeholder="75000"
                    style={{ width: '100%', fontSize: 13 }}
                  />
                </div>
              </div>

              <div className="test-print-buttons-row">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleTestPrint}
                  title="Open browser print dialog with official logo on PDF"
                  style={{ gap: 6 }}
                >
                  <Printer size={15} />
                  <span>Print Test Document</span>
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handleTestDownload}
                  title="Download test PDF file directly"
                  style={{ gap: 6 }}
                >
                  <Download size={15} />
                  <span>Download Test PDF</span>
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => onNavigate('payments')}
                  style={{ gap: 6, marginLeft: 'auto' }}
                >
                  <FileText size={15} />
                  <span>Payments Ledger</span>
                </button>
              </div>
            </div>
          </div>

          {/* Sign Out */}
          <div className="settings-card danger-card">
            <div className="settings-card-header">
              <div className="settings-card-icon-sq danger"><LogOut size={18} color="#f43f5e" /></div>
              <div>
                <h3 style={{ color: '#f43f5e' }}>Account Session</h3>
                <p>End your administrative session on this device</p>
              </div>
            </div>
            <p style={{ fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: 16 }}>
              Signing out will clear your local administrative access. You can log back in at any time with your credentials.
            </p>
            <button
              className="btn btn-danger"
              style={{ width: '100%', justifyContent: 'center', padding: '12px 18px', fontSize: 14 }}
              onClick={() => { if (window.confirm('Are you sure you want to sign out from Dreamscape MS?')) onLogout() }}
            >
              <LogOut size={16} />
              <span>Sign Out of Dreamscape MS</span>
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          TAB 2 — SETTINGS CUSTOMIZATION
      ══════════════════════════════════════════════════════════════ */}
      {activeTab === 'settings' && (
        <div className="settings-grid">
          {/* Display & Theme */}
          <div className="settings-card" style={{ gridColumn: '1 / -1' }}>
            <div className="settings-card-header">
              <div className="settings-card-icon-sq"><Sparkles size={18} color="#059669" /></div>
              <div>
                <h3>Display &amp; Theme</h3>
                <p>Customize the visual interface mode</p>
              </div>
            </div>

            <div className="theme-toggle-row">
              <div>
                <strong>Interface Appearance</strong>
                <span style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)' }}>
                  {theme === 'dark' ? 'Obsidian Dark with Glass Blur' : 'AeuxGlobal Crisp Light Canvas'}
                </span>
              </div>
              <button className="btn btn-outline" onClick={onToggleTheme} style={{ minWidth: 120, justifyContent: 'center' }}>
                {theme === 'dark'
                  ? <><Sun size={15} color="#eab308" /><span>Light Mode</span></>
                  : <><Moon size={15} color="#38bdf8" /><span>Dark Mode</span></>
                }
              </button>
            </div>

            <div className="preference-item-row" style={{ marginTop: 16 }}>
              <div>
                <strong>Currency Standard</strong>
                <span style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)' }}>
                  LKR (Rs.) · Sri Lankan Rupee with 2 decimal precision
                </span>
              </div>
              <span className="pref-tag">LKR (Rs.)</span>
            </div>

            <div className="preference-item-row" style={{ marginTop: 16 }}>
              <div>
                <strong>Active Theme Mode</strong>
                <span style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)' }}>
                  {colorTheme === 'black' ? 'Pure Pitch Black (Monochrome Sidebar)' : 'Emerald Green (Obsidian Emerald)'}
                </span>
              </div>
              <span className="pref-tag" style={{ textTransform: 'capitalize' }}>
                {colorTheme} Theme
              </span>
            </div>
          </div>

          {/* Studio Brand Theme Customizer (Green vs Black) */}
          <div className="settings-card" style={{ gridColumn: '1 / -1' }}>
            <div className="settings-card-header">
              <div className="settings-card-icon-sq"><Palette size={18} color="var(--primary)" /></div>
              <div>
                <h3>Studio Brand Theme</h3>
                <p>Customize the studio aesthetic: Green (current signature) or Black theme (changes sidebar to pure pitch-black)</p>
              </div>
            </div>

            {colorThemeSavedMsg && (
              <div className="save-toast-banner" style={{ marginBottom: 16 }}>
                <CheckCircle2 size={16} />
                <span>{colorThemeSavedMsg}</span>
              </div>
            )}

            <div className="theme-selector-grid">
              {/* Option 1: Green Theme */}
              <div
                className={`theme-choice-card ${colorTheme === 'green' ? 'active' : ''}`}
                onClick={() => handleSelectColorTheme('green')}
                role="button"
                tabIndex={0}
              >
                <div className="theme-choice-header">
                  <div className="theme-choice-title">
                    <span className="theme-choice-indicator" style={{ background: '#059669', boxShadow: '0 0 10px rgba(5, 150, 105, 0.5)' }} />
                    <div>
                      <h4>Emerald Green Theme</h4>
                      <span className="theme-choice-sub">Current Signature Brand</span>
                    </div>
                  </div>
                  {colorTheme === 'green' ? (
                    <span className="theme-badge-active"><Check size={13} /> Active</span>
                  ) : (
                    <span className="theme-badge-select">Select</span>
                  )}
                </div>
                <p className="theme-choice-desc">
                  Signature architectural aesthetic with emerald glowing accents, obsidian dark canvas, and emerald sidebar aura.
                </p>
                <div className="theme-preview-bars">
                  <div className="theme-preview-sidebar" style={{ background: 'linear-gradient(180deg, #0d1f18 0%, #07120e 100%)', borderColor: 'rgba(5, 150, 105, 0.4)' }}>
                    <div style={{ width: 14, height: 4, background: '#059669', borderRadius: 2 }} />
                    <div style={{ width: 22, height: 3, background: 'rgba(255,255,255,0.4)', borderRadius: 2 }} />
                  </div>
                  <div className="theme-preview-content" style={{ background: '#0a0d12' }}>
                    <div className="theme-preview-chip" style={{ background: '#059669', color: '#fff' }}>Emerald Accent</div>
                    <div className="theme-preview-chip" style={{ background: 'rgba(5, 150, 105, 0.15)', color: '#10b981' }}>Live Sync</div>
                  </div>
                </div>
              </div>

              {/* Option 2: Black Theme */}
              <div
                className={`theme-choice-card ${colorTheme === 'black' ? 'active' : ''}`}
                onClick={() => handleSelectColorTheme('black')}
                role="button"
                tabIndex={0}
              >
                <div className="theme-choice-header">
                  <div className="theme-choice-title">
                    <span className="theme-choice-indicator" style={{ background: '#000000', border: '1px solid #71717a', boxShadow: '0 0 10px rgba(255, 255, 255, 0.2)' }} />
                    <div>
                      <h4>Black Theme</h4>
                      <span className="theme-choice-sub">Stealth Pure Black Sidebar</span>
                    </div>
                  </div>
                  {colorTheme === 'black' ? (
                    <span className="theme-badge-active"><Check size={13} /> Active</span>
                  ) : (
                    <span className="theme-badge-select">Select</span>
                  )}
                </div>
                <p className="theme-choice-desc">
                  Pitch-black sidebar with crisp silver borders, monochrome dark contrast, and silver metallic highlights.
                </p>
                <div className="theme-preview-bars">
                  <div className="theme-preview-sidebar" style={{ background: '#000000', borderColor: 'rgba(255, 255, 255, 0.3)' }}>
                    <div style={{ width: 14, height: 4, background: '#ffffff', borderRadius: 2 }} />
                    <div style={{ width: 22, height: 3, background: 'rgba(255,255,255,0.4)', borderRadius: 2 }} />
                  </div>
                  <div className="theme-preview-content" style={{ background: '#080808' }}>
                    <div className="theme-preview-chip" style={{ background: '#18181b', color: '#fafafa', border: '1px solid rgba(255,255,255,0.2)' }}>Pure Black</div>
                    <div className="theme-preview-chip" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#e4e4e7' }}>Silver White</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Agency Branding & Print Testing */}
          <div className="settings-card">
            <div className="settings-card-header">
              <div className="settings-card-icon-sq"><Printer size={18} color="#059669" /></div>
              <div>
                <h3>Agency Branding &amp; Print Testing</h3>
                <p>Test official PDF document generation with embedded logo</p>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', gap: 6 }} onClick={handleTestPrint}>
                <Printer size={15} />
                <span>Print Test Receipt</span>
              </button>
              <button className="btn btn-outline" style={{ width: '100%', justifyContent: 'center', gap: 6 }} onClick={handleTestDownload}>
                <Download size={15} />
                <span>Download Sample PDF</span>
              </button>
            </div>
          </div>

          {/* Sign Out compact */}
          <div className="settings-card danger-card">
            <div className="settings-card-header">
              <div className="settings-card-icon-sq danger"><LogOut size={18} color="#f43f5e" /></div>
              <div>
                <h3 style={{ color: '#f43f5e' }}>Account Session</h3>
                <p>End your administrative session on this device</p>
              </div>
            </div>
            <button
              className="btn btn-danger"
              style={{ width: '100%', justifyContent: 'center', padding: '12px 18px' }}
              onClick={() => { if (window.confirm('Sign out from Dreamscape MS?')) onLogout() }}
            >
              <LogOut size={16} />
              <span>Sign Out of Dreamscape MS</span>
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          TAB 3 — METRICS CUSTOMIZATION  (Pricing & Discount Tiers)
      ══════════════════════════════════════════════════════════════ */}
      {activeTab === 'metrics' && (
        <div className="settings-grid">

          {/* ── Base Rate Card ── */}
          <div className="settings-card pricing-settings-card" style={{ gridColumn: '1 / -1' }}>
            <div className="settings-card-header">
              <div className="settings-card-icon-sq"><Ruler size={18} color="#059669" /></div>
              <div>
                <h3>House Plan Pricing — Base Rate</h3>
                <p>Standard rate per sq. ft. applied for plans below any tier threshold</p>
              </div>
            </div>

            {/* Current rate hero */}
            <div className="pricing-rate-hero">
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Current Studio Base Rate
                </span>
                <div className="pricing-rate-val">
                  <strong>Rs. {Number(ratePerSqft).toLocaleString('en-LK', { minimumFractionDigits: 2 })}</strong>
                  <span>/ sq. ft.</span>
                </div>
              </div>
              <span className="pref-tag">Active Studio Standard</span>
            </div>

            {rateSavedMsg && (
              <div className="settings-save-toast">
                <CheckCircle2 size={16} />
                <span>{rateSavedMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveRate}>
              <div className="form-group" style={{ marginBottom: 10 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', display: 'block', marginBottom: 6 }}>
                  Change Base Rate per Square Foot (Rs.)
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 13, fontWeight: 600 }}>Rs.</span>
                    <input
                      type="number" min="1" step="0.5"
                      value={rateInput}
                      onChange={e => setRateInput(e.target.value)}
                      placeholder="e.g. 150.00"
                      style={{ paddingLeft: 42, width: '100%' }}
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ padding: '0 18px', minWidth: 100 }}>
                    <Check size={16} /><span>Save Rate</span>
                  </button>
                </div>
              </div>

              {/* Quick Presets */}
              <div style={{ marginTop: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Quick Presets:</span>
                <div className="pricing-preset-pills">
                  {[50, 100, 150, 200, 250, 300].map(preset => (
                    <button
                      key={preset}
                      type="button"
                      className={`pricing-preset-chip ${Number(rateInput) === preset ? 'active' : ''}`}
                      onClick={() => handlePresetSelect(preset)}
                    >
                      Rs. {preset}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          </div>

          {/* ── Discount Tier Table Card ── */}
          <div className="settings-card" style={{ gridColumn: '1 / -1' }}>
            <div className="settings-card-header">
              <div className="settings-card-icon-sq"><TrendingDown size={18} color="#059669" /></div>
              <div>
                <h3>Tiered Discount Rates</h3>
                <p>Apply lower rates automatically when plan area exceeds a threshold</p>
              </div>
            </div>

            {/* Info banner */}
            <div className="tier-info-banner">
              <Info size={14} />
              <span>
                Tiers are matched by plan area — the highest qualifying threshold wins.
                Base rate ({fmtRs(ratePerSqft)}/sq.ft) applies when no tier matches.
              </span>
            </div>

            {tierSavedMsg && (
              <div className={`settings-save-toast ${tierSavedMsg.startsWith('⚠') ? 'warn' : ''}`}>
                <CheckCircle2 size={16} />
                <span>{tierSavedMsg}</span>
              </div>
            )}

            {/* Tier table */}
            <form onSubmit={handleSaveTiers}>
              <div className="tier-table-wrap">
                <table className="tier-table">
                  <thead>
                    <tr>
                      <th><Tag size={12} /> Label</th>
                      <th><Ruler size={12} /> Min. Area (sq.ft)</th>
                      <th><Calculator size={12} /> Rate / sq.ft (Rs.)</th>
                      <th>Discount</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Base row (read-only) */}
                    <tr className="tier-row-base">
                      <td><span className="tier-badge base">Standard</span></td>
                      <td><span className="tier-muted">0 — {editTiers.length > 0 ? (Math.min(...editTiers.map(t => Number(t.minSqft))) - 1).toLocaleString() : '∞'} sq.ft</span></td>
                      <td><span className="tier-rate-val">{fmtRs(ratePerSqft)}</span></td>
                      <td><span className="pref-tag">Base</span></td>
                      <td></td>
                    </tr>

                    {/* Editable tier rows */}
                    {editTiers
                      .slice()
                      .sort((a, b) => Number(a.minSqft) - Number(b.minSqft))
                      .map((tier, idx) => {
                        const disc = ratePerSqft > 0
                          ? (((ratePerSqft - Number(tier.ratePerSqft)) / ratePerSqft) * 100).toFixed(1)
                          : '0.0'
                        const isNeg = Number(tier.ratePerSqft) >= ratePerSqft
                        return (
                          <tr key={tier.id} className="tier-row-edit">
                            <td>
                              <input
                                className="tier-input"
                                value={tier.label}
                                onChange={e => handleTierChange(tier.id, 'label', e.target.value)}
                                placeholder="e.g. Large Plan (2500+)"
                              />
                            </td>
                            <td>
                              <div className="tier-input-prefix-wrap">
                                <span className="tier-input-prefix">≥</span>
                                <input
                                  className="tier-input"
                                  type="number" min="1" step="50"
                                  value={tier.minSqft}
                                  onChange={e => handleTierChange(tier.id, 'minSqft', e.target.value)}
                                  placeholder="2500"
                                />
                              </div>
                            </td>
                            <td>
                              <div className="tier-input-prefix-wrap">
                                <span className="tier-input-prefix">Rs.</span>
                                <input
                                  className="tier-input"
                                  type="number" min="1" step="0.5"
                                  value={tier.ratePerSqft}
                                  onChange={e => handleTierChange(tier.id, 'ratePerSqft', e.target.value)}
                                  placeholder="130"
                                />
                              </div>
                            </td>
                            <td>
                              <span className={`tier-discount-badge ${isNeg ? 'neutral' : 'active'}`}>
                                {isNeg ? '—' : `−${disc}%`}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="tier-delete-btn"
                                onClick={() => handleRemoveTier(tier.id)}
                                title="Remove tier"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                  </tbody>
                </table>
              </div>

              {/* Add tier + Save row */}
              <div style={{ display: 'flex', gap: 10, marginTop: 14, alignItems: 'center' }}>
                <button type="button" className="btn btn-outline" onClick={handleAddTier} style={{ gap: 6 }}>
                  <Plus size={15} /><span>Add Tier</span>
                </button>
                <button type="submit" className="btn btn-primary" style={{ marginLeft: 'auto', padding: '0 24px' }}>
                  <Check size={16} /><span>Save All Tiers</span>
                </button>
              </div>
            </form>
          </div>

          {/* ── Live Interactive Estimation Preview ── */}
          <div className="settings-card" style={{ gridColumn: '1 / -1' }}>
            <div className="settings-card-header">
              <div className="settings-card-icon-sq"><Calculator size={18} color="#059669" /></div>
              <div>
                <h3>Interactive Estimation Preview</h3>
                <p>Live cost preview with tiered rate applied automatically</p>
              </div>
            </div>

            <div className="pricing-calc-box" style={{ marginTop: 0 }}>
              <div className="pricing-calc-input-row">
                <span style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 500 }}>Sample Plan Area:</span>
                <div className="pricing-sqft-input-wrap">
                  <input
                    type="number" min="100" step="50"
                    value={testSqft}
                    onChange={e => setTestSqft(e.target.value)}
                  />
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>sq. ft.</span>
                </div>
              </div>

              <div className="pricing-calc-result-badge">
                <div className="pricing-calc-math-line">
                  <span>{Number(testSqft || 0).toLocaleString()} sq. ft.</span>
                  <span>×</span>
                  <span>{fmtRs(preview.rate)} / sq.ft</span>
                  {preview.isTiered && (
                    <span className="tier-applied-pill">{preview.tierLabel}</span>
                  )}
                </div>
                <div className="pricing-calc-total-line">
                  <span>Calculated Total:</span>
                  <strong>{fmtRs(preview.total)}</strong>
                </div>
                {preview.isTiered && preview.savings > 0 && (
                  <div className="tier-savings-line">
                    <TrendingDown size={13} />
                    <span>Client saves {fmtRs(preview.savings)} vs. standard rate</span>
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  )
}
