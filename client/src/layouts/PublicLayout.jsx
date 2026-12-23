import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowRight, LogOut, LayoutDashboard } from 'lucide-react';
import { useState } from 'react';
import Logo from '../components/common/Logo';
import Button from '../components/common/Button';
import { useAuth } from '../hooks/useAuth';
import { getRoleDashboardPath } from '../utils/formatters';

export default function PublicLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardPath = getRoleDashboardPath(user?.role);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
          <Logo variant="dark" size="md" to="/" />

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="/#routes" className="hover:text-brand-600 transition-colors">
              Popular Routes
            </a>
            <a href="/#how-it-works" className="hover:text-brand-600 transition-colors">
              How It Works
            </a>
            <a href="/#why-us" className="hover:text-brand-600 transition-colors">
              Why SwiftRoute
            </a>
            {!isAuthenticated ? (
              <>
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `hover:text-brand-600 transition-colors ${isActive ? 'text-brand-600' : ''}`
                  }
                >
                  Sign In
                </NavLink>
                <Link to="/register">
                  <Button size="sm">
                    Create Account
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Link to={dashboardPath}>
                  <Button size="sm" variant="navy">
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    Dashboard
                  </Button>
                </Link>
                <Button size="sm" variant="secondary" onClick={handleLogout}>
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </Button>
              </div>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <button
            type="button"
            className="md:hidden rounded-xl p-2 text-slate-600 hover:bg-slate-100"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-3">
            <a
              href="/#routes"
              onClick={() => setMobileOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Popular Routes
            </a>
            <a
              href="/#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              How It Works
            </a>
            <a
              href="/#why-us"
              onClick={() => setMobileOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Why SwiftRoute
            </a>
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              {!isAuthenticated ? (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="secondary" className="w-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full">Create Account</Button>
                  </Link>
                </>
              ) : (
                <>
                  <Link to={dashboardPath} onClick={() => setMobileOpen(false)}>
                    <Button variant="navy" className="w-full">
                      Open Dashboard
                    </Button>
                  </Link>
                  <Button variant="secondary" className="w-full" onClick={handleLogout}>
                    Sign Out
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-navy-950 text-slate-300 border-t border-navy-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2 space-y-3">
              <Logo variant="light" size="md" to="/" />
              <p className="max-w-md text-sm leading-relaxed text-slate-400">
                Modern intercity public transport ticketing, real-time seat selection,
                and multi-route fleet scheduling powered by a Jakarta RESTful architecture.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Platform
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>
                  <a href="/#routes" className="hover:text-white transition-colors">
                    Popular Corridors
                  </a>
                </li>
                <li>
                  <a href="/#how-it-works" className="hover:text-white transition-colors">
                    Booking Process
                  </a>
                </li>
                <li>
                  <Link to="/register" className="hover:text-white transition-colors">
                    Passenger Registration
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-white transition-colors">
                    Member &amp; Staff Sign In
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Role Portals
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>Passenger Self-Service</li>
                <li>Station Agent Desk</li>
                <li>Operations Administration</li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-navy-800/80 pt-6 text-xs text-slate-500">
            <p>
              &copy; {new Date().getFullYear()} SwiftRoute Transit Systems. Multi-Route Public Transport Ticketing &amp; Scheduling.
            </p>
            <p>Built on Jakarta EE REST API &amp; React</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
