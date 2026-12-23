import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import repairPassLogo from '../assets/RepairPass_logo.jpg';

export function StatCard({ label, value, detail, tone = 'default' }) {
  return (
    <article className={`workspace-stat workspace-stat-${tone}`}>
      <p className="workspace-eyebrow">{label}</p>
      <strong>{value}</strong>
      {detail && <p>{detail}</p>}
    </article>
  );
}

const WORKSPACE_ICONS = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  requests: <><path d="M8 4h8l3 3v13H5V4h3Z" /><path d="M14 4v4h5M8 12h8M8 16h8" /></>,
  technicians: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  customers: <><circle cx="9" cy="8" r="4" /><path d="M3 21v-2a6 6 0 0 1 12 0v2M19 8v6M22 11h-6" /></>,
  users: <><circle cx="9" cy="8" r="4" /><path d="M3 21v-2a6 6 0 0 1 12 0v2M16 4.5a4 4 0 0 1 0 7M19 16a5 5 0 0 1 2 4v1" /></>,
  logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /></>,
  collapse: <path d="m15 18-6-6 6-6" />,
  expand: <path d="m9 18 6-6-6-6" />
};

export function WorkspaceIcon({ name, className = '' }) {
  return (
    <svg
      className={className}
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {WORKSPACE_ICONS[name] || WORKSPACE_ICONS.overview}
    </svg>
  );
}

export function StatusBadge({ status, children }) {
  const normalized = (status || '').toLowerCase().replace(/_/g, '-');
  const tone = ['closed', 'active', 'completed'].includes(normalized)
    ? 'success'
    : ['rejected', 'cancelled', 'suspended'].includes(normalized)
    ? 'danger'
    : ['submitted', 'pending'].includes(normalized)
    ? 'warning'
    : 'info';

  return <span className={`workspace-status workspace-status-${tone}`}>{children || (status || 'Unknown').replace(/_/g, ' ')}</span>;
}

export function WorkspaceSidebar({
  navigation,
  activeView,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLogout,
  brandHref,
  navigationLabel
}) {
  return (
    <>
      {mobileOpen && <button className="workspace-scrim" aria-label="Close navigation" onClick={onCloseMobile} />}
      <aside className="workspace-sidebar">
        <div className="workspace-brand">
          <Link className="workspace-brand-link" to={brandHref} aria-label="RepairPass dashboard">
            <span className="workspace-brand-mark">
              <img src={repairPassLogo} alt="" />
            </span>
            <span className="workspace-brand-name">RepairPass</span>
          </Link>
          <button
            className="workspace-collapse"
            type="button"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            aria-controls="workspace-navigation"
            onClick={onToggleCollapse}
          >
            <WorkspaceIcon name={collapsed ? 'expand' : 'collapse'} />
          </button>
        </div>

        <p className="workspace-nav-label">{navigationLabel}</p>
        <nav className="workspace-nav" id="workspace-navigation" aria-label={navigationLabel}>
          {navigation.map((item) => item.disabled ? (
            <span className="workspace-nav-item workspace-nav-disabled" key={item.label} title={`${item.label} unavailable`}>
              <span className="workspace-nav-icon"><WorkspaceIcon name={item.icon} /></span>
              <span className="workspace-nav-text">{item.label}</span>
              <span className="workspace-nav-note">Unavailable</span>
            </span>
          ) : (
            <Link
              className={`workspace-nav-item${activeView === item.view ? ' is-active' : ''}`}
              key={item.view}
              to={item.href}
              onClick={onCloseMobile}
              title={collapsed ? item.label : undefined}
              aria-current={activeView === item.view ? 'page' : undefined}
            >
              <span className="workspace-nav-icon"><WorkspaceIcon name={item.icon} /></span>
              <span className="workspace-nav-text">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="workspace-sidebar-bottom">
          <button className="workspace-logout" type="button" onClick={onLogout}>
            <span className="workspace-nav-icon"><WorkspaceIcon name="logout" /></span>
            <span className="workspace-nav-text">Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
}

function LogoutConfirmation({ onCancel, onConfirm }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="workspace-logout-dialog"
      aria-labelledby="workspace-logout-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <div className="workspace-logout-dialog-content">
        <h2 id="workspace-logout-title">Log out of RepairPass?</h2>
        <p>You can sign back in at any time.</p>
        <div className="workspace-logout-dialog-actions">
          <button type="button" className="workspace-outline-button" autoFocus onClick={onCancel}>Cancel</button>
          <button type="button" className="workspace-logout-confirm" onClick={onConfirm}>Log out</button>
        </div>
      </div>
    </dialog>
  );
}

export function WorkspacePageHeader({
  title,
  subtitle,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  queueCount,
  user,
  initials,
  onOpenNavigation
}) {
  return (
    <header className="workspace-header">
      <button
        className="workspace-mobile-menu"
        type="button"
        aria-label="Open navigation"
        onClick={onOpenNavigation}
      >
        <span aria-hidden="true">☰</span>
      </button>
      <div className="workspace-heading">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="workspace-header-actions">
        {typeof queueCount === 'number' && (
          <span className="workspace-queue-count"><span />{queueCount} awaiting assignment</span>
        )}
        {onSearchChange && (
          <label className="workspace-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </label>
        )}
        <div className="workspace-header-user">
          <span className="workspace-avatar">{initials}</span>
          <span>
            <strong>{user?.name || 'Administrator'}</strong>
            <small>{user?.role === 'admin' ? 'System Administrator' : user?.role || 'Admin'}</small>
          </span>
        </div>
      </div>
    </header>
  );
}

export function WorkspaceLayout({
  title,
  subtitle,
  navigation,
  activeView,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search',
  queueCount,
  navigationLabel = 'Workspace',
  children
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const brandHref = user?.role === 'technician'
    ? '/technician/dashboard'
    : user?.role === 'customer'
      ? '/customer/dashboard'
      : '/admin/dashboard';
  const initials = (user?.name || 'Admin')
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className={`workspace-frame${collapsed ? ' workspace-collapsed' : ''}${mobileOpen ? ' workspace-mobile-open' : ''}`}>
      <WorkspaceSidebar
        navigation={navigation}
        activeView={activeView}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={() => setLogoutDialogOpen(true)}
        brandHref={brandHref}
        navigationLabel={navigationLabel}
      />

      <div className="workspace-main">
        <WorkspacePageHeader
          title={title}
          subtitle={subtitle}
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          searchPlaceholder={searchPlaceholder}
          queueCount={queueCount}
          user={user}
          initials={initials}
          onOpenNavigation={() => setMobileOpen(true)}
        />
        <main className="workspace-content">{children}</main>
      </div>
      {logoutDialogOpen && (
        <LogoutConfirmation
          onCancel={() => setLogoutDialogOpen(false)}
          onConfirm={() => { setLogoutDialogOpen(false); logout(); navigate('/'); }}
        />
      )}
    </div>
  );
}
