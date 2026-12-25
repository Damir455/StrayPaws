import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { STAFF_ROLES, ROLES } from "../constants";

function navLinkClass({ isActive }) {
  return [
    "rounded-md px-2 py-1 transition-colors",
    isActive
      ? "font-semibold text-green-900 underline decoration-green-700 decoration-2 underline-offset-4"
      : "text-gray-700 hover:text-green-900",
  ].join(" ");
}

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const isStaff = user && STAFF_ROLES.includes(user.role);
  const isShelter = user && user.role === ROLES.SHELTER;

  async function handleLogout() {
    setLogoutError("");
    try {
      await logout();
      setMenuOpen(false);
      navigate("/login");
    } catch {
      setLogoutError("Could not log out. Please try again.");
    }
  }

  const links = (
    <>
      <NavLink to="/" end className={navLinkClass}>
        Home
      </NavLink>
      <NavLink to="/adoption" className={navLinkClass}>
        Adopt &amp; Foster
      </NavLink>
      <NavLink to="/reports" className={navLinkClass}>
        Active Reports
      </NavLink>
      {isStaff && (
        <NavLink to="/applications" className={navLinkClass}>
          Applications
        </NavLink>
      )}
      {isShelter && (
        <>
          <NavLink to="/admin/animals" className={navLinkClass}>
            Manage Animals
          </NavLink>
          <NavLink to="/admin/users" className={navLinkClass}>
            Users
          </NavLink>
        </>
      )}
      {user && (
        <NavLink to="/dashboard" className={navLinkClass}>
          Dashboard
        </NavLink>
      )}
    </>
  );

  const accountArea = user ? (
    <>
      <Link
        to="/profile"
        className="inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-semibold text-green-900 transition-colors hover:bg-green-50"
        title="View your profile"
      >
        <span
          aria-hidden="true"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-800"
        >
          {(user.name || "?").charAt(0).toUpperCase()}
        </span>
        <span className="max-w-32 truncate">{user.name}</span>
      </Link>

      <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">
        Logout
      </button>
    </>
  ) : (
    <>
      <NavLink to="/login" className={navLinkClass}>
        Login
      </NavLink>
      <NavLink to="/register" className="btn btn-secondary btn-sm">
        Register
      </NavLink>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-green-100 bg-white/95 shadow-sm backdrop-blur">
      <nav className="container-page flex items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-1 text-2xl font-bold text-green-800">
          <span aria-hidden="true">🐾</span> StrayPaws
        </Link>

        {/* Desktop navigation */}
        <div className="hidden items-center gap-5 text-sm font-medium xl:flex">{links}</div>

        <div className="hidden items-center gap-3 xl:flex">
          <Link to="/report" className="btn btn-primary btn-sm">
            Report an Animal
          </Link>
          {accountArea}
        </div>

        {/* Mobile controls */}
        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-green-800 hover:bg-green-50 xl:hidden"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          )}
        </button>
      </nav>

      {logoutError && (
        <p role="alert" className="container-page px-4 pb-2 text-sm text-red-600 sm:px-6">
          {logoutError}
        </p>
      )}

      {/* Mobile navigation panel */}
      {menuOpen && (
        <div
          id="mobile-menu"
          className="border-t border-green-100 bg-white px-4 pb-5 pt-3 xl:hidden"
          onClick={(event) => {
            // Close the mobile menu after tapping any navigation link.
            if (event.target.closest && event.target.closest("a")) setMenuOpen(false);
          }}
        >
          <div className="flex flex-col gap-1 text-base font-medium">{links}</div>
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-4">
            <Link to="/report" className="btn btn-primary btn-sm">
              Report an Animal
            </Link>
            {accountArea}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
