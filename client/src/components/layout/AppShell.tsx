import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

const mainLinks = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/characters", label: "My Characters" },
  { to: "/campaigns", label: "My Campaigns" },
  { to: "/campaigns/new", label: "Create Campaign" },
  { to: "/campaigns/join", label: "Join Campaign" },
  { to: "/settings", label: "Account Settings" }
];

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const campaignMatch = location.pathname.match(/^\/campaigns\/([^/]+)/);
  const campaignId = campaignMatch?.[1];
  const campaignLinks = campaignId && !["new", "join"].includes(campaignId)
    ? [
        { to: `/campaigns/${campaignId}`, label: "Overview" },
        { to: `/campaigns/${campaignId}/characters`, label: "Characters" },
        { to: `/campaigns/${campaignId}/activity`, label: "Chat & Rolls" },
        { to: `/campaigns/${campaignId}/members`, label: "Members" },
        { to: `/campaigns/${campaignId}/settings`, label: "Settings" }
      ]
    : [];

  async function signOut() {
    setLoggingOut(true);
    setLogoutError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok && response.status !== 401) {
        throw new Error(`Sign out failed (HTTP ${response.status}).`);
      }
      navigate("/login", { replace: true });
    } catch (caught) {
      setLogoutError(caught instanceof Error ? caught.message : "Unable to sign out.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">IC</span>
          <span>Immortal Cultivation</span>
        </div>
        <button className="menu-close" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)}>×</button>
        <nav className="main-nav" aria-label="Main navigation">
          {mainLinks.map((link) => (
            <NavLink key={link.to} to={link.to} onClick={() => setMenuOpen(false)} className={({ isActive }) => isActive ? "nav-link nav-link-active" : "nav-link"}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-actions">
          {logoutError && <p className="form-error" role="alert">{logoutError}</p>}
          <button className="nav-link nav-action" type="button" onClick={() => void signOut()} disabled={loggingOut}>
            {loggingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
        {campaignLinks.length > 0 && (
          <nav className="campaign-nav" aria-label="Campaign navigation">
            <p>Campaign</p>
            {campaignLinks.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.to === `/campaigns/${campaignId}`} onClick={() => setMenuOpen(false)} className={({ isActive }) => isActive ? "nav-link nav-link-active" : "nav-link"}>
                {link.label}
              </NavLink>
            ))}
          </nav>
        )}
      </aside>
      {menuOpen && <button className="nav-backdrop" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <section className="app-content">
        <header className="topbar">
          <button className="menu-button" type="button" aria-label="Open navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <span /><span /><span />
          </button>
          <span className="topbar-title">Cultivation Hall</span>
        </header>
        <Outlet />
      </section>
    </div>
  );
}
