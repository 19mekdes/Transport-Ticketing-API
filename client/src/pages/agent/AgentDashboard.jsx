import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Ticket,
  UserPlus,
  ClipboardCheck,
  CreditCard,
  Search,
  CheckCircle2,
  Clock,
  ArrowRight,
  Wallet,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { bookingService } from '../../services/bookingService';
import { paymentService } from '../../services/paymentService';
import { tripService } from '../../services/tripService';
import { routeService } from '../../services/routeService';
import { formatDateTime } from '../../utils/dateUtils';
import { extractErrorMessage, formatCurrency } from '../../utils/formatters';

export default function AgentDashboard() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [trips, setTrips] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quickRef, setQuickRef] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [bData, pData, tData, rData] = await Promise.all([
        bookingService.getAllBookings(),
        paymentService.getAllPayments(),
        tripService.getAllTrips(),
        routeService.getAllRoutes(),
      ]);
      setBookings(bData);
      setPayments(pData);
      setTrips(tData);
      setRoutes(rData);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load agent workspace data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const tripMap = useMemo(
    () => Object.fromEntries(trips.map((t) => [t.id, t])),
    [trips]
  );
  const routeMap = useMemo(
    () => Object.fromEntries(routes.map((r) => [r.id, r])),
    [routes]
  );

  const stats = useMemo(() => {
    const reserved = bookings.filter((b) => b.status === 'RESERVED').length;
    const checkedIn = bookings.filter((b) => b.status === 'CHECKED_IN').length;
    const walkIns = bookings.filter((b) => b.bookingType === 'WALK_IN').length;
    const paidTotal = payments
      .filter((p) => p.status === 'PAID')
      .reduce((acc, p) => acc + Number(p.amount || 0), 0);
    return {
      totalBookings: bookings.length,
      reserved,
      checkedIn,
      walkIns,
      paidTotal,
    };
  }, [bookings, payments]);

  const recentBookings = useMemo(
    () => [...bookings].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 6),
    [bookings]
  );

  const recentPayments = useMemo(
    () => [...payments].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 6),
    [payments]
  );

  const handleQuickRefSearch = (e) => {
    e.preventDefault();
    const q = quickRef.trim();
    navigate(q ? `/agent/bookings?q=${encodeURIComponent(q)}` : '/agent/bookings');
  };

  return (
    <DashboardLayout
      title="Station Agent Dashboard"
      subtitle="Manage walk-in ticketing, passenger check-ins, and fare payments."
    >
      <div className="space-y-6">
        {/* Quick Desk Action Bar */}
        <section className="rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-6 sm:p-7 text-white shadow-elevated">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold">
                Front Desk Operations
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Look up any booking reference for instant check-in or create a walk-in ticket.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/agent/walk-in">
                <Button className="bg-brand-500 hover:bg-brand-600">
                  <UserPlus className="h-4 w-4" />
                  New Walk-In Booking
                </Button>
              </Link>
              <Link to="/agent/payments">
                <Button
                  variant="secondary"
                  className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:border-white/30"
                >
                  <CreditCard className="h-4 w-4" />
                  Record Payment
                </Button>
              </Link>
            </div>
          </div>

          <form
            onSubmit={handleQuickRefSearch}
            className="mt-5 flex flex-col sm:flex-row gap-3 rounded-2xl bg-white p-3 text-slate-900"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={quickRef}
                onChange={(e) => setQuickRef(e.target.value)}
                placeholder="Search by booking reference (e.g. A1B2C3D4), passenger name, or phone..."
                className="input-field pl-10 border-0 focus:ring-0"
              />
            </div>
            <Button type="submit" variant="navy">
              Find Booking
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </section>

        {error && <ErrorBanner message={error} onRetry={loadOverview} />}

        {/* Stats */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Bookings"
            value={stats.totalBookings}
            sublabel={`${stats.walkIns} walk-in records`}
            icon={Ticket}
            accent="navy"
          />
          <StatCard
            label="Awaiting Check-In"
            value={stats.reserved}
            sublabel="Reserved seats"
            icon={Clock}
            accent="amber"
          />
          <StatCard
            label="Checked In"
            value={stats.checkedIn}
            sublabel="Verified passengers"
            icon={CheckCircle2}
            accent="emerald"
          />
          <StatCard
            label="Collected Revenue"
            value={formatCurrency(stats.paidTotal)}
            sublabel={`${payments.filter((p) => p.status === 'PAID').length} paid transactions`}
            icon={Wallet}
            accent="blue"
          />
        </section>

        {loading ? (
          <LoadingSpinner label="Loading agent records..." fullHeight />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Recent Bookings */}
            <div className="lg:col-span-7 card-surface p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-navy-900 flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-brand-600" />
                  Recent Passenger Bookings
                </h3>
                <Link
                  to="/agent/bookings"
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  View all
                </Link>
              </div>
              {recentBookings.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">No booking records found.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentBookings.map((b) => {
                    const t = tripMap[b.tripId];
                    const r = t ? routeMap[t.routeId] : null;
                    return (
                      <div
                        key={b.id}
                        className="flex items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-brand-700">
                              {b.bookingRef}
                            </span>
                            <span className="font-semibold text-navy-900 truncate">
                              {b.passengerName}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {r
                              ? `${r.originCity} → ${r.destinationCity}`
                              : `Trip #${b.tripId}`}{' '}
                            • Seat #{b.seatNumber}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge status={b.bookingType} />
                          <Badge status={b.status} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Payments */}
            <div className="lg:col-span-5 card-surface p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-navy-900 flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-brand-600" />
                  Recent Payments
                </h3>
                <Link
                  to="/agent/payments"
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  Payment history
                </Link>
              </div>
              {recentPayments.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">No payment records found.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentPayments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-navy-900">
                          Booking #{p.bookingId}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDateTime(p.paidAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-navy-900">
                          {formatCurrency(p.amount)}
                        </p>
                        <Badge status={p.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
