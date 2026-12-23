import { useCallback, useEffect, useMemo, useState } from 'react';
import { CreditCard, Plus, RefreshCw, RotateCcw } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import ErrorBanner from '../../components/common/ErrorBanner';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../hooks/useToast';
import { paymentService } from '../../services/paymentService';
import { bookingService } from '../../services/bookingService';
import { tripService } from '../../services/tripService';
import { routeService } from '../../services/routeService';
import { formatDateTime } from '../../utils/dateUtils';
import { extractErrorMessage, formatCurrency } from '../../utils/formatters';

export default function AgentPaymentsPage({ allowRefund = false }) {
  const toast = useToast();

  const [payments, setPayments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [trips, setTrips] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [refundTarget, setRefundTarget] = useState(null);
  const [refunding, setRefunding] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [pData, bData, tData, rData] = await Promise.all([
        paymentService.getAllPayments(),
        bookingService.getAllBookings(),
        tripService.getAllTrips(),
        routeService.getAllRoutes(),
      ]);
      setPayments(pData);
      setBookings(bData);
      setTrips(tData);
      setRoutes(rData);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load payment records.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const bookingMap = useMemo(
    () => Object.fromEntries(bookings.map((b) => [b.id, b])),
    [bookings]
  );
  const tripMap = useMemo(
    () => Object.fromEntries(trips.map((t) => [t.id, t])),
    [trips]
  );
  const routeMap = useMemo(
    () => Object.fromEntries(routes.map((r) => [r.id, r])),
    [routes]
  );

  const paidBookingIds = useMemo(
    () => new Set(payments.map((p) => p.bookingId)),
    [payments]
  );

  const unpaidEligibleBookings = useMemo(
    () =>
      bookings.filter(
        (b) =>
          !paidBookingIds.has(b.id) &&
          (b.status === 'RESERVED' || b.status === 'CHECKED_IN')
      ),
    [bookings, paidBookingIds]
  );

  const handleSelectBooking = (bookingId) => {
    setSelectedBookingId(bookingId);
    const b = bookingMap[Number(bookingId)];
    const t = b ? tripMap[b.tripId] : null;
    setAmount(t?.fare != null ? String(t.fare) : '');
  };

  const openCreateModal = () => {
    const first = unpaidEligibleBookings[0];
    if (first) {
      handleSelectBooking(String(first.id));
    } else {
      setSelectedBookingId('');
      setAmount('');
    }
    setCreateOpen(true);
  };

  const handleCreatePayment = async (e) => {
    e.preventDefault();
    if (!selectedBookingId) {
      toast.warning('Select an eligible booking.');
      return;
    }
    setSubmitting(true);
    try {
      await paymentService.createPayment({
        bookingId: Number(selectedBookingId),
        amount: Number(amount),
      });
      toast.success('Payment recorded successfully.');
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to record payment.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmRefund = async () => {
    if (!refundTarget) return;
    setRefunding(true);
    try {
      await paymentService.refundPayment(refundTarget.id);
      toast.success(`Payment #${refundTarget.id} refunded.`);
      setRefundTarget(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not refund payment.'));
    } finally {
      setRefunding(false);
    }
  };

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...payments]
      .sort((a, b) => Number(b.id) - Number(a.id))
      .filter((p) => {
        if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
        if (!q) return true;
        const b = bookingMap[p.bookingId];
        return (
          String(p.id).includes(q) ||
          String(p.bookingId).includes(q) ||
          (b?.bookingRef || '').toLowerCase().includes(q) ||
          (b?.passengerName || '').toLowerCase().includes(q)
        );
      });
  }, [payments, statusFilter, search, bookingMap]);

  const columns = [
    {
      key: 'id',
      header: 'Payment ID',
      render: (p) => <span className="font-mono font-semibold text-navy-900">#{p.id}</span>,
    },
    {
      key: 'booking',
      header: 'Booking & Passenger',
      render: (p) => {
        const b = bookingMap[p.bookingId];
        return (
          <div>
            <p className="font-semibold text-navy-900">
              {b ? `${b.passengerName} (${b.bookingRef})` : `Booking #${p.bookingId}`}
            </p>
            <p className="text-xs text-slate-500">Booking ID #{p.bookingId}</p>
          </div>
        );
      },
    },
    {
      key: 'route',
      header: 'Trip Corridor',
      render: (p) => {
        const b = bookingMap[p.bookingId];
        const t = b ? tripMap[b.tripId] : null;
        const r = t ? routeMap[t.routeId] : null;
        return r ? `${r.originCity} → ${r.destinationCity}` : '—';
      },
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (p) => (
        <span className="font-bold text-navy-900">{formatCurrency(p.amount)}</span>
      ),
    },
    {
      key: 'paidAt',
      header: 'Paid At',
      render: (p) => (
        <span className="text-xs text-slate-600">{formatDateTime(p.paidAt)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => <Badge status={p.status} />,
    },
    ...(allowRefund
      ? [
          {
            key: 'actions',
            header: 'Actions',
            render: (p) =>
              p.status === 'PAID' ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-purple-700 hover:bg-purple-50"
                  onClick={() => setRefundTarget(p)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Refund
                </Button>
              ) : (
                <span className="text-xs text-slate-400">Refunded</span>
              ),
          },
        ]
      : []),
  ];

  return (
    <DashboardLayout
      title={allowRefund ? 'Payment Management & Refunds' : 'Payments & History'}
      subtitle={
        allowRefund
          ? 'Monitor fare collections, record payments, and issue refunds.'
          : 'Record fare payments for confirmed bookings and inspect transaction history.'
      }
    >
      <div className="space-y-5">
        {error && <ErrorBanner message={error} onRetry={loadData} />}

        <DataTable
          columns={columns}
          data={filteredPayments}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by payment ID, booking ref, or passenger..."
          emptyIcon={CreditCard}
          emptyTitle="No payment records"
          emptyDescription="Recorded payments will appear here."
          toolbarExtra={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="input-field py-2 text-xs w-auto"
                aria-label="Filter by payment status"
              >
                <option value="ALL">All Statuses</option>
                <option value="PAID">Paid</option>
                <option value="REFUNDED">Refunded</option>
              </select>
              <Button variant="secondary" size="sm" onClick={loadData}>
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
              <Button size="sm" onClick={openCreateModal}>
                <Plus className="h-3.5 w-3.5" />
                Record Payment
              </Button>
            </div>
          }
        />
      </div>

      {/* Record Payment Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Record Fare Payment"
        subtitle="Select an unpaid RESERVED or CHECKED_IN booking."
        maxWidth="max-w-md"
      >
        {unpaidEligibleBookings.length === 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              All active bookings currently have a recorded payment.
            </p>
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => setCreateOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreatePayment} className="space-y-4">
            <div>
              <label htmlFor="select-booking-pay" className="label-text">
                Booking
              </label>
              <select
                id="select-booking-pay"
                value={selectedBookingId}
                onChange={(e) => handleSelectBooking(e.target.value)}
                className="input-field"
                required
              >
                {unpaidEligibleBookings.map((b) => {
                  const t = tripMap[b.tripId];
                  return (
                    <option key={b.id} value={b.id}>
                      #{b.id} • {b.bookingRef} — {b.passengerName} ({t ? formatCurrency(t.fare) : ''})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label htmlFor="payment-amount" className="label-text">
                Amount (ETB)
              </label>
              <input
                id="payment-amount"
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="input-field"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Amount must exactly equal the scheduled trip fare.
              </p>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                Confirm Payment
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Refund Confirmation */}
      <ConfirmDialog
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        onConfirm={handleConfirmRefund}
        loading={refunding}
        title="Refund Payment"
        message={
          refundTarget
            ? `Issue a full refund for Payment #${refundTarget.id} (${formatCurrency(refundTarget.amount)})? This action marks the payment as REFUNDED.`
            : ''
        }
        confirmText="Confirm Refund"
      />
    </DashboardLayout>
  );
}
