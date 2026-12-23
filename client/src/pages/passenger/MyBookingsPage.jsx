import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  Search,
  RefreshCw,
  XCircle,
  Eye,
  Plus,
  Clock,
  MapPin,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import BookingConfirmationModal from '../../components/booking/BookingConfirmationModal';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { bookingService } from '../../services/bookingService';
import { tripService } from '../../services/tripService';
import { routeService } from '../../services/routeService';
import { busService } from '../../services/busService';
import { addTrackedBookingId, getTrackedBookingIds } from '../../utils/storage';
import { formatDateTime } from '../../utils/dateUtils';
import { extractErrorMessage, formatCurrency } from '../../utils/formatters';

export default function MyBookingsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [bookings, setBookings] = useState([]);
  const [trips, setTrips] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [lookupId, setLookupId] = useState('');
  const [lookingUp, setLookingUp] = useState(false);

  const [detailBooking, setDetailBooking] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [tripsData, routesData, busesData] = await Promise.all([
        tripService.getAllTrips(),
        routeService.getAllRoutes(),
        busService.getAllBuses(),
      ]);
      setTrips(tripsData);
      setRoutes(routesData);
      setBuses(busesData);

      const trackedIds = getTrackedBookingIds(user?.id);
      if (trackedIds.length === 0) {
        setBookings([]);
      } else {
        const results = await Promise.allSettled(
          trackedIds.map((id) => bookingService.getBookingById(id))
        );
        const liveList = results
          .filter((r) => r.status === 'fulfilled' && r.value)
          .map((r) => r.value)
          .sort((a, b) => Number(b.id) - Number(a.id));
        setBookings(liveList);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your bookings.'));
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const tripMap = useMemo(
    () => Object.fromEntries(trips.map((t) => [t.id, t])),
    [trips]
  );
  const routeMap = useMemo(
    () => Object.fromEntries(routes.map((r) => [r.id, r])),
    [routes]
  );
  const busMap = useMemo(
    () => Object.fromEntries(buses.map((b) => [b.id, b])),
    [buses]
  );

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'ALL') return bookings;
    return bookings.filter((b) => b.status === statusFilter);
  }, [bookings, statusFilter]);

  const handleLookupById = async (e) => {
    e.preventDefault();
    const idNum = Number(lookupId.trim());
    if (!idNum || idNum <= 0) {
      toast.warning('Enter a valid numeric Booking ID.');
      return;
    }

    setLookingUp(true);
    try {
      const booking = await bookingService.getBookingById(idNum);
      addTrackedBookingId(user?.id, booking.id);
      setBookings((prev) => {
        const without = prev.filter((item) => item.id !== booking.id);
        return [booking, ...without];
      });
      setLookupId('');
      toast.success(`Loaded booking #${booking.id} (${booking.bookingRef}).`);
    } catch (err) {
      toast.error(
        extractErrorMessage(
          err,
          'Booking not found or does not belong to your account.'
        )
      );
    } finally {
      setLookingUp(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await bookingService.cancelBooking(cancelTarget.id);
      toast.success(`Booking ${cancelTarget.bookingRef} cancelled.`);
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not cancel this reservation.'));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <DashboardLayout
      title="My Bookings"
      subtitle="Track live reservation statuses, view boarding details, or cancel eligible bookings."
    >
      <div className="space-y-6">
        {/* Top Controls: Lookup by ID + Book New */}
        <div className="card-surface p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <form
            onSubmit={handleLookupById}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 max-w-xl"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="number"
                min="1"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                placeholder="Retrieve existing booking by Booking ID..."
                className="input-field pl-9"
              />
            </div>
            <Button type="submit" variant="navy" loading={lookingUp}>
              Track Booking
            </Button>
          </form>

          <div className="flex items-center gap-2.5">
            <Button variant="secondary" onClick={loadBookings}>
              <RefreshCw className="h-4 w-4" />
              Refresh Status
            </Button>
            <Link to="/passenger/search">
              <Button>
                <Plus className="h-4 w-4" />
                New Booking
              </Button>
            </Link>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {['ALL', 'RESERVED', 'CHECKED_IN', 'CANCELLED', 'EXPIRED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                statusFilter === st
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
              }`}
            >
              {st === 'ALL' ? 'All Bookings' : st.replace('_', ' ')}
            </button>
          ))}
        </div>

        {error && <ErrorBanner message={error} onRetry={loadBookings} />}

        {loading ? (
          <LoadingSpinner label="Syncing your bookings..." fullHeight />
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            icon={Ticket}
            title="No bookings to display"
            description="Bookings you create are automatically tracked here, or you can retrieve any prior reservation by entering its Booking ID above."
            action={
              <Link to="/passenger/search">
                <Button>Search Available Trips</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredBookings.map((booking) => {
              const trip = tripMap[booking.tripId];
              const route = trip ? routeMap[trip.routeId] : null;
              const bus = trip ? busMap[trip.busId] : null;
              const canCancel = booking.status === 'RESERVED';

              return (
                <div
                  key={booking.id}
                  className="card-surface p-5 flex flex-col justify-between gap-4 hover:shadow-elevated transition-shadow"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-navy-900/5 px-2.5 py-1 font-mono text-xs font-bold text-navy-900">
                          {booking.bookingRef}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          ID #{booking.id}
                        </span>
                      </div>
                      <Badge status={booking.status} />
                    </div>

                    <div className="flex items-start gap-2.5">
                      <MapPin className="h-4 w-4 text-brand-600 mt-1 shrink-0" />
                      <div>
                        <p className="text-base font-bold text-navy-900">
                          {route
                            ? `${route.originCity} → ${route.destinationCity}`
                            : `Trip #${booking.tripId}`}
                        </p>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock className="h-3.5 w-3.5" />
                          {trip ? formatDateTime(trip.departureTime) : 'Schedule unavailable'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                      <div>
                        <p className="text-slate-400">Seat</p>
                        <p className="font-bold text-navy-900">#{booking.seatNumber}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Fare</p>
                        <p className="font-bold text-navy-900">
                          {trip ? formatCurrency(trip.fare) : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Coach</p>
                        <p className="font-semibold text-slate-700 truncate">
                          {bus?.plateNumber || `#${trip?.busId || '—'}`}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setDetailBooking(booking)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Ticket Details
                    </Button>

                    {canCancel && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setCancelTarget(booking)}
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Reservation
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <BookingConfirmationModal
        open={Boolean(detailBooking)}
        onClose={() => setDetailBooking(null)}
        booking={detailBooking}
        trip={detailBooking ? tripMap[detailBooking.tripId] : null}
        route={
          detailBooking && tripMap[detailBooking.tripId]
            ? routeMap[tripMap[detailBooking.tripId].routeId]
            : null
        }
        bus={
          detailBooking && tripMap[detailBooking.tripId]
            ? busMap[tripMap[detailBooking.tripId].busId]
            : null
        }
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        loading={cancelling}
        title="Cancel Reservation"
        message={
          cancelTarget
            ? `Are you sure you want to cancel booking ${cancelTarget.bookingRef} (Seat #${cancelTarget.seatNumber})? This seat will immediately become available to other passengers.`
            : ''
        }
        confirmText="Yes, Cancel Booking"
      />
    </DashboardLayout>
  );
}
