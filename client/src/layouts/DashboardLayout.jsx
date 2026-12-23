import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  Ticket,
  Users,
  Bus,
  Map,
  CalendarClock,
  CreditCard,
  UserPlus,
  ClipboardCheck,
  LogOut,
  Menu,
  X,
  Home,
} from 'lucide-react';
import Logo from '../components/common/Logo';
import Badge from '../components/common/Badge';
import { useAuth } from '../hooks/useAuth';
import { formatRoleLabel } from '../utils/formatters';

const NAV_BY_ROLE = {
  PASSENGER: [
    { to: '/passenger', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/passenger/search', label: 'Search & Book Trips', icon: Search },
    { to: '/passenger/bookings', label: 'My Bookings', icon: Ticket },
  ],
  AGENT: [
    { to: '/agent', label: 'Agent Overview', icon: LayoutDashboard, end: true },
    { to: '/agent/bookings', label: 'Booking & Check-In', icon: ClipboardCheck },
    { to: '/agent/walk-in', label: 'Walk-In Booking', icon: UserPlus },
    { to: '/agent/payments', label: 'Payments & History', icon: CreditCard },
  ],
  ADMIN: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: 'User Management', icon: Users },
    { to: '/admin/routes', label: 'Routes', icon: Map },
    { to: '/admin/buses', label: 'Bus Fleet', icon: Bus },
    { to: '/admin/trips', label: 'Trip Scheduling', icon: CalendarClock },
    { to: '/admin/bookings', label: 'All Bookings', icon: Ticket },
    { to: '/admin/payments', label: 'Payments & Refunds', icon: CreditCard },
  ],
};

export default function DashboardLayout({ title, subtitle, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = NAV_BY_ROLE[(role || '').toUpperCase()] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-navy-950 text-slate-200">
      <div className="flex h-16 items-center justify-between px-5 border-b border-navy-800/80">
        <Logo variant="light" size="sm" to="/" />
        <button
          type="button"
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* User Card */}
      <div className="mx-4 mt-5 rounded-2xl bg-navy-900/90 p-3.5 ring-1 ring-white/10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-skyaccent-500 font-bold text-white shadow">
            {(user?.fullName || 'U').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {user?.fullName || 'Authenticated User'}
            </p>
            <p className="truncate text-xs text-slate-400">{user?.email}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
          <span className="text-[11px] font-medium text-slate-400">Role Access</span>
          <Badge status={role} className="ring-0">
            {formatRoleLabel(role)}
          </Badge>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="mt-5 flex-1 space-y-1 px-3 overflow-y-auto">
        <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-500">
          Navigation
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20'
                    : 'text-slate-300 hover:bg-navy-800/80 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="border-t border-navy-800/80 p-3 space-y-1">
        <NavLink
          to="/"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-400 hover:bg-navy-800/70 hover:text-white transition-colors"
        >
          <Home className="h-4 w-4" />
          Public Homepage
        </NavLink>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-300 hover:bg-rose-500/10 hover:text-rose-200 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-72">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw]">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col lg:pl-72 min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold text-navy-900">
                {title || 'Dashboard'}
              </h1>
              {subtitle && (
                <p className="hidden sm:block truncate text-xs text-slate-500">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-semibold text-navy-900">{user?.fullName}</p>
              <p className="text-[11px] text-slate-500">{formatRoleLabel(role)}</p>
            </div>
            <Badge status={role} />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
