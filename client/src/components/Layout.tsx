import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { APP_NAME } from "../lib/categories";

const links = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/actions", label: "My actions" },
  { to: "/resources", label: "Resources" },
  { to: "/reading-list", label: "Reading list" },
];

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      {import.meta.env.VITE_DEMO && (
        <p className="demo-banner">Demo with sample data. Changes aren't saved and reset when you reload.</p>
      )}
      <header className="topbar">
        <span className="brand">{APP_NAME}</span>
        <nav aria-label="Main">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="who">
          <span>{user?.name}</span>
          <button className="btn btn-quiet" onClick={logout}>Log out</button>
        </div>
      </header>
      <main id="main" className="page">
        <Outlet />
      </main>
    </>
  );
}
