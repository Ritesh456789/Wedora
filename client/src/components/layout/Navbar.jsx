import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Menu,
  X,
  Heart,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Bell,
} from 'lucide-react';
import { logoutUser } from '../../store/authSlice';

export const getDashboardHome = (role) => {
  switch (role) {
    case 'VENDOR':
      return '/vendor/dashboard';
    case 'PLANNER':
      return '/planner/dashboard';
    case 'ADMIN':
      return '/admin/dashboard';
    default:
      return '/dashboard';
  }
};

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { user } = useSelector((state) => state.auth);
  const { unreadCount } = useSelector((state) => state.notifications);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await dispatch(logoutUser());
    setProfileOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-gold-dark' : 'text-charcoal/80 hover:text-charcoal'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-ivory/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-burgundy text-ivory shadow-sm">
            <Heart className="h-4 w-4 fill-gold-light text-gold-light" />
          </span>
          <span className="font-serif text-xl font-semibold tracking-tight text-charcoal sm:text-2xl">
            Wedora
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          <NavLink to="/vendors" className={navLinkClass}>
            Explore Vendors
          </NavLink>
          <a href="/#how-it-works" className="text-sm font-medium text-charcoal/80 hover:text-charcoal">
            How It Works
          </a>
          <a href="/#features" className="text-sm font-medium text-charcoal/80 hover:text-charcoal">
            Planning Suite
          </a>
          <a href="/#faq" className="text-sm font-medium text-charcoal/80 hover:text-charcoal">
            FAQ
          </a>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <div className="relative flex items-center gap-2">
              <Link
                to={getDashboardHome(user.role)}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-white text-charcoal hover:bg-champagne"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-burgundy px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-sm font-medium text-charcoal hover:bg-champagne/50 min-h-[44px]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold/20 text-xs font-semibold text-gold-dark">
                  {user.name?.charAt(0)?.toUpperCase() || 'W'}
                </span>
                <span className="max-w-[130px] truncate">{user.name}</span>
                <ChevronDown className="h-4 w-4 text-muted" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-13 mt-2 w-56 rounded-2xl border border-border bg-white p-2 shadow-card">
                  <div className="border-b border-border px-3 py-2">
                    <p className="truncate text-sm font-medium text-charcoal">{user.name}</p>
                    <p className="text-xs text-muted">{user.role}</p>
                  </div>
                  <Link
                    to={getDashboardHome(user.role)}
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-charcoal hover:bg-champagne/60"
                  >
                    <LayoutDashboard className="h-4 w-4 text-gold-dark" />
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-burgundy hover:bg-blush-soft"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn-secondary px-4 py-2">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary px-4 py-2">
                Start Planning
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-white text-charcoal md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-border bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2">
            <Link
              to="/vendors"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-charcoal hover:bg-champagne"
            >
              Explore Vendors
            </Link>
            <a
              href="/#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-charcoal hover:bg-champagne"
            >
              How It Works
            </a>
            <a
              href="/#features"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-charcoal hover:bg-champagne"
            >
              Planning Suite
            </a>
            <a
              href="/#faq"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-charcoal hover:bg-champagne"
            >
              FAQ
            </a>
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
            {user ? (
              <>
                <Link
                  to={getDashboardHome(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  Open Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-secondary w-full text-burgundy"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary w-full"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  Start Planning Free
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
