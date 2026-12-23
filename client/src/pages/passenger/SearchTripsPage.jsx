import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Calendar,
  RefreshCw,
  User,
  Phone,
  TicketCheck,
  FilterX,
  Armchair,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import TripCard from '../../components/booking/TripCard';
import SeatMap from '../../components/booking/SeatMap';
import BookingConfirmationModal from '../../components/booking/BookingConfirmationModal';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { tripService } from '../../services/tripService';
import { routeService } from '../../services/routeService';
import { busService } from '../../services/busService';
import { bookingService } from '../../services/bookingService';
import { addTrackedBookingId } from '../../utils/storage';
import { formatDateTime, toLocalDateString } from '../../utils/dateUtils';
import { extractErrorMessage, formatCurrency } from '../../utils/formatters';

export default function SearchTripsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [originFilter, setOriginFilter] = useState(() => searchParams.get('origin') || '');
  const [destFilter, setDestFilter] = useState(() => searchParams.get('destination') || '');
  const [dateFilter, setDateFilter] = useState(() => searchParams.get('date') || '');
  const [onlyScheduled, setOnlyScheduled] = useState(true);

  const [trips, setTrips] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Active Seat Selection Modal State
  const [activeTrip, setActiveTrip] = useState(null);
  const [bookedSeats, setBookedSeats] = useState([]);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [seatsError, setSeatsError] = useState('');
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [passengerName, setPassengerName] = useState(user?.fullName || '');
  const [passengerPhone, setPassengerPhone] = useState(user?.phone || '');
  const [formErrors, setFormErrors] = useState({});
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // Confirmation Ticket Modal State
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [confirmedTrip, setConfirmedTrip] = useState(null);

  const loadCatalog = useCallback(async () => {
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

      const preselectedTripId = searchParams.get('tripId');
      if (preselectedTripId) {
        const match = tripsData.find((t) => String(t.id) === String(preselectedTripId));
        if (match && match.status === 'SCHEDULED') {
          openSeatSelection(match);
        }
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load trips and schedules.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const routeMap = useMemo(
    () => Object.fromEntries(routes.map((r) => [r.id, r])),
    [routes]
  );
  const busMap = useMemo(
    () => Object.fromEntries(buses.map((b) => [b.id, b])),
    [buses]
  );

  const citySuggestions = useMemo(() => {
    const cities = new Set();
    routes.forEach((r) => {
      cities.add(r.originCity);
      cities.add(r.destinationCity);
    });
    return Array.from(cities).sort();
  }, [routes]);

  const filteredTrips = useMemo(() => {
    return trips.filter((trip) => {
      const route = routeMap[trip.routeId];
      if (onlyScheduled && trip.status !== 'SCHEDULED') return false;
      if (route && route.active === false) return false;

      if (originFilter.trim()) {
        const orig = (route?.originCity || '').toLowerCase();
        if (!orig.includes(originFilter.trim().toLowerCase())) return false;
      }

      if (destFilter.trim()) {
        const dest = (route?.destinationCity || '').toLowerCase();
        if (!dest.includes(destFilter.trim().toLowerCase())) return false;
      }

      if (dateFilter) {
        const tripDate = toLocalDateString(trip.departureTime);
        if (tripDate !== dateFilter) return false;
      }

      return true;
    });
  }, [trips, routeMap, originFilter, destFilter, dateFilter, onlyScheduled]);

  const fetchBookedSeats = async (tripId) => {
    setLoadingSeats(true);
    setSeatsError('');
    try {
      const seats = await bookingService.getBookedSeats(tripId);
      setBookedSeats(seats);
    } catch (err) {
      setSeatsError(extractErrorMessage(err, 'Failed to load seat availability.'));
    } finally {
      setLoadingSeats(false);
    }
  };

  const openSeatSelection = (trip) => {
    setActiveTrip(trip);
    setSelectedSeat(null);
    setFormErrors({});
    setPassengerName(user?.fullName || '');
    setPassengerPhone(user?.phone || '');
    fetchBookedSeats(trip.id);
  };

  const closeSeatSelection = () => {
    setActiveTrip(null);
    setSelectedSeat(null);
    setBookedSeats([]);
    setSeatsError('');
    if (searchParams.get('tripId')) {
      const next = new URLSearchParams(searchParams);
      next.delete('tripId');
      setSearchParams(next, { replace: true });
    }
  };

  const handleClearFilters = () => {
    setOriginFilter('');
    setDestFilter('');
    setDateFilter('');
    setSearchParams({}, { replace: true });
  };

  const handleReserveSeat = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!selectedSeat) {
      nextErrors.seat = 'Please select an available seat on the bus layout.';
    }
    if (!passengerName.trim()) {
      nextErrors.passengerName = 'Passenger full name is required.';
    }
    if (!passengerPhone.trim()) {
      nextErrors.passengerPhone = 'Contact phone number is required.';
    }
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmittingBooking(true);
    try {
      const created = await bookingService.createReservation({
        tripId: activeTrip.id,
        seatNumber: selectedSeat,
        passengerName: passengerName.trim(),
        passengerPhone: passengerPhone.trim(),
      });

      addTrackedBookingId(user?.id, created.id);
      toast.success(`Seat #${created.seatNumber} reserved! Reference: ${created.bookingRef}`);
      setConfirmedTrip(activeTrip);
      setConfirmedBooking(created);
      closeSeatSelection();
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not complete reservation.');
      toast.error(msg);
      if (err?.response?.status === 409 && activeTrip) {
        setSelectedSeat(null);
        fetchBookedSeats(activeTrip.id);
      }
    } finally {
      setSubmittingBooking(false);
    }
  };

  const activeRoute = activeTrip ? routeMap[activeTrip.routeId] : null;
  const activeBus = activeTrip ? busMap[activeTrip.busId] : null;

  return (
    <DashboardLayout
      title="Search & Book Trips"
      subtitle="Filter scheduled routes by city and date, then choose your seat."
    >
      <div className="space-y-6">
        {/* Search Filter Bar */}
        <div className="card-surface p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] gap-4 items-end">
            <div>
              <label htmlFor="search-origin" className="label-text">
                Departure City
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-500" />
                <input
                  id="search-origin"
                  list="search-city-options"
                  value={originFilter}
                  onChange={(e) => setOriginFilter(e.target.value)}
                  placeholder="All departure cities"
                  className="input-field pl-9"
                />
              </div>
            </div>

            <div>
              <label htmlFor="search-dest" className="label-text">
                Destination City
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-800" />
                <input
                  id="search-dest"
                  list="search-city-options"
                  value={destFilter}
                  onChange={(e) => setDestFilter(e.target.value)}
                  placeholder="All destination cities"
                  className="input-field pl-9"
                />
              </div>
            </div>

            <div>
              <label htmlFor="search-date" className="label-text">
                Travel Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="search-date"
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="input-field pl-9"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {(originFilter || destFilter || dateFilter) && (
                <Button variant="secondary" onClick={handleClearFilters}>
                  <FilterX className="h-4 w-4" />
                  Clear
                </Button>
              )}
              <Button variant="secondary" onClick={loadCatalog}>
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-xs">
            <label className="inline-flex items-center gap-2 font-medium text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyScheduled}
                onChange={(e) => setOnlyScheduled(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              Show only scheduled trips open for booking
            </label>
            <span className="font-semibold text-slate-500">
              {filteredTrips.length} {filteredTrips.length === 1 ? 'trip' : 'trips'} found
            </span>
          </div>

          <datalist id="search-city-options">
            {citySuggestions.map((city) => (
              <option key={city} value={city} />
            ))}
          </datalist>
        </div>

        {error && <ErrorBanner message={error} onRetry={loadCatalog} />}

        {loading ? (
          <LoadingSpinner label="Searching scheduled trips..." fullHeight />
        ) : filteredTrips.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching trips found"
            description="Try clearing your city or date filters to view all scheduled departures."
            action={
              (originFilter || destFilter || dateFilter) && (
                <Button variant="secondary" onClick={handleClearFilters}>
                  Show All Trips
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredTrips.map((trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
                route={routeMap[trip.routeId]}
                bus={busMap[trip.busId]}
                onSelect={openSeatSelection}
              />
            ))}
          </div>
        )}
      </div>

      {/* Interactive Seat Selection & Reservation Modal */}
      <Modal
        open={Boolean(activeTrip)}
        onClose={closeSeatSelection}
        title={
          activeRoute
            ? `${activeRoute.originCity} → ${activeRoute.destinationCity}`
            : `Trip #${activeTrip?.id}`
        }
        subtitle={
          activeTrip
            ? `Departure: ${formatDateTime(activeTrip.departureTime)} • ${
                activeBus ? `${activeBus.model} (${activeBus.plateNumber})` : ''
              }`
            : ''
        }
        maxWidth="max-w-4xl"
      >
        {activeTrip && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Realistic Coach Seat Map */}
            <div className="lg:col-span-7">
              {seatsError ? (
                <ErrorBanner
                  message={seatsError}
                  onRetry={() => fetchBookedSeats(activeTrip.id)}
                />
              ) : loadingSeats ? (
                <LoadingSpinner label="Fetching live seat availability..." />
              ) : (
                <SeatMap
                  seatCapacity={activeBus?.seatCapacity || 44}
                  bookedSeats={bookedSeats}
                  selectedSeat={selectedSeat}
                  onSelectSeat={(seat) => {
                    setSelectedSeat(seat);
                    if (formErrors.seat) {
                      setFormErrors((prev) => ({ ...prev, seat: '' }));
                    }
                  }}
                />
              )}
            </div>

            {/* Right: Summary & Passenger Form */}
            <form onSubmit={handleReserveSeat} className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Booking Summary
                  </span>
                  <button
                    type="button"
                    onClick={() => fetchBookedSeats(activeTrip.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Sync seats
                  </button>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200/80 pt-3">
                  <span className="text-sm text-slate-600 flex items-center gap-1.5">
                    <Armchair className="h-4 w-4 text-brand-500" />
                    Selected Seat
                  </span>
                  <span className="text-sm font-bold text-navy-900">
                    {selectedSeat ? `Seat #${selectedSeat}` : 'None selected'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Trip Fare</span>
                  <span className="text-lg font-extrabold text-navy-900">
                    {formatCurrency(activeTrip.fare)}
                  </span>
                </div>
              </div>

              {formErrors.seat && (
                <p className="text-xs font-semibold text-rose-600">{formErrors.seat}</p>
              )}

              <div>
                <label htmlFor="res-name" className="label-text">
                  Passenger Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="res-name"
                    type="text"
                    value={passengerName}
                    onChange={(e) => setPassengerName(e.target.value)}
                    placeholder="Full name on ticket"
                    className={`input-field pl-9 ${formErrors.passengerName ? 'border-rose-400' : ''}`}
                  />
                </div>
                {formErrors.passengerName && (
                  <p className="mt-1 text-xs text-rose-600">{formErrors.passengerName}</p>
                )}
              </div>

              <div>
                <label htmlFor="res-phone" className="label-text">
                  Passenger Phone
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="res-phone"
                    type="tel"
                    value={passengerPhone}
                    onChange={(e) => setPassengerPhone(e.target.value)}
                    placeholder="+251 911 000 000"
                    className={`input-field pl-9 ${formErrors.passengerPhone ? 'border-rose-400' : ''}`}
                  />
                </div>
                {formErrors.passengerPhone && (
                  <p className="mt-1 text-xs text-rose-600">{formErrors.passengerPhone}</p>
                )}
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900">
                Reservations hold your seat for <strong>15 minutes</strong> pending payment confirmation at a station counter.
              </div>

              <div className="flex items-center gap-3 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={closeSeatSelection}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  loading={submittingBooking}
                  disabled={!selectedSeat}
                  className="flex-1"
                >
                  <TicketCheck className="h-4 w-4" />
                  Confirm Seat
                </Button>
              </div>
            </form>
          </div>
        )}
      </Modal>

      {/* Booking Confirmation Modal */}
      <BookingConfirmationModal
        open={Boolean(confirmedBooking)}
        onClose={() => {
          setConfirmedBooking(null);
          setConfirmedTrip(null);
        }}
        booking={confirmedBooking}
        trip={confirmedTrip}
        route={confirmedTrip ? routeMap[confirmedTrip.routeId] : null}
        bus={confirmedTrip ? busMap[confirmedTrip.busId] : null}
      />
    </DashboardLayout>
  );
}
