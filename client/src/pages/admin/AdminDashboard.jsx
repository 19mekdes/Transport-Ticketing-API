import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Map,
  Bus,
  CalendarClock,
  Ticket,
  Wallet,
  ArrowRight,
  UserPlus,
  Plus,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { authService } from '../../services/authService';
import { routeService } from '../../services/routeService';
import { busService } from '../../services/busService';
import { tripService } from '../../services/tripService';
import { bookingService } from '../../services/bookingService';
import { paymentService } from '../../services/paymentService';
import { formatDateTime } from '../../utils/dateUtils';
import { extractErrorMessage, formatCurrency } from '../../utils/formatters';

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [trips, setTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [uData, rData, busData, tData, bData, pData] = await Promise.all([
        authService.getUsers(),
        routeService.getAllRoutes(),
        busService.getAllBuses(),
        tripService.getAllTrips(),
        bookingService.getAllBookings(),
        paymentService.getAllPayments(),
      ]);
      setUsers(uData);
      setRoutes(rData);
      setBuses(busData);
      setTrips(tData);
      setBookings(bData);
      setPayments(pData);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load administrator overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const routeMap = useMemo(
    () => Object.fromEntries(routes.map((r) => [r.id, r])),
    [routes]
  );

  const stats = useMemo(() => {
    const activeUsers = users.filter((u) => u.active).length;
    const agents = users.filter((u) => u.role === 'AGENT').length;
    const activeRoutes = routes.filter((r) => r.active).length;
    const activeBuses = buses.filter((b) => b.active).length;
    const scheduledTrips = trips.filter((t) => t.status === 'SCHEDULED').length;
    const checkedInBookings = bookings.filter((b) => b.status === 'CHECKED_IN').length;
    const paidPayments = payments.filter((p) => p.status === 'PAID');
    const refundedCount = payments.filter((p) => p.status === 'REFUNDED').length;
    const netRevenue = paidPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

    return {
      totalUsers: users.length,
      activeUsers,
      agents,
      activeRoutes,
      totalRoutes: routes.length,
      activeBuses,
      totalBuses: buses.length,
      scheduledTrips,
      totalTrips: trips.length,
      totalBookings: bookings.length,
      checkedInBookings,
      netRevenue,
      refundedCount,
    };
  }, [users, routes, buses, trips, bookings, payments]);

  const recentTrips = useMemo(
    () => [...trips].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 5),
    [trips]
  );

  const recentBookings = useMemo(
    () => [...bookings].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 5),
    [bookings]
  );

  return (
    <DashboardLayout
      title="Administrator Overview"
      subtitle="Monitor fleet capacity, route schedules, user accounts, bookings, and revenue."
    >
      <div className="space-y-6">
        {/* Executive Header Banner */}
        <section className="rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-6 sm:p-7 text-white shadow-elevated">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold">
                Transit Operations Control Center
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Centralized governance across routes, fleet buses, trip schedules, staff agents, and payments.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/admin/users">
                <Button className="bg-brand-500 hover:bg-brand-600">
                  <UserPlus className="h-4 w-4" />
                  Create Agent
                </Button>
              </Link>
              <Link to="/admin/trips">
                <Button
                  variant="secondary"
                  className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:border-white/30"
                >
                  <Plus className="h-4 w-4" />
                  Schedule Trip
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {error && <ErrorBanner message={error} onRetry={loadOverview} />}

        {loading ? (
          <LoadingSpinner label="Loading system metrics..." fullHeight />
        ) : (
          <>
            {/* KPI Grid */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <StatCard
                label="Collected Revenue"
                value={formatCurrency(stats.netRevenue)}
                sublabel={`${stats.refundedCount} refunded payment(s)`}
                icon={Wallet}
                accent="emerald"
              />
              <StatCard
                label="Registered Users"
                value={stats.totalUsers}
                sublabel={`${stats.activeUsers} active • ${stats.agents} agents`}
                icon={Users}
                accent="navy"
              />
              <StatCard
                label="Total Bookings"
                value={stats.totalBookings}
                sublabel={`${stats.checkedInBookings} checked-in`}
                icon={Ticket}
                accent="blue"
              />
              <StatCard
                label="Scheduled Trips"
                value={stats.scheduledTrips}
                sublabel={`${stats.totalTrips} total trips`}
                icon={CalendarClock}
                accent="sky"
              />
              <StatCard
                label="Active Routes"
                value={stats.activeRoutes}
                sublabel={`${stats.totalRoutes} configured routes`}
                icon={Map}
                accent="blue"
              />
              <StatCard
                label="Active Fleet Buses"
                value={stats.activeBuses}
                sublabel={`${stats.totalBuses} total vehicles`}
                icon={Bus}
                accent="amber"
              />
            </section>

            {/* Recent Activity Split */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card-surface p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-bold text-navy-900">Recent Trips</h3>
                  <Link
                    to="/admin/trips"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                  >
                    Manage trips <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                {recentTrips.length === 0 ? (
                  <p className="text-sm text-slate-500">No trips scheduled yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {recentTrips.map((t) => {
                      const r = routeMap[t.routeId];
                      return (
                        <div
                          key={t.id}
                          className="flex items-center justify-between gap-3 py-3 text-sm"
                        >
                          <div>
                            <p className="font-semibold text-navy-900">
                              {r
                                ? `${r.originCity} → ${r.destinationCity}`
                                : `Route #${t.routeId}`}
                            </p>
                            <p className="text-xs text-slate-500">
                              {formatDateTime(t.departureTime)} • {formatCurrency(t.fare)}
                            </p>
                          </div>
                          <Badge status={t.status} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="card-surface p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-bold text-navy-900">Latest Bookings</h3>
                  <Link
                    to="/admin/bookings"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                  >
                    Manage bookings <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                {recentBookings.length === 0 ? (
                  <p className="text-sm text-slate-500">No bookings recorded yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {recentBookings.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-navy-900">
                            {b.passengerName}{' '}
                            <span className="font-mono text-xs text-brand-600">
                              ({b.bookingRef})
                            </span>
                          </p>
                          <p className="text-xs text-slate-500">
                            Trip #{b.tripId} • Seat #{b.seatNumber}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge status={b.bookingType} />
                          <Badge status={b.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
