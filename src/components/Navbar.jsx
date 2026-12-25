import React, { useState } from 'react';
import { Plane, LogOut, Menu, X } from 'lucide-react';

function Navbar({ token, userRole, userEmail, activeTab, setActiveTab, handleLogout, setSelectedFlight }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = (tab) => {
    setActiveTab(tab);
    if (tab === 'flights') setSelectedFlight(null);
    setMobileMenuOpen(false);
  };

  const navItems = token
    ? [
        { id: 'flights', label: 'Search Flights' },
        { id: 'bookings', label: 'My Trips' },
        { id: 'profile', label: 'My Profile' },
        ...(userRole === 'admin' ? [{ id: 'admin', label: 'Admin Control' }] : []),
      ]
    : [{ id: 'flights', label: 'Search Flights' }];

  return (
    <div className="site-header-wrapper">
      <header className="site-header">
        {/* Brand Logo */}
        <button
          type="button"
          className="brand-btn"
          onClick={() => navigate('flights')}
          aria-label="SkyFlow Aero Home"
        >
          <span
            style={{
              background: 'linear-gradient(135deg, var(--color-primary-solid), var(--color-secondary))',
              padding: '9px',
              borderRadius: '11px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Plane size={20} color="#fff" aria-hidden="true" />
          </span>
          <span className="brand-title">
            SkyFlow{' '}
            <span style={{ color: 'var(--color-secondary)', fontSize: '0.9em', fontWeight: 600 }}>
              Aero
            </span>
          </span>
        </button>

        {/* Desktop Navigation */}
        <nav className="desktop-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-pill ${activeTab === item.id ? 'active' : ''}`}
              aria-current={activeTab === item.id ? 'page' : undefined}
              onClick={() => navigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Desktop Right User Area */}
        <div className="desktop-user-area">
          {token ? (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: 1.25 }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 600, maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {userEmail}
                </span>
                <span style={{ fontSize: '0.68rem', color: 'var(--color-secondary)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>
                  {userRole}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary"
                style={{
                  padding: '8px 13px',
                  fontSize: '0.84rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  borderColor: 'rgba(244, 63, 94, 0.35)',
                  color: '#fb7185',
                }}
              >
                <LogOut size={15} aria-hidden="true" />
                Logout
              </button>
            </>
          ) : (
            activeTab !== 'auth' && (
              <button
                type="button"
                onClick={() => navigate('auth')}
                className="btn-primary"
                style={{ padding: '9px 16px', fontSize: '0.85rem' }}
              >
                Sign In
              </button>
            )
          )}
        </div>

        {/* Mobile Hamburger */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {!token && activeTab !== 'auth' && (
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="btn-primary mobile-menu-toggle"
              style={{ padding: '8px 13px', fontSize: '0.82rem' }}
            >
              Sign In
            </button>
          )}
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <nav className="mobile-nav-drawer animate-fade-in" aria-label="Mobile navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-pill ${activeTab === item.id ? 'active' : ''}`}
              style={{ textAlign: 'left', width: '100%', padding: '11px 14px' }}
              onClick={() => navigate(item.id)}
            >
              {item.label}
            </button>
          ))}
          {token ? (
            <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '10px', marginTop: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {userEmail}
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--color-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>
                  {userRole}
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setMobileMenuOpen(false); handleLogout(); }}
                className="btn-secondary"
                style={{
                  padding: '8px 12px',
                  fontSize: '0.82rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  borderColor: 'rgba(244, 63, 94, 0.35)',
                  color: '#fb7185',
                }}
              >
                <LogOut size={14} aria-hidden="true" />
                Logout
              </button>
            </div>
          ) : (
            activeTab !== 'auth' && (
              <button
                type="button"
                className="btn-primary"
                style={{ width: '100%', marginTop: '4px' }}
                onClick={() => navigate('auth')}
              >
                Sign In / Create Account
              </button>
            )
          )}
        </nav>
      )}
    </div>
  );
}

export default Navbar;
