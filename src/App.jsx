import { useEffect, useMemo, useState } from 'react'
import './App.css'

const STORAGE_KEY = 'food-security-platform'

const defaultState = {
  activeView: 'overview',
  role: 'donor',
  user: null,
  donations: [
    {
      id: 1,
      title: 'Assorted Organic Vegetables',
      impact: 120,
      weight: '18.5 kg',
      status: 'pending',
    },
    {
      id: 2,
      title: 'Bakery Surplus & Bread',
      impact: 90,
      weight: '9.2 kg',
      status: 'approved',
    },
    {
      id: 3,
      title: 'Fresh Seasonal Fruits',
      impact: 140,
      weight: '10.8 kg',
      status: 'collected',
    },
  ],
  alerts: [
    {
      id: 1,
      title: 'Cold chain integration live at North Hub',
      category: 'Operations',
      ago: '2 hours ago',
    },
    {
      id: 2,
      title: 'New NGO onboarded: Central Community Kitchen',
      category: 'Partnership',
      ago: '5 hours ago',
    },
    {
      id: 3,
      title: 'Expiring donations flagged for review',
      category: 'System',
      ago: 'Today',
    },
  ],
  notificationPrefs: {
    email: true,
    push: true,
    digest: false,
    alerts: true,
  },
}

function usePersistentState() {
  const [state, setState] = useState(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY)
      if (stored) {
        return { ...defaultState, ...JSON.parse(stored) }
      }
    } catch (e) {
      // ignore parse errors and fall back to defaults
    }
    return defaultState
  })

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  return [state, setState]
}

function downloadFile(filename, content, mimeType) {
  try {
    const blob = new Blob([content], { type: mimeType })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  } catch {
    // best-effort download helper; failures are non-critical for the UI
  }
}

function App() {
  const [state, setState] = usePersistentState()
  const { activeView, role, donations, alerts, notificationPrefs, user } = state
  const [isLoginOpen, setIsLoginOpen] = useState(false)
  const [toast, setToast] = useState(null)

  const summary = useMemo(() => {
    const totalDonations = donations.length
    const totalMeals = donations.reduce((sum, d) => sum + d.impact, 0)
    const collected = donations.filter((d) => d.status === 'collected').length
    return {
      totalDonations,
      totalMeals,
      collected,
    }
  }, [donations])

  const handleAddDonation = (event) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const title = formData.get('title')?.toString().trim()
    const weight = formData.get('weight')?.toString().trim() || '—'
    const impact = Number(formData.get('impact') || 0)
    if (!title) return

    const newDonation = {
      id: Date.now(),
      title,
      weight,
      impact: Number.isFinite(impact) ? impact : 0,
      status: 'pending',
    }

    setState((prev) => ({
      ...prev,
      donations: [newDonation, ...prev.donations].slice(0, 9),
    }))

    event.currentTarget.reset()
  }

  const handleToggleNotification = (key) => {
    setState((prev) => ({
      ...prev,
      notificationPrefs: {
        ...prev.notificationPrefs,
        [key]: !prev.notificationPrefs[key],
      },
    }))
  }

  const setActiveView = (view) => {
    setState((prev) => ({ ...prev, activeView: view }))
  }

  const setRole = (nextRole) => {
    setState((prev) => ({ ...prev, role: nextRole }))
  }

  const handleLogin = (profile) => {
    setState((prev) => ({
      ...prev,
      user: profile,
    }))
    setIsLoginOpen(false)
    showToast(`Welcome back, ${profile.name.split(' ')[0]}!`)
  }

  const handleLogout = () => {
    setState((prev) => ({
      ...prev,
      user: null,
    }))
    showToast('You have been signed out.')
  }

  const showToast = (message) => {
    setToast(message)
    window.setTimeout(() => {
      setToast(null)
    }, 2800)
  }

  const handleExportDonationsCsv = () => {
    if (!donations.length) {
      showToast('No donations to export yet.')
      return
    }
    const header = ['Title', 'Weight', 'EstimatedMeals', 'Status']
    const rows = donations.map((d) => [
      d.title,
      d.weight,
      String(d.impact),
      d.status,
    ])
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n')
    downloadFile('donations.csv', csv, 'text/csv;charset=utf-8;')
    showToast('Donations CSV exported.')
  }

  const handleExportImpactReport = () => {
    const lines = [
      'FeedForward Impact Snapshot',
      `Total donations: ${summary.totalDonations}`,
      `Total meals served: ${summary.totalMeals}`,
      `Collected donations: ${summary.collected}`,
      '',
      'Headline metrics:',
      '- 1.3B tons wasted yearly',
      '- 8% of global greenhouse gases from food waste',
      '- $1T in annual economic loss',
    ]
    const content = lines.join('\n')
    downloadFile('impact-report.txt', content, 'text/plain;charset=utf-8;')
    showToast('Impact report exported.')
  }

  const handleGenerateInsightReport = () => {
    const lines = [
      'Performance Analytics Summary',
      `Recorded donations: ${donations.length}`,
      `Estimated meals over last series: ${summary.totalMeals}`,
      '',
      'Use this as a narrative outline for your presentation or documentation.',
    ]
    downloadFile(
      'analytics-summary.txt',
      lines.join('\n'),
      'text/plain;charset=utf-8;',
    )
    showToast('Analytics insight report generated.')
  }

  const handleRequestPickup = (itemTitle) => {
    showToast(`Pickup request recorded for “${itemTitle}”.`)
  }

  const handleViewAllNearby = () => {
    setActiveView('requests')
    showToast('Showing all nearby donations.')
  }

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand-mark">
          <div className="brand-logo">FH</div>
          <div>
            <div className="brand-text-main">FeedForward Hub</div>
            <div className="brand-text-sub">
              Turning surplus into shared meals
            </div>
          </div>
        </div>

        <nav className="nav-links">
          <button
            className={`nav-link ${activeView === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveView('overview')}
            type="button"
          >
            Problem
          </button>
          <button
            className={`nav-link ${activeView === 'donations' ? 'active' : ''}`}
            onClick={() => setActiveView('donations')}
            type="button"
          >
            Solutions
          </button>
          <button
            className={`nav-link ${
              activeView === 'requests' ? 'active' : ''
            }`}
            onClick={() => setActiveView('requests')}
            type="button"
          >
            Our Impact
          </button>
          <button
            className={`nav-link ${
              activeView === 'analytics' ? 'active' : ''
            }`}
            onClick={() => setActiveView('analytics')}
            type="button"
          >
            Community
          </button>
        </nav>

        <div className="nav-cta-group">
          {user ? (
            <>
              <div className="user-chip">
                <div className="user-avatar">
                  {user.name
                    .split(' ')
                    .map((part) => part[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="user-meta">
                  <span className="user-name">{user.name}</span>
                  <span className="user-role">Logged in as {formatRole(role)}</span>
                </div>
              </div>
              <button
                className="btn btn-ghost"
                type="button"
                onClick={handleLogout}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <button
                className="btn btn-ghost"
                type="button"
                onClick={() => setIsLoginOpen(true)}
              >
                Log in
              </button>
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => setActiveView('donations')}
              >
                Take Action
              </button>
            </>
          )}
        </div>
      </header>

      <main className="layout-main">
        <aside className="side-rail">
          <div className="side-section-label">Menu</div>
          <nav className="side-nav">
            <button
              type="button"
              className={`side-nav-item ${
                activeView === 'overview' ? 'active' : ''
              }`}
              onClick={() => setActiveView('overview')}
            >
              Overview
            </button>
            <button
              type="button"
              className={`side-nav-item ${
                activeView === 'donations' ? 'active' : ''
              }`}
              onClick={() => setActiveView('donations')}
            >
              Food Donations
              <span className="badge">{summary.totalDonations}</span>
            </button>
            <button
              type="button"
              className={`side-nav-item ${
                activeView === 'requests' ? 'active' : ''
              }`}
              onClick={() => setActiveView('requests')}
            >
              Requests
            </button>
            <button
              type="button"
              className={`side-nav-item ${
                activeView === 'analytics' ? 'active' : ''
              }`}
              onClick={() => setActiveView('analytics')}
            >
              Impact Analytics
            </button>
            <button
              type="button"
              className={`side-nav-item ${
                activeView === 'settings' ? 'active' : ''
              }`}
              onClick={() => setActiveView('settings')}
            >
              Account Settings
            </button>
          </nav>

          <div className="side-section-label">You are</div>
          <nav className="side-nav">
            <button
              type="button"
              className={`side-nav-item ${role === 'donor' ? 'active' : ''}`}
              onClick={() => setRole('donor')}
            >
              Food Donor
            </button>
            <button
              type="button"
              className={`side-nav-item ${role === 'ngo' ? 'active' : ''}`}
              onClick={() => setRole('ngo')}
            >
              Recipient Org
            </button>
            <button
              type="button"
              className={`side-nav-item ${role === 'admin' ? 'active' : ''}`}
              onClick={() => setRole('admin')}
            >
              Admin
            </button>
            <button
              type="button"
              className={`side-nav-item ${role === 'analyst' ? 'active' : ''}`}
              onClick={() => setRole('analyst')}
            >
              Data Analyst
            </button>
          </nav>

          <div className="side-footer">
            <div>
              <strong>Global Initiative 2026</strong>
            </div>
            <div>1.3B tons of food are wasted yearly. Every rescue counts.</div>
            <button
              type="button"
              className="side-footer-cta"
              onClick={() => setActiveView('analytics')}
            >
              <span className="badge-dot" />
              View live impact report
            </button>
          </div>
        </aside>

        <section className="main-content">
          <LandingHero summary={summary} role={role} />

          {activeView === 'overview' && (
            <OverviewSection
              summary={summary}
              alerts={alerts}
              role={role}
              onSelectRole={setRole}
              onExportImpact={handleExportImpactReport}
              onOpenLogin={() => setIsLoginOpen(true)}
            />
          )}
          {activeView === 'donations' && (
            <DonationsSection
              donations={donations}
              onAddDonation={handleAddDonation}
              onExportCsv={handleExportDonationsCsv}
            />
          )}
          {activeView === 'requests' && (
            <RequestsSection
              onRequestPickup={handleRequestPickup}
              onViewAllNearby={handleViewAllNearby}
            />
          )}
          {activeView === 'analytics' && (
            <AnalyticsSection
              donations={donations}
              onGenerateReport={handleGenerateInsightReport}
            />
          )}
          {activeView === 'settings' && (
            <SettingsSection
              notificationPrefs={notificationPrefs}
              onToggleNotification={handleToggleNotification}
            />
          )}
        </section>
        {isLoginOpen && (
          <LoginModal
            onClose={() => setIsLoginOpen(false)}
            onSubmit={handleLogin}
            initialEmail={user?.email}
          />
        )}
      </main>

      {toast && <Toast message={toast} />}

      <footer className="footer">
        <div className="footer-left">
          <div className="brand-mark">
            <div className="brand-logo">FH</div>
            <div>
              <div className="brand-text-main">FeedForward Hub</div>
              <div className="brand-text-sub">
                Empowering communities to eliminate food waste through data and
                coordination.
              </div>
            </div>
          </div>
        </div>
        <div className="footer-columns">
          <div className="footer-column">
            <div className="footer-col-title">Platform</div>
            <button type="button" className="footer-link">
              How it Works
            </button>
            <button type="button" className="footer-link">
              Mobile App
            </button>
            <button type="button" className="footer-link">
              Integrations
            </button>
            <button type="button" className="footer-link">
              Pricing
            </button>
          </div>
          <div className="footer-column">
            <div className="footer-col-title">Resources</div>
            <button type="button" className="footer-link">
              Impact Reports
            </button>
            <button type="button" className="footer-link">
              Sustainability Blog
            </button>
            <button type="button" className="footer-link">
              Community Forum
            </button>
            <button type="button" className="footer-link">
              Help Center
            </button>
          </div>
          <div className="footer-column">
            <div className="footer-col-title">Connect</div>
            <button type="button" className="footer-link">
              Instagram
            </button>
            <button type="button" className="footer-link">
              Twitter
            </button>
            <button type="button" className="footer-link">
              Facebook
            </button>
            <button type="button" className="footer-link">
              Email Updates
            </button>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 FeedForward Impact Platform.</span>
          <span>Privacy</span>
          <span>Terms</span>
          <span>Impact Reports</span>
        </div>
      </footer>
    </div>
  )
}

function LandingHero({ summary, role }) {
  return (
    <div className="hero-grid">
      <div className="hero-card">
        <div className="hero-pill">
          <span>Global Initiative 2026</span>
          <span>Food Waste ↓, Food Security ↑</span>
        </div>
        <h1 className="hero-title">
          Feeding People,
          <br />
          <span>Not Landfills.</span>
        </h1>
        <p className="hero-subtitle">
          One-third of all food produced globally is wasted. Together, we rescue
          quality surplus food and deliver it to those in need while healing our
          planet.
        </p>
        <div className="hero-actions">
          <button className="btn btn-primary" type="button">
            Join the Movement
          </button>
          <button className="btn btn-ghost" type="button">
            Learn the Impact
          </button>
        </div>
        <div className="hero-trust-row">
          <div className="avatar-row">
            <div className="avatar-pill" />
            <div className="avatar-pill" />
            <div className="avatar-pill" />
          </div>
          <span>
            12,000+ people already saving food daily · Active role:{' '}
            <strong>{formatRole(role)}</strong>
          </span>
        </div>
      </div>

      <div className="hero-image">
        <div className="hero-image-tag">This week&apos;s diverted waste</div>
        <p className="hero-image-stat">
          You and your partners helped divert perfectly edible surplus food away
          from landfills and toward families who need it most.
        </p>
        <div className="hero-image-grid">
          <div className="hero-image-pill">
            <strong>{summary.totalMeals.toLocaleString()}+</strong>
            Meals served from rescued food
          </div>
          <div className="hero-image-pill">
            <strong>8%</strong>
            Lower greenhouse gas impact vs. last month
          </div>
          <div className="hero-image-pill">
            <strong>${(summary.totalMeals * 3).toLocaleString()}</strong>
            Estimated economic value preserved
          </div>
        </div>
        <div className="hero-image-overlay-circle" />
      </div>
    </div>
  )
}

function OverviewSection({
  summary,
  alerts,
  role,
  onSelectRole,
  onExportImpact,
  onOpenLogin,
}) {
  return (
    <>
      <div className="section-header">
        <div>
          <div className="section-title">Numbers that Demand Action</div>
          <div className="section-subtitle">
            A live snapshot of food waste, rescued meals, and community impact
            across your network.
          </div>
        </div>
        <button
          className="btn btn-ghost"
          type="button"
          onClick={onExportImpact}
        >
          Export Impact Report
        </button>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-label">Tons Wasted Yearly</div>
          <div className="stat-value-row">
            <div className="stat-value">1.3B</div>
            <span>tons</span>
          </div>
          <div className="stat-footnote">
            Enough food to feed the world&apos;s hungry four times over.
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Global Greenhouse Gases</div>
          <div className="stat-value-row">
            <div className="stat-value">8%</div>
            <span className="stat-chip">From food waste alone</span>
          </div>
          <div className="stat-footnote">
            Food waste contributes more to climate change than the airline
            industry.
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Economic Loss</div>
          <div className="stat-value-row">
            <div className="stat-value">$1T</div>
          </div>
          <div className="stat-footnote">
            Annual value of food lost or wasted across the globe.
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <div className="card-title">Recent Activity Feed</div>
            <span className="chip-soft">View all</span>
          </div>
          <ul className="activity-list">
            {alerts.map((alert) => (
              <li key={alert.id} className="activity-item">
                <span className="activity-dot" />
                <div>
                  <div>{alert.title}</div>
                  <div className="section-subtitle">{alert.category}</div>
                </div>
                <div className="activity-meta">
                  <div>{alert.ago}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Distribution Trends</div>
            <span className="chip-soft">Last 7 days</span>
          </div>
          <div className="chart-grid">
            <div>
              <div className="mini-chart-bars">
                <div className="mini-bar muted" style={{ height: '42%' }} />
                <div className="mini-bar" style={{ height: '88%' }} />
                <div className="mini-bar muted" style={{ height: '60%' }} />
                <div className="mini-bar" style={{ height: '94%' }} />
                <div className="mini-bar muted" style={{ height: '55%' }} />
                <div className="mini-bar" style={{ height: '80%' }} />
                <div className="mini-bar muted" style={{ height: '66%' }} />
              </div>
              <div className="mini-bar-labels">
                <span>Mon</span>
                <span>Tue</span>
                <span>Wed</span>
                <span>Thu</span>
                <span>Fri</span>
                <span>Sat</span>
                <span>Sun</span>
              </div>
            </div>
            <div>
              <div className="section-subtitle">Meals Served This Week</div>
              <h3 className="stat-value">
                {summary.totalMeals.toLocaleString()}
              </h3>
              <div className="section-subtitle">vs. target of 2,100 meals</div>
              <div className="pie-legend">
                <LegendItem color="#22c55e" label="Produce" value="45%" />
                <LegendItem color="#38bdf8" label="Dairy" value="20%" />
                <LegendItem color="#f97316" label="Bakery" value="18%" />
                <LegendItem color="#a855f7" label="Pantry" value="17%" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <RoleJourneySection activeRole={role} onSelectRole={onSelectRole} />
      <NewsletterCta onOpenLogin={onOpenLogin} />
    </>
  )
}

function LegendItem({ color, label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span className="legend-dot" style={{ background: color }} />
      <span>{label}</span>
      <span className="section-subtitle" style={{ marginLeft: 'auto' }}>
        {value}
      </span>
    </div>
  )
}

function RoleJourneySection({ activeRole, onSelectRole }) {
  const roles = [
    {
      id: 'donor',
      label: 'Benefactor',
      tag: 'Most Popular',
      description:
        'You are looking to make a difference by contributing surplus food, funds, or in‑kind resources.',
      bullets: [
        'Direct donor dashboards',
        'Tax-deductible receipts',
        'Impact tracking by meal',
        'Anonymous giving options',
      ],
      cta: 'Proceed with this Role',
    },
    {
      id: 'ngo',
      label: 'Community Leader',
      tag: 'Active Onboard',
      description:
        'You represent a local organization or initiative in need of support to scale your community impact.',
      bullets: [
        'Grant application portal',
        'Resource requests',
        'Direct messaging with donors',
        'Crowdfunding campaigns',
      ],
      cta: 'Select Role',
    },
    {
      id: 'analyst',
      label: 'Strategy Partner',
      tag: 'Verified Data',
      description:
        'You provide data-driven insights and impact assessments to ensure platform transparency and efficiency.',
      bullets: [
        'Global data visualizations',
        'Multi-hub analytics',
        'Trend forecasting engine',
        'Custom SQL-ready export',
      ],
      cta: 'Select Role',
    },
    {
      id: 'admin',
      label: 'System Architect',
      tag: 'Restricted Access',
      description:
        'You are an authorized admin responsible for governance, verification, and platform reliability.',
      bullets: [
        'Global user management',
        'Security control center',
        'Content moderation rules',
        'System-wide health metrics',
      ],
      cta: 'Select Role',
    },
  ]

  return (
    <section style={{ marginTop: 26 }}>
      <div className="section-header">
        <div>
          <div className="section-title">Choose your journey</div>
          <div className="section-subtitle">
            Select the role that best defines your contribution. You can update
            your profile details later.
          </div>
        </div>
        <span className="chip-soft">Role · Identity · Impact</span>
      </div>
      <div className="role-grid">
        {roles.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`role-card ${activeRole === r.id ? 'active' : ''}`}
            onClick={() => onSelectRole(r.id)}
          >
            <div className="role-pill">{r.tag}</div>
            <div className="role-title">{r.label}</div>
            <div className="role-body">{r.description}</div>
            <ul className="role-list">
              {r.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <div className="role-action">
              <span className="btn btn-ghost" type="button">
                {r.cta}
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  )
}

function NewsletterCta({ onOpenLogin }) {
  return (
    <section className="newsletter">
      <div className="newsletter-inner">
        <div>
          <div className="newsletter-title">Ready to reduce your footprint?</div>
          <div className="newsletter-subtitle">
            Join 50,000+ sustainability enthusiasts. Get weekly zero‑waste
            recipes, tips, and impact reports directly in your inbox.
          </div>
        </div>
        <form
          className="newsletter-form"
          onSubmit={(event) => {
            event.preventDefault()
            onOpenLogin()
          }}
        >
          <input
            className="newsletter-input"
            type="email"
            required
            placeholder="Enter your email address"
          />
          <button type="submit" className="btn btn-primary">
            Get Started
          </button>
        </form>
        <div className="newsletter-footnote">
          Join our free community. No spam, just fresh ideas.
        </div>
      </div>
    </section>
  )
}

function LoginModal({ onClose, onSubmit, initialEmail }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <div className="section-title">Log in to FeedForward</div>
            <div className="section-subtitle">
              Use a name and email to personalise your dashboard. This data stays
              in your browser only.
            </div>
          </div>
          <button
            type="button"
            className="btn-ghost modal-close"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const formData = new FormData(event.currentTarget)
            const name = formData.get('name')?.toString().trim()
            const email = formData.get('email')?.toString().trim()
            if (!name || !email) return
            onSubmit({ name, email })
          }}
        >
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="login-name">Full name</label>
              <input
                id="login-name"
                name="name"
                placeholder="Alex Rivers"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="login-email">Work email</label>
              <input
                id="login-email"
                name="email"
                type="email"
                placeholder="you@example.org"
                defaultValue={initialEmail}
                required
              />
            </div>
          </div>
          <div className="form-footnote">
            No passwords or external accounts — this prototype stores everything
            locally for your project demo.
          </div>
          <div
            style={{
              marginTop: 12,
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 8,
            }}
          >
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Continue
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Toast({ message }) {
  return (
    <div className="toast">
      <span>{message}</span>
    </div>
  )
}

function DonationsSection({ donations, onAddDonation, onExportCsv }) {
  return (
    <>
      <div className="section-header">
        <div>
          <div className="section-title">Post a New Donation</div>
          <div className="section-subtitle">
            Share surplus food details so volunteers can connect it with nearby
            recipient organizations.
          </div>
        </div>
        <button
          className="btn btn-ghost"
          type="button"
          onClick={onExportCsv}
        >
          Export CSV
        </button>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <div className="card-title">Food Information</div>
            <span className="chip-soft">Required</span>
          </div>
          <form onSubmit={onAddDonation}>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="title">Food item</label>
                <input
                  id="title"
                  name="title"
                  placeholder="e.g., Bakery Surplus & Bread"
                />
              </div>
              <div className="form-field">
                <label htmlFor="weight">Quantity / weight (kg)</label>
                <input id="weight" name="weight" placeholder="e.g., 12.5 kg" />
              </div>
              <div className="form-field">
                <label htmlFor="impact">Estimated meals</label>
                <input
                  id="impact"
                  name="impact"
                  type="number"
                  placeholder="e.g., 40"
                  min={0}
                />
              </div>
              <div className="form-field">
                <label htmlFor="category">Category</label>
                <select id="category" name="category" defaultValue="produce">
                  <option value="produce">Produce</option>
                  <option value="dairy">Dairy</option>
                  <option value="bakery">Bakery</option>
                  <option value="pantry">Pantry</option>
                  <option value="prepared">Prepared Meals</option>
                </select>
              </div>
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="expiry">Best before</label>
                <input
                  id="expiry"
                  name="expiry"
                  type="date"
                  placeholder="Select date"
                />
              </div>
              <div className="form-field">
                <label htmlFor="pickup">Pickup address</label>
                <input
                  id="pickup"
                  name="pickup"
                  placeholder="Street name, building number, area"
                />
              </div>
            </div>
            <div className="form-field" style={{ marginTop: 10 }}>
              <label htmlFor="notes">Notes for volunteers</label>
              <textarea
                id="notes"
                name="notes"
                placeholder="Storage conditions, packing details, or access instructions"
              />
            </div>
            <div className="form-footnote">
              By submitting, you confirm the food is safe for consumption and
              follows local donation guidelines.
            </div>
            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" type="submit">
                Publish Donation
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Live Donation Feed</div>
            <span className="chip-soft">
              {donations.length} items · Auto-saved locally
            </span>
          </div>
          <div className="donation-grid">
            {donations.map((donation) => (
              <div key={donation.id} className="donation-card">
                <div>{donation.title}</div>
                <div className="donation-meta">
                  <span>{donation.weight}</span>
                  <span>{donation.impact} meals</span>
                </div>
                <div className="donation-meta">
                  <span>Local Hub</span>
                  <span
                    className={`status-pill ${donation.status}`}
                  >
                    {donation.status.charAt(0).toUpperCase() +
                      donation.status.slice(1)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

function RequestsSection({ onRequestPickup, onViewAllNearby }) {
  return (
    <>
      <div className="section-header">
        <div>
          <div className="section-title">Donations Near You</div>
          <div className="section-subtitle">
            Verified food donations within reach of your organization&apos;s
            pickup radius.
          </div>
        </div>
        <button
          className="btn btn-ghost"
          type="button"
          onClick={onViewAllNearby}
        >
          View All Nearby
        </button>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <div className="card-title">Available Donations</div>
            <span className="chip-soft">Found 6 donations</span>
          </div>
          <div className="donation-grid">
            {[
              {
                title: 'Fresh Organic Produce Box',
                tag: 'Vegetables',
                distance: '0.8 miles',
                expires: 'in 6 hours',
              },
              {
                title: 'Assorted Bakery Goods',
                tag: 'Bakery',
                distance: '1.2 miles',
                expires: 'in 12 hours',
              },
              {
                title: 'Protein Essentials Pack',
                tag: 'Pantry',
                distance: '3.4 miles',
                expires: 'in 1 day',
              },
              {
                title: 'Prepared Meal Trays (20x)',
                tag: 'Prepared',
                distance: '0.5 miles',
                expires: 'in 4 hours',
              },
              {
                title: 'Dairy Essentials Crate',
                tag: 'Dairy',
                distance: '2.1 miles',
                expires: 'in 2 days',
              },
              {
                title: 'Seasonal Fruit Selection',
                tag: 'Produce',
                distance: '1.7 miles',
                expires: 'in 1 day',
              },
            ].map((item) => (
              <div key={item.title} className="donation-card">
                <div>{item.title}</div>
                <div className="donation-meta">
                  <span>{item.tag}</span>
                  <span>{item.distance}</span>
                </div>
                <div className="donation-meta">
                  <span className="section-subtitle">{item.expires}</span>
                  <button
                    className="btn btn-primary"
                    type="button"
                    onClick={() => onRequestPickup(item.title)}
                  >
                    Request Pickup
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Active Pickup Logistics</div>
            <span className="chip-soft">3 pickups today</span>
          </div>
          <ul className="activity-list">
            <li className="activity-item">
              <span className="activity-dot" />
              <div>
                <div>150 Prepared Lunch Boxes</div>
                <div className="section-subtitle">North Sector Hub · 1.3 km</div>
              </div>
              <div className="activity-meta">
                <div>In transit</div>
                <div>ETA 24 mins</div>
              </div>
            </li>
            <li className="activity-item">
              <span className="activity-dot" />
              <div>
                <div>Bulk Produce (80 lbs)</div>
                <div className="section-subtitle">Green Valley Farm · 5.2 km</div>
              </div>
              <div className="activity-meta">
                <div>Assigned</div>
                <div>Pickup by 4:30 PM</div>
              </div>
            </li>
            <li className="activity-item">
              <span className="activity-dot" />
              <div>
                <div>Frozen Protein Box</div>
                <div className="section-subtitle">Central Cold Storage · 3.1 km</div>
              </div>
              <div className="activity-meta">
                <div>Verified</div>
                <div>Window: 6–8 PM</div>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </>
  )
}

function AnalyticsSection({ donations, onGenerateReport }) {
  const total = donations.reduce((sum, d) => sum + d.impact, 0)
  const monthly = [360, 420, 520, 610, 720, 810, total || 880]

  return (
    <>
      <div className="section-header">
        <div>
          <div className="section-title">Performance Analytics</div>
          <div className="section-subtitle">
            Monitoring food security and waste reduction impact across your
            network.
          </div>
        </div>
        <button
          className="btn btn-primary"
          type="button"
          onClick={onGenerateReport}
        >
          Generate Insight Report
        </button>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <div className="card-title">Monthly Donation Volume</div>
            <span className="chip-soft">Kg of food donated vs. target</span>
          </div>
          <div className="mini-chart-bars" style={{ height: 160 }}>
            {monthly.map((value, index) => {
              const height = 30 + (value / Math.max(...monthly)) * 70
              return (
                <div
                  key={String(index)}
                  className={`mini-bar ${index % 2 === 0 ? 'muted' : ''}`}
                  style={{ height: `${height}%` }}
                />
              )
            })}
          </div>
          <div className="mini-bar-labels">
            <span>Jan</span>
            <span>Feb</span>
            <span>Mar</span>
            <span>Apr</span>
            <span>May</span>
            <span>Jun</span>
            <span>Jul</span>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Recent Logistics Anomalies</div>
            <span className="chip-soft">For review</span>
          </div>
          <ul className="activity-list">
            <li className="activity-item">
              <span className="activity-dot" />
              <div>
                <div>Temperature spike detected in Route EVY-0321</div>
                <div className="section-subtitle">
                  North Sector Hub · High impact · Pending
                </div>
              </div>
            </li>
            <li className="activity-item">
              <span className="activity-dot" />
              <div>
                <div>Unusual delay in pickup window</div>
                <div className="section-subtitle">
                  Downtown Hub · Medium impact · In review
                </div>
              </div>
            </li>
            <li className="activity-item">
              <span className="activity-dot" />
              <div>
                <div>Duplicate donation listing flagged</div>
                <div className="section-subtitle">
                  Central Bakery Partner · Low impact · Resolved
                </div>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </>
  )
}

function SettingsSection({ notificationPrefs, onToggleNotification }) {
  return (
    <>
      <div className="section-header">
        <div>
          <div className="section-title">Account Settings</div>
          <div className="section-subtitle">
            Manage your public identity and how you prefer to receive updates.
          </div>
        </div>
        <button className="btn btn-primary" type="button">
          Save Changes
        </button>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <div className="card-title">Public Identity</div>
            <span className="chip-soft">Shared with your partners</span>
          </div>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="first-name">First name</label>
              <input id="first-name" placeholder="Alex" defaultValue="Alex" />
            </div>
            <div className="form-field">
              <label htmlFor="last-name">Last name</label>
              <input id="last-name" placeholder="Rivers" defaultValue="Rivers" />
            </div>
            <div className="form-field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                placeholder="alex@feedforward.org"
                defaultValue="alex@feedforward.org"
              />
            </div>
            <div className="form-field">
              <label htmlFor="org">Organization</label>
              <input
                id="org"
                placeholder="Central Community Kitchen"
                defaultValue="Central Community Kitchen"
              />
            </div>
          </div>
          <div className="form-field" style={{ marginTop: 10 }}>
            <label htmlFor="bio">Professional bio</label>
            <textarea
              id="bio"
              defaultValue="Coordinator focused on connecting surplus food from donors to frontline community partners, with an emphasis on cold-chain logistics."
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Notification Settings</div>
            <span className="chip-soft">Stay informed, not overwhelmed</span>
          </div>
          <div className="toggle-row">
            <div className="toggle-label">
              <span>Email notifications</span>
              <span>Donation receipts, reports, and security alerts</span>
            </div>
            <Toggle
              isOn={notificationPrefs.email}
              onToggle={() => onToggleNotification('email')}
            />
          </div>
          <div className="toggle-row">
            <div className="toggle-label">
              <span>Push notifications</span>
              <span>Real-time updates to your desktop or mobile app</span>
            </div>
            <Toggle
              isOn={notificationPrefs.push}
              onToggle={() => onToggleNotification('push')}
            />
          </div>
          <div className="toggle-row">
            <div className="toggle-label">
              <span>Weekly digest</span>
              <span>Summary of meals served and impact stories</span>
            </div>
            <Toggle
              isOn={notificationPrefs.digest}
              onToggle={() => onToggleNotification('digest')}
            />
          </div>
          <div className="toggle-row">
            <div className="toggle-label">
              <span>Critical system alerts</span>
              <span>Temperature breaches, delayed pickups, audit flags</span>
            </div>
            <Toggle
              isOn={notificationPrefs.alerts}
              onToggle={() => onToggleNotification('alerts')}
            />
          </div>
          <div className="form-footnote">
            Preferences are stored only in your browser using local storage.
          </div>
        </div>
      </div>
    </>
  )
}

function Toggle({ isOn, onToggle }) {
  return (
    <button
      type="button"
      className={`toggle-pill ${isOn ? 'on' : ''}`}
      onClick={onToggle}
      aria-pressed={isOn}
    >
      <span className="toggle-pill-inner" />
    </button>
  )
}

function formatRole(role) {
  if (role === 'donor') return 'Food Donor'
  if (role === 'ngo') return 'Recipient Organization'
  if (role === 'admin') return 'Admin'
  if (role === 'analyst') return 'Data Analyst'
  return 'Contributor'
}

export default App
