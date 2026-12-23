import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ClipboardCheck,
  CreditCard,
  RefreshCw,
  Ticket,
  CheckCircle2,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import ErrorBanner from '../../components/common/ErrorBanner';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../hooks/useToast';
import { bookingService } from '../../services/bookingService';
import { paymentService } from '../../services/paymentService';
import { tripService } from '../../services/tripService';
import { routeService } from '../../services/routeService';
import { formatDateTime } from '../../utils/dateUtils';
import { extractErrorMessage, formatCurrency } from '../../utils/formatters';

export default function AgentBookingsPage({ roleTitle = 'Agent' }) {
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [trips, setTrips] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const [checkInTarget, setCheckInTarget] = useState(null);
  const [checkingIn, setCheckingIn] = useState(false);

  const [payTarget, setPayTarget] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [recordingPayment, setRecordingPayment] = useState(false);

  const loadData = useCallback(async () => {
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
      setError(extractErrorMessage(err, 'Failed to retrieve booking records.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const tripMap = useMemo(
    () => Object.fromEntries(trips.map((t) => [t.id, t])),
    [trips]
  );
  const routeMap = useMemo(
    () => Object.fromEntries(routes.map((r) => [r.id, r])),
    [routes]
  );
  const paymentByBookingId = useMemo(
    () => Object.fromEntries(payments.map((p) => [p.bookingId, p])),
    [payments]
  );

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...bookings]
      .sort((a, b) => Number(b.id) - Number(a.id))
      .filter((b) => {
        if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
        if (typeFilter !== 'ALL' && b.bookingType !== typeFilter) return false;
        if (!q) return true;
        return (
          String(b.id).includes(q) ||
          (b.bookingRef || '').toLowerCase().includes(q) ||
          (b.passengerName || '').toLowerCase().includes(q) ||
          (b.passengerPhone || '').toLowerCase().includes(q)
        );
      });
  }, [bookings, search, statusFilter, typeFilter]);

  const handleCheckIn = async () => {
    if (!checkInTarget) return;
    setCheckingIn(true);
    try {
      await bookingService.checkInBooking(checkInTarget.id);
      toast.success(
        `Checked in ${checkInTarget.passengerName} (${checkInTarget.bookingRef}).`
      );
      setCheckInTarget(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to check in passenger.'));
    } finally {
      setCheckingIn(false);
    }
  };

  const openPaymentModal = (booking) => {
    const trip = tripMap[booking.tripId];
    setPayTarget(booking);
    setPayAmount(trip?.fare != null ? String(trip.fare) : '');
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    const numericAmount = Number(payAmount);
    if (!numericAmount || numericAmount <= 0) {
      toast.warning('Enter a valid payment amount.');
      return;
    }

    setRecordingPayment(true);
    try {
      await paymentService.createPayment({
        bookingId: payTarget.id,
        amount: numericAmount,
      });
      toast.success(`Payment recorded for booking ${payTarget.bookingRef}.`);
      setPayTarget(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not record payment.'));
    } finally {
      setRecordingPayment(false);
    }
  };

  const columns = [
    {
      key: 'bookingRef',
      header: 'Reference',
      render: (b) => (
        <div>
          <span className="font-mono text-xs font-bold text-navy-900 bg-slate-100 px-2 py-0.5 rounded">
            {b.bookingRef}
          </span>
          <p className="mt-0.5 font-mono text-[11px] text-slate-400">ID #{b.id}</p>
        </div>
      ),
    },
    {
      key: 'passenger',
      header: 'Passenger',
      render: (b) => (
        <div>
          <p className="font-semibold text-navy-900">{b.passengerName}</p>
          <p className="text-xs text-slate-500">{b.passengerPhone}</p>
        </div>
      ),
    },
    {
      key: 'trip',
      header: 'Route & Schedule',
      render: (b) => {
        const t = tripMap[b.tripId];
        const r = t ? routeMap[t.routeId] : null;
        return (
          <div>
            <p className="font-medium text-slate-800">
              {r ? `${r.originCity} → ${r.destinationCity}` : `Trip #${b.tripId}`}
            </p>
            <p className="text-xs text-slate-500">
              {t ? formatDateTime(t.departureTime) : ''} • Seat #{b.seatNumber}
            </p>
          </div>
        );
      },
    },
    {
      key: 'type',
      header: 'Type',
      render: (b) => <Badge status={b.bookingType} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (b) => <Badge status={b.status} />,
    },
    {
      key: 'payment',
      header: 'Payment',
      render: (b) => {
        const p = paymentByBookingId[b.id];
        if (!p) {
          return <span className="text-xs font-medium text-slate-400">Unpaid</span>;
        }
        return (
          <div>
            <Badge status={p.status} />
            <p className="mt-0.5 text-xs font-semibold text-slate-700">
              {formatCurrency(p.amount)}
            </p>
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (b) => {
        const hasPayment = Boolean(paymentByBookingId[b.id]);
        const canCheckIn = b.status === 'RESERVED';
        const canPay =
          !hasPayment && (b.status === 'RESERVED' || b.status === 'CHECKED_IN');

        return (
          <div className="flex items-center gap-2">
            {canCheckIn && (
              <Button
                size="sm"
                variant="success"
                onClick={() => setCheckInTarget(b)}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Check In
              </Button>
            )}
            {canPay && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => openPaymentModal(b)}
              >
                <CreditCard className="h-3.5 w-3.5" />
                Pay
              </Button>
            )}
            {!canCheckIn && !canPay && (
              <span className="text-xs text-slate-400">—</span>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <DashboardLayout
      title={`${roleTitle} Booking Management`}
      subtitle="Search passenger records by reference, check in seats, and record payments."
    >
      <div className="space-y-5">
        {error && <ErrorBanner message={error} onRetry={loadData} />}

        <DataTable
          columns={columns}
          data={filteredBookings}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by reference, name, phone, or ID..."
          emptyIcon={Ticket}
          emptyTitle="No matching booking records"
          emptyDescription="No bookings match your current search or status filters."
          toolbarExtra={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="input-field py-2 text-xs w-auto"
                aria-label="Filter by booking status"
              >
                <option value="ALL">All Statuses</option>
                <option value="RESERVED">Reserved</option>
                <option value="CHECKED_IN">Checked In</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="EXPIRED">Expired</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="input-field py-2 text-xs w-auto"
                aria-label="Filter by booking type"
              >
                <option value="ALL">All Types</option>
                <option value="RESERVATION">Online</option>
                <option value="WALK_IN">Walk-In</option>
              </select>

              <Button variant="secondary" size="sm" onClick={loadData}>
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
            </div>
          }
        />
      </div>

      {/* Seat Check-In Confirmation */}
      <ConfirmDialog
        open={Boolean(checkInTarget)}
        onClose={() => setCheckInTarget(null)}
        onConfirm={handleCheckIn}
        loading={checkingIn}
        variant="primary"
        title="Confirm Passenger Check-In"
        message={
          checkInTarget
            ? `Check in ${checkInTarget.passengerName} for Seat #${checkInTarget.seatNumber} (Ref: ${checkInTarget.bookingRef})?`
            : ''
        }
        confirmText="Confirm Check-In"
      />

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title="Record Booking Payment"
        subtitle={
          payTarget
            ? `Booking ${payTarget.bookingRef} • ${payTarget.passengerName}`
            : ''
        }
        maxWidth="max-w-md"
      >
        {payTarget && (
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1">
              <p>
                <strong>Booking ID:</strong> #{payTarget.id} ({payTarget.bookingRef})
              </p>
              <p>
                <strong>Trip Fare:</strong>{' '}
                {tripMap[payTarget.tripId]
                  ? formatCurrency(tripMap[payTarget.tripId].fare)
                  : 'N/A'}
              </p>
            </div>

            <div>
              <label htmlFor="pay-amount" className="label-text">
                Payment Amount (ETB)
              </label>
              <input
                id="pay-amount"
                type="number"
                step="0.01"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                required
                className="input-field"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Must match the scheduled trip fare exactly.
              </p>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setPayTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={recordingPayment}>
                <ClipboardCheck className="h-4 w-4" />
                Record Payment
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </DashboardLayout>
  );
}
