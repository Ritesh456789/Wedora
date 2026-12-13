import {
  LayoutDashboard,
  Heart,
  Search,
  CalendarCheck,
  Settings,
} from 'lucide-react';

export const COUPLE_NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/wedding', label: 'My Wedding', icon: Heart },
  { to: '/vendors', label: 'Find Vendors', icon: Search },
  { to: '/dashboard/bookings', label: 'My Bookings', icon: CalendarCheck },
];

export const COUPLE_BOTTOM_NAV_ITEMS = [
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
];
