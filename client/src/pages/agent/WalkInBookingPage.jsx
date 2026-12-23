import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  User,
  Phone,
  RefreshCw,
  TicketCheck,
  Bus,
  Armchair,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import EmptyState from '../../components/common/EmptyState';
import SeatMap from '../../components/booking/SeatMap';
import BookingConfirmationModal from '../../components/booking/BookingConfirmationModal';
import { useToast } from '../../hooks/useToast';
import { tripService } from '../../services/tripService';
import { routeService } from '../../services/routeService';
import { busService } from '../../services/busService';
import { bookingService } from '../../services/bookingService';
import { paymentService } from '../../services/paymentService';
import { formatDateTime } from '../../utils/dateUtils';
import { extractErrorMessage, formatCurrency } from '../../utils/formatters';

export default function WalkInBookingPage() {
  const toast = useToast();

  const [trips, setTrips] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedTripId, setSelectedTripId] = useState('');
  const [bookedSeats, setBookedSeats] = useState([]);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [selectedSeat, setSelectedSeat] = useState(null);

  const [passengerName, setPassengerName] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [collectPaymentNow, setCollectPaymentNow] = useState(true);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const loadTrips = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [tData, rData, bData] = await Promise.all([
        tripService.getAllTrips(),
        routeService.getAllRoutes(),
        busService.getAllBuses(),
      ]);
      setTrips(tData);
      setRoutes(rData);
      setBuses(bData);

      const firstOpen = tData.find((t) => t.status === 'SCHEDULED');
      if (firstOpen && !selectedTripId) {
        setSelectedTripId(String(firstOpen.id));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load scheduled trips.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrips();
  }, [loadTrips]);

  const routeMap = useMemo(
    () => Object.fromEntries(routes.map((r) => [r.id, r])),
    [routes]
  );
  const busMap = useMemo(
    () => Object.fromEntries(buses.map((b) => [b.id, b])),
    [buses]
  );

  const scheduledTrips = useMemo(
    () => trips.filter((t) => t.status === 'SCHEDULED'),
    [trips]
  );

  const selectedTrip = useMemo(
    () => scheduledTrips.find((t) => String(t.id) === String(selectedTripId)) || null,
    [scheduledTrips, selectedTripId]
  );

  const fetchSeats = useCallback(async (tripId) => {
    if (!tripId) return;
    setLoadingSeats(true);
    try {
      const seats = await bookingService.getBookedSeats(tripId);
      setBookedSeats(seats);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not refresh booked seats.'));
    } finally {
      setLoadingSeats(false);
    }
  }, [toast]);

  useEffect(() => {
    setSelectedSeat(null);
    if (selectedTripId) {
      fetchSeats(selectedTripId);
    }
  }, [selectedTripId, fetchSeats]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!selectedTrip) errs.trip = 'Select a scheduled trip.';
    if (!selectedSeat) errs.seat = 'Select an available seat.';
    if (!passengerName.trim()) errs.passengerName = 'Passenger name is required.';
    if (!passengerPhone.trim()) errs.passengerPhone = 'Passenger phone is required.';
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const booking = await bookingService.createWalkInBooking({
        tripId: selectedTrip.id,
        seatNumber: selectedSeat,
        passengerName: passengerName.trim(),
        passengerPhone: passengerPhone.trim(),
      });

      if (collectPaymentNow) {
        try {
          await paymentService.createPayment({
            bookingId: booking.id,
            amount: selectedTrip.fare,
          });
          toast.success(
            `Walk-in ticket ${booking.bookingRef} issued & payment recorded!`
          );
        } catch (payErr) {
          toast.warning(
            `Booking ${booking.bookingRef} created, but payment failed: ${extractErrorMessage(payErr)}`
          );
        }
      } else {
        toast.success(`Walk-in booking ${booking.bookingRef} created.`);
      }

      setConfirmedBooking(booking);
      setPassengerName('');
      setPassengerPhone('');
      setSelectedSeat(null);
      await fetchSeats(selectedTrip.id);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to create walk-in booking.'));
      if (err?.response?.status === 409 && selectedTrip) {
        setSelectedSeat(null);
        fetchSeats(selectedTrip.id);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectedRoute = selectedTrip ? routeMap[selectedTrip.routeId] : null;
  const selectedBus = selectedTrip ? busMap[selectedTrip.busId] : null;

  return (
    <DashboardLayout
      title="Walk-In Passenger Booking"
      subtitle="Issue instant station counter tickets with live seat selection."
    >
      <div className="space-y-6">
        {error && <ErrorBanner message={error} onRetry={loadTrips} />}

        {loading ? (
          <LoadingSpinner label="Loading active schedules..." fullHeight />
        ) : scheduledTrips.length === 0 ? (
          <EmptyState
            icon={Bus}
            title="No scheduled trips available"
            description="There are currently no scheduled trips open for walk-in ticketing."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Seat Selection */}
            <div className="lg:col-span-7 card-surface p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="flex-1">
                  <label htmlFor="walkin-trip" className="label-text">
                    Select Scheduled Trip
                  </label>
                  <select
                    id="walkin-trip"
                    value={selectedTripId}
                    onChange={(e) => setSelectedTripId(e.target.value)}
                    className="input-field"
                  >
                    {scheduledTrips.map((t) => {
                      const r = routeMap[t.routeId];
                      return (
                        <option key={t.id} value={t.id}>
                          #{t.id} • {r ? `${r.originCity} → ${r.destinationCity}` : `Route ${t.routeId}`} — {formatDateTime(t.departureTime)} ({formatCurrency(t.fare)})
                        </option>
                      );
                    })}
                  </select>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => fetchSeats(selectedTripId)}
                >
                  <RefreshCw className="h-4 w-4" />
                  Sync Seats
                </Button>
              </div>

              {loadingSeats ? (
                <LoadingSpinner label="Loading coach seat layout..." />
              ) : selectedTrip ? (
                <SeatMap
                  seatCapacity={selectedBus?.seatCapacity || 44}
                  bookedSeats={bookedSeats}
                  selectedSeat={selectedSeat}
                  onSelectSeat={(seat) => {
                    setSelectedSeat(seat);
                    setFormErrors((prev) => ({ ...prev, seat: '' }));
                  }}
                />
              ) : null}
            </div>

            {/* Right: Walk-In Form */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-5 card-surface p-5 sm:p-6 space-y-4"
            >
              <h2 className="text-lg font-bold text-navy-900">
                Passenger &amp; Ticket Details
              </h2>

              {selectedTrip && (
                <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200/80 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Route</span>
                    <span className="font-bold text-navy-900">
                      {selectedRoute
                        ? `${selectedRoute.originCity} → ${selectedRoute.destinationCity}`
                        : `Route #${selectedTrip.routeId}`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Coach</span>
                    <span className="font-medium text-slate-800">
                      {selectedBus
                        ? `${selectedBus.model} (${selectedBus.plateNumber})`
                        : `Bus #${selectedTrip.busId}`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Armchair className="h-4 w-4 text-brand-500" /> Selected Seat
                    </span>
                    <span className="font-bold text-brand-600">
                      {selectedSeat ? `Seat #${selectedSeat}` : 'None'}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2">
                    <span className="font-semibold text-slate-600">Total Fare</span>
                    <span className="text-lg font-extrabold text-navy-900">
                      {formatCurrency(selectedTrip.fare)}
                    </span>
                  </div>
                </div>
              )}

              {formErrors.seat && (
                <p className="text-xs font-semibold text-rose-600">{formErrors.seat}</p>
              )}

              <div>
                <label htmlFor="walkin-name" className="label-text">
                  Passenger Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="walkin-name"
                    type="text"
                    value={passengerName}
                    onChange={(e) => setPassengerName(e.target.value)}
                    placeholder="Enter passenger full name"
                    className={`input-field pl-9 ${formErrors.passengerName ? 'border-rose-400' : ''}`}
                  />
                </div>
                {formErrors.passengerName && (
                  <p className="mt-1 text-xs text-rose-600">{formErrors.passengerName}</p>
                )}
              </div>

              <div>
                <label htmlFor="walkin-phone" className="label-text">
                  Passenger Phone Number
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="walkin-phone"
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

              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={collectPaymentNow}
                  onChange={(e) => setCollectPaymentNow(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span>
                  <strong className="block text-navy-900">Record cash/desk payment immediately</strong>
                  Automatically creates a PAID record for{' '}
                  {selectedTrip ? formatCurrency(selectedTrip.fare) : 'the trip fare'}.
                </span>
              </label>

              <Button
                type="submit"
                size="lg"
                loading={submitting}
                disabled={!selectedSeat}
                className="w-full"
              >
                <TicketCheck className="h-4 w-4" />
                Issue Walk-In Ticket
              </Button>
            </form>
          </div>
        )}
      </div>

      <BookingConfirmationModal
        open={Boolean(confirmedBooking)}
        onClose={() => setConfirmedBooking(null)}
        booking={confirmedBooking}
        trip={selectedTrip}
        route={selectedRoute}
        bus={selectedBus}
      />
    </DashboardLayout>
  );
}
