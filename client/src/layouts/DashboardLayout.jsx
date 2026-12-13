import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Menu,
  X,
  Heart,
  LogOut,
  Bell,
  Home,
  Search,
  CalendarCheck,
  Settings,
} from 'lucide-react';
import { logoutUser } from '../store/authSlice';

export default function DashboardLayout({ title, navItems = [], children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { user } = useSelector((state) => state.auth);
  const { unreadCount } = useSelector((state) => state.notifications);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate('/');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors min-h-[44px] ${
      isActive
        ? 'bg-gold text-white shadow-sm'
        : 'text-charcoal/80 hover:bg-champagne hover:text-charcoal'
    }`;

  const isCouple = user?.role === 'COUPLE';

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <Link to="/" className="mb-6 flex items-center gap-2.5 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-burgundy text-ivory">
            <Heart className="h-4 w-4 fill-gold-light text-gold-light" />
          </span>
          <div>
            <span className="block font-serif text-lg font-semibold leading-none text-charcoal">
              Wedora
            </span>
            <span className="text-[11px] uppercase tracking-wider text-muted">
              {user?.role} Portal
            </span>
          </div>
        </Link>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setDrawerOpen(false)}
                className={linkClass}
              >
                {Icon && <Icon className="h-4 w-4 shrink-0" />}
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 space-y-1.5 border-t border-border pt-4">
        <div className="mb-2 rounded-xl bg-champagne/60 px-3 py-2.5">
          <p className="truncate text-sm font-medium text-charcoal">{user?.name}</p>
          <p className="truncate text-xs text-muted">{user?.email}</p>
        </div>

        {isCouple && (
          <NavLink
            to="/dashboard/settings"
            onClick={() => setDrawerOpen(false)}
            className={linkClass}
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span>Settings</span>
          </NavLink>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-burgundy hover:bg-blush-soft min-h-[44px]"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-ivory">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-charcoal/50 backdrop-blur-sm lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="h-full w-72 max-w-[85vw] overflow-y-auto bg-white shadow-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-end p-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close sidebar"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-muted hover:bg-champagne"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-ivory/95 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-white text-charcoal lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate font-serif text-lg font-semibold text-charcoal sm:text-2xl">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/vendors"
              className="hidden rounded-xl border border-border bg-white px-3.5 py-2 text-xs font-medium text-charcoal hover:bg-champagne sm:inline-flex"
            >
              Explore Vendors
            </Link>
            {isCouple && (
              <Link
                to="/dashboard/notifications"
                className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-white text-charcoal hover:bg-champagne"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-2 top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-burgundy px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
            )}
          </div>
        </header>

        <main className={`flex-1 px-4 py-6 sm:px-6 lg:px-8 ${isCouple ? 'pb-24 lg:pb-8' : ''}`}>
          <div className="mx-auto max-w-5xl min-w-0">{children}</div>
        </main>

        {/* Mobile Bottom Navigation for Couple Dashboard */}
        {isCouple && (
          <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 border-t border-border bg-white/95 backdrop-blur-md lg:hidden">
            <NavLink
              to="/dashboard"
              end
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-2 text-[11px] font-medium ${
                  isActive ? 'text-gold-dark' : 'text-muted'
                }`
              }
            >
              <Home className="mb-0.5 h-5 w-5" />
              Overview
            </NavLink>
            <NavLink
              to="/dashboard/wedding"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-2 text-[11px] font-medium ${
                  isActive ? 'text-gold-dark' : 'text-muted'
                }`
              }
            >
              <Heart className="mb-0.5 h-5 w-5" />
              My Wedding
            </NavLink>
            <NavLink
              to="/vendors"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-2 text-[11px] font-medium ${
                  isActive ? 'text-gold-dark' : 'text-muted'
                }`
              }
            >
              <Search className="mb-0.5 h-5 w-5" />
              Vendors
            </NavLink>
            <NavLink
              to="/dashboard/bookings"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-2 text-[11px] font-medium ${
                  isActive ? 'text-gold-dark' : 'text-muted'
                }`
              }
            >
              <CalendarCheck className="mb-0.5 h-5 w-5" />
              Bookings
            </NavLink>
          </nav>
        )}
      </div>
    </div>
  );
}
