import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Ticket,
  CalendarClock,
  CheckCircle2,
  MapPin,
  Calendar,
  ArrowRight,
  Compass,
  Clock,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import EmptyState from '../../components/common/EmptyState';
import TripCard from '../../components/booking/TripCard';
import BookingConfirmationModal from '../../components/booking/BookingConfirmationModal';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { tripService } from '../../services/tripService';
import { routeService } from '../../services/routeService';
import { busService } from '../../services/busService';
import { bookingService } from '../../services/bookingService';
import { getTrackedBookingIds } from '../../utils/storage';
import { formatDateTime, isUpcomingTrip } from '../../utils/dateUtils';
import { extractErrorMessage, formatCurrency } from '../../utils/formatters';

export default function PassengerDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [trips, setTrips] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [travelDate, setTravelDate] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);

  const loadData = useCallback(async () => {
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
      if (trackedIds.length > 0) {
        const results = await Promise.allSettled(
          trackedIds.map((id) => bookingService.getBookingById(id))
        );
        const validBookings = results
          .filter((r) => r.status === 'fulfilled' && r.value)
          .map((r) => r.value);
        setBookings(validBookings);
      } else {
        setBookings([]);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const routeMap = useMemo(
    () => Object.fromEntries(routes.map((r) => [r.id, r])),
    [routes]
  );
  const busMap = useMemo(
    () => Object.fromEntries(buses.map((b) => [b.id, b])),
    [buses]
  );
  const tripMap = useMemo(
    () => Object.fromEntries(trips.map((t) => [t.id, t])),
    [trips]
  );

  const availableTrips = useMemo(
    () =>
      trips.filter(
        (t) =>
          t.status === 'SCHEDULED' &&
          routeMap[t.routeId]?.active !== false &&
          busMap[t.busId]?.active !== false
      ),
    [trips, routeMap, busMap]
  );

  const upcomingBookings = useMemo(
    () =>
      bookings.filter((b) => {
        const t = tripMap[b.tripId];
        return (
          (b.status === 'RESERVED' || b.status === 'CHECKED_IN') &&
          (!t || isUpcomingTrip(t.departureTime) || b.status === 'RESERVED')
        );
      }),
    [bookings, tripMap]
  );

  const recentBookings = useMemo(
    () => [...bookings].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 5),
    [bookings]
  );

  const citySuggestions = useMemo(() => {
    const cities = new Set();
    routes.forEach((r) => {
      if (r.active) {
        cities.add(r.originCity);
        cities.add(r.destinationCity);
      }
    });
    return Array.from(cities).sort();
  }, [routes]);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (origin.trim()) params.set('origin', origin.trim());
    if (destination.trim()) params.set('destination', destination.trim());
    if (travelDate) params.set('date', travelDate);
    navigate(`/passenger/search${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const handleSelectTrip = (trip) => {
    navigate(`/passenger/search?tripId=${trip.id}`);
  };

  const checkedInCount = bookings.filter((b) => b.status === 'CHECKED_IN').length;
  const activeReservedCount = bookings.filter((b) => b.status === 'RESERVED').length;

  return (
    <DashboardLayout
      title={`Welcome, ${user?.fullName?.split(' ')[0] || 'Passenger'}`}
      subtitle="Search upcoming trips, reserve seats, and track your active tickets."
    >
      <div className="space-y-7">
        {/* Welcome Hero + Quick Search */}
        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-6 sm:p-8 text-white shadow-elevated">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-skyaccent-400">
                <Compass className="h-3.5 w-3.5" />
                Passenger Portal
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Where are you traveling next?
              </h2>
              <p className="text-sm text-slate-300">
                Browse scheduled departures, inspect coach seat availability in real time, and
                lock in your preferred seat.
              </p>
            </div>
            <Link to="/passenger/bookings">
              <Button
                variant="secondary"
                className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:border-white/30"
              >
                <Ticket className="h-4 w-4" />
                View My Bookings
              </Button>
            </Link>
          </div>

          <form
            onSubmit={handleQuickSearch}
            className="mt-6 rounded-2xl bg-white p-4 text-slate-900 shadow-lg"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] gap-3 items-end">
              <div>
                <label htmlFor="dash-origin" className="label-text">
                  Departure City
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-500" />
                  <input
                    id="dash-origin"
                    list="passenger-city-list"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="From city..."
                    className="input-field pl-9"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="dash-destination" className="label-text">
                  Destination City
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-800" />
                  <input
                    id="dash-destination"
                    list="passenger-city-list"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="To city..."
                    className="input-field pl-9"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="dash-date" className="label-text">
                  Travel Date
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="dash-date"
                    type="date"
                    value={travelDate}
                    onChange={(e) => setTravelDate(e.target.value)}
                    className="input-field pl-9"
                  />
                </div>
              </div>
              <Button type="submit" className="h-[42px] w-full lg:w-auto">
                <Search className="h-4 w-4" />
                Find Trips
              </Button>
            </div>
            <datalist id="passenger-city-list">
              {citySuggestions.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>
          </form>
        </section>

        {error && <ErrorBanner message={error} onRetry={loadData} />}

        {/* Stats */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Available Trips"
            value={availableTrips.length}
            sublabel="Scheduled departures"
            icon={CalendarClock}
            accent="blue"
          />
          <StatCard
            label="Active Reservations"
            value={activeReservedCount}
            sublabel="Awaiting check-in"
            icon={Clock}
            accent="amber"
          />
          <StatCard
            label="Checked-In Tickets"
            value={checkedInCount}
            sublabel="Ready / boarded"
            icon={CheckCircle2}
            accent="emerald"
          />
          <StatCard
            label="Total Tracked"
            value={bookings.length}
            sublabel="Across your trips"
            icon={Ticket}
            accent="navy"
          />
        </section>

        {loading ? (
          <LoadingSpinner label="Loading schedules and bookings..." fullHeight />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Upcoming & Recent Bookings */}
            <div className="lg:col-span-5 space-y-6">
              <div className="card-surface p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-bold text-navy-900">
                    Upcoming Bookings
                  </h3>
                  <Link
                    to="/passenger/bookings"
                    className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                  >
                    Manage all
                  </Link>
                </div>

                {upcomingBookings.length === 0 ? (
                  <EmptyState
                    icon={Ticket}
                    title="No upcoming trips"
                    description="Reserve a seat on any scheduled trip to see your active pass here."
                    action={
                      <Link to="/passenger/search">
                        <Button size="sm">Browse Trips</Button>
                      </Link>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {upcomingBookings.map((b) => {
                      const t = tripMap[b.tripId];
                      const r = t ? routeMap[t.routeId] : null;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelectedBooking(b)}
                          className="w-full rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-left hover:border-brand-300 hover:bg-white transition-all"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-brand-700">
                              REF: {b.bookingRef}
                            </span>
                            <Badge status={b.status} />
                          </div>
                          <p className="mt-1.5 text-sm font-bold text-navy-900">
                            {r
                              ? `${r.originCity} → ${r.destinationCity}`
                              : `Trip #${b.tripId}`}
                          </p>
                          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                            <span>Seat #{b.seatNumber}</span>
                            <span>{t ? formatDateTime(t.departureTime) : ''}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Recent Activity */}
              <div className="card-surface p-5">
                <h3 className="text-base font-bold text-navy-900 mb-4">
                  Recent Bookings
                </h3>
                {recentBookings.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Your recent reservations will appear here once booked.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {recentBookings.map((b) => {
                      const t = tripMap[b.tripId];
                      const r = t ? routeMap[t.routeId] : null;
                      return (
                        <div
                          key={b.id}
                          className="flex items-center justify-between py-2.5 text-sm cursor-pointer hover:bg-slate-50 rounded-lg px-2 -mx-2"
                          onClick={() => setSelectedBooking(b)}
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-navy-900 truncate">
                              {r
                                ? `${r.originCity} → ${r.destinationCity}`
                                : `Trip #${b.tripId}`}
                            </p>
                            <p className="text-xs text-slate-500">
                              Ref {b.bookingRef} • Seat #{b.seatNumber}
                            </p>
                          </div>
                          <div className="text-right shrink-0 ml-3">
                            <Badge status={b.status} />
                            {t?.fare && (
                              <p className="mt-1 text-xs font-semibold text-slate-600">
                                {formatCurrency(t.fare)}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Available Trips */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-navy-900">
                    Available Scheduled Trips
                  </h3>
                  <p className="text-xs text-slate-500">
                    Select any scheduled trip to open the live coach seat map.
                  </p>
                </div>
                <Link
                  to="/passenger/search"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  Full search <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {availableTrips.length === 0 ? (
                <EmptyState
                  icon={CalendarClock}
                  title="No scheduled trips available"
                  description="There are currently no active scheduled trips. Check back soon."
                />
              ) : (
                <div className="space-y-4">
                  {availableTrips.slice(0, 4).map((trip) => (
                    <TripCard
                      key={trip.id}
                      trip={trip}
                      route={routeMap[trip.routeId]}
                      bus={busMap[trip.busId]}
                      onSelect={handleSelectTrip}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <BookingConfirmationModal
        open={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        booking={selectedBooking}
        trip={selectedBooking ? tripMap[selectedBooking.tripId] : null}
        route={
          selectedBooking && tripMap[selectedBooking.tripId]
            ? routeMap[tripMap[selectedBooking.tripId].routeId]
            : null
        }
        bus={
          selectedBooking && tripMap[selectedBooking.tripId]
            ? busMap[tripMap[selectedBooking.tripId].busId]
            : null
        }
      />
    </DashboardLayout>
  );
}
