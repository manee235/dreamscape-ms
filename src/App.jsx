import { useState, useEffect } from 'react'
import './index.css'
import avatarImg from './assets/avatar.jpg'
import Login from './components/Login'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import Clients from './components/Clients'
import Projects from './components/Projects'
import Payments from './components/Payments'
import Analytics from './components/Analytics'
import Settings from './components/Settings'
import InstallPrompt from './components/InstallPrompt'
import CustomerLookupModal from './components/CustomerLookupModal'
import ErrorBoundary from './components/ErrorBoundary'
import {
  Menu,
  Plus,
  Sun,
  Moon,
  RefreshCw,
  FolderOpen,
  Users,
  Phone,
  Home,
} from 'lucide-react'

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  clients: 'Customers',
  projects: 'Projects',
  payments: 'Payments',
  analytics: 'Analytics & Financial Reports',
  settings: 'Studio Settings',
}

function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem('dms_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  const [page, setPage] = useState('dashboard')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  // Customer Mobile Lookup Modal
  const [customerLookupOpen, setCustomerLookupOpen] = useState(false)

  // Desktop Sidebar Collapsed State (persisted)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('dms_sidebar_collapsed') === 'true'
    } catch {
      return false
    }
  })

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('dms_sidebar_collapsed', String(next))
      } catch {}
      return next
    })
  }

  // Light / Dark Mode State
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('dms_theme') || 'dark'
  })

  // Color Theme State: 'green' (current) | 'black' (stealth monochrome with black sidebar)
  const [colorTheme, setColorTheme] = useState(() => {
    return localStorage.getItem('dms_color_theme') || 'green'
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('dms_theme', theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.setAttribute('data-color-theme', colorTheme)
    localStorage.setItem('dms_color_theme', colorTheme)
  }, [colorTheme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  const triggerFastRefresh = () => {
    setIsRefreshing(true)
    setRefreshKey((k) => k + 1)
    setTimeout(() => setIsRefreshing(false), 800)
  }

  const handleLogin = (u) => {
    setUser(u)
    sessionStorage.setItem('dms_user', JSON.stringify(u))
  }

  const handleLogout = () => {
    setUser(null)
    sessionStorage.removeItem('dms_user')
    setPage('dashboard')
    setMobileMenuOpen(false)
  }

  const navigateTo = (p) => {
    setPage(p)
    setMobileMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (!user) {
    return (
      <>
        <InstallPrompt />
        <Login onLogin={handleLogin} />
      </>
    )
  }

  const renderPage = () => {
    switch (page) {
      case 'dashboard':
        return (
          <Dashboard
            key={refreshKey}
            onNavigate={navigateTo}
            onOpenCustomerLookup={() => setCustomerLookupOpen(true)}
            user={user}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
          />
        )
      case 'clients':
        return <Clients key={refreshKey} />
      case 'projects':
        return <Projects key={refreshKey} onNavigate={navigateTo} />
      case 'payments':
        return <Payments key={refreshKey} />
      case 'analytics':
        return <Analytics key={refreshKey} onNavigate={navigateTo} />
      case 'settings':
        return (
          <Settings
            key={refreshKey}
            user={user}
            onLogout={handleLogout}
            theme={theme}
            onToggleTheme={toggleTheme}
            colorTheme={colorTheme}
            onChangeColorTheme={setColorTheme}
            onNavigate={navigateTo}
          />
        )
      default:
        return (
          <Dashboard
            key={refreshKey}
            onNavigate={navigateTo}
            onOpenCustomerLookup={() => setCustomerLookupOpen(true)}
            user={user}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
          />
        )
    }
  }

  return (
    <div className={`app-layout ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      {/* Mobile Drawer Backdrop */}
      <div
        className={`mobile-drawer-backdrop ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* Sidebar with mobile drawer toggle & desktop collapse */}
      <Sidebar
        activePage={page}
        onNavigate={navigateTo}
        user={user}
        onLogout={handleLogout}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapse}
        onOpenCustomerLookup={() => setCustomerLookupOpen(true)}
      />

      <main className={`main-content ${page === 'dashboard' ? 'mobile-dashboard-page' : ''}`}>
        {/* PWA Install Notification Prompt */}
        <InstallPrompt />

        {/* Customer Mobile Number Lookup Modal */}
        <CustomerLookupModal
          isOpen={customerLookupOpen}
          onClose={() => setCustomerLookupOpen(false)}
          onMarkPayment={() => navigateTo('payments')}
        />

        {/* Clean, Mobile-Optimized Top Bar */}
        <header className={`top-bar ${page === 'dashboard' ? 'mobile-top-bar-hidden' : ''}`}>
          <div className="top-bar-left">
            {/* Mobile Hamburger Drawer Trigger */}
            <button
              className="menu-toggle-btn mobile-only-btn"
              onClick={() => setMobileMenuOpen(true)}
              title="Open Navigation"
            >
              <Menu size={22} />
            </button>

            {/* Desktop Collapse / Expand Toggle Button in Topbar */}
            <button
              className="sidebar-collapse-btn desktop-only-btn"
              onClick={toggleSidebarCollapse}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              style={{ marginRight: 8 }}
            >
              <Menu size={19} />
            </button>
            <h1 className="top-bar-title">{PAGE_TITLES[page] || 'Dashboard'}</h1>

            {/* Live Realtime Sync Status Indicator */}
            <div className="live-sync-indicator" title="Connected to Supabase Realtime for instant updates">
              <span className="pulse-dot" />
              <span className="live-sync-text">Live Sync</span>
            </div>
          </div>

          <div className="top-bar-center">
            <div
              className="top-search-box"
              style={{ cursor: 'pointer' }}
              onClick={() => setCustomerLookupOpen(true)}
            >
              <Phone size={15} color="var(--primary)" />
              <input
                type="text"
                placeholder="Search customer by mobile number..."
                readOnly
                style={{ cursor: 'pointer' }}
              />
            </div>
          </div>

          <div className="top-bar-right">
            {/* Mobile Lookup Button */}
            <button
              className="top-action-btn mobile-lookup-btn"
              title="Search Customer Mobile Number"
              onClick={() => setCustomerLookupOpen(true)}
            >
              <Phone size={15} color="var(--primary)" />
            </button>

            {/* Fast Manual Refresh (Desktop only, mobile has bottom bar & realtime) */}
            <button
              className="top-action-btn desktop-only-btn"
              title="Fast Data Refresh"
              onClick={triggerFastRefresh}
            >
              <RefreshCw
                size={16}
                className={isRefreshing ? 'refresh-spinning' : ''}
              />
            </button>

            {/* Light / Dark Mode Switcher */}
            <button
              className="top-action-btn"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun size={16} color="#f59e0b" /> : <Moon size={16} />}
            </button>

            {/* Quick Action: Mark Payment (Desktop only, mobile has floating center action) */}
            <button
              className="top-action-btn mint desktop-only-btn"
              title="Mark New Payment"
              onClick={() => navigateTo('payments')}
            >
              <Plus size={18} strokeWidth={2.5} />
            </button>

            {/* Admin Avatar Chip */}
            <div className="user-profile-chip" onClick={() => navigateTo('settings')} title="View Studio Settings & Profile">
              <div className="chip-avatar">
                <img
                  src={avatarImg}
                  alt={user?.username || 'Admin'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                />
              </div>
              <span className="user-profile-name">{user?.username || 'isanka.t'}</span>
            </div>
          </div>
        </header>

        <div className="page-content">
          <ErrorBoundary>
            {renderPage()}
          </ErrorBoundary>
        </div>

        {/* Floating Capsule Dock (Matching Reference UI - 4 Items without Search) */}
        <nav className="mobile-pill-navbar" aria-label="Mobile Navigation">
          {/* 1. Home / Dashboard */}
          <button
            className={`mobile-pill-item ${page === 'dashboard' && !customerLookupOpen ? 'active' : ''}`}
            onClick={() => {
              setCustomerLookupOpen(false)
              navigateTo('dashboard')
            }}
            title="Overview"
            aria-label="Overview"
          >
            <Home size={20} />
          </button>

          {/* 2. Projects */}
          <button
            className={`mobile-pill-item ${page === 'projects' && !customerLookupOpen ? 'active' : ''}`}
            onClick={() => {
              setCustomerLookupOpen(false)
              navigateTo('projects')
            }}
            title="House Design Projects"
            aria-label="Projects"
          >
            <FolderOpen size={20} />
          </button>

          {/* 3. Center Quick Action (+) */}
          <button
            className={`mobile-pill-item center-plus ${page === 'payments' ? 'active' : ''}`}
            onClick={() => {
              setCustomerLookupOpen(false)
              navigateTo('payments')
            }}
            title="Mark Payment"
            aria-label="Mark Payment"
          >
            <Plus size={22} strokeWidth={2.8} />
          </button>

          {/* 4. Customers / Clients */}
          <button
            className={`mobile-pill-item ${page === 'clients' && !customerLookupOpen ? 'active' : ''}`}
            onClick={() => {
              setCustomerLookupOpen(false)
              navigateTo('clients')
            }}
            title="Customers"
            aria-label="Customers"
          >
            <Users size={20} />
          </button>
        </nav>
      </main>
    </div>
  )
}

export default App
