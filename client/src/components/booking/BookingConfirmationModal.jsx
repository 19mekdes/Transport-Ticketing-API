import { Copy, Check, Clock, MapPin, Ticket, User, Phone } from 'lucide-react';
import { useState } from 'react';
import Modal from '../common/Modal';
import Badge from '../common/Badge';
import Button from '../common/Button';
import { formatDateTime } from '../../utils/dateUtils';
import { formatCurrency } from '../../utils/formatters';

export default function BookingConfirmationModal({
  open,
  onClose,
  booking,
  trip,
  route,
  bus,
}) {
  const [copied, setCopied] = useState(false);

  if (!booking) return null;

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(booking.bookingRef || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Booking Confirmed"
      subtitle="Keep your booking reference for station check-in and tracking."
      maxWidth="max-w-lg"
    >
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70">
        {/* Boarding Pass Top Header */}
        <div className="bg-gradient-to-r from-navy-900 to-navy-800 px-5 py-4 text-white">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-skyaccent-400">
                Booking Reference
              </p>
              <div className="mt-1 flex items-center gap-2">
                <span className="font-mono text-2xl font-extrabold tracking-wider">
                  {booking.bookingRef}
                </span>
                <button
                  type="button"
                  onClick={handleCopyRef}
                  className="rounded-lg bg-white/10 p-1.5 text-white/80 hover:bg-white/20 hover:text-white transition-colors"
                  title="Copy booking reference"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                Booking ID
              </p>
              <p className="mt-1 font-mono text-base font-bold">#{booking.id}</p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <Badge status={booking.status} />
            <Badge status={booking.bookingType} />
          </div>

          {route && (
            <div className="flex items-center gap-3 rounded-xl bg-white p-3.5 ring-1 ring-slate-200/70">
              <MapPin className="h-5 w-5 shrink-0 text-brand-600" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Route
                </p>
                <p className="text-sm font-bold text-navy-900">
                  {route.originCity} → {route.destinationCity}
                </p>
              </div>
              {trip?.fare && (
                <div className="text-right">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Fare
                  </p>
                  <p className="text-sm font-bold text-navy-900">
                    {formatCurrency(trip.fare)}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200/70">
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <Ticket className="h-3.5 w-3.5 text-brand-500" /> Seat Number
              </p>
              <p className="mt-1 font-bold text-navy-900">Seat #{booking.seatNumber}</p>
            </div>
            <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200/70">
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-brand-500" /> Departure
              </p>
              <p className="mt-1 font-semibold text-navy-900">
                {trip ? formatDateTime(trip.departureTime) : `Trip #${booking.tripId}`}
              </p>
            </div>
            <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200/70">
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-brand-500" /> Passenger
              </p>
              <p className="mt-1 font-semibold text-navy-900 truncate">
                {booking.passengerName}
              </p>
            </div>
            <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200/70">
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <Phone className="h-3.5 w-3.5 text-brand-500" /> Contact
              </p>
              <p className="mt-1 font-semibold text-navy-900">
                {booking.passengerPhone}
              </p>
            </div>
          </div>

          {bus && (
            <p className="text-xs text-slate-500 text-center">
              Coach: <span className="font-semibold text-slate-700">{bus.model}</span> ({bus.plateNumber})
            </p>
          )}

          {booking.bookingType === 'RESERVATION' && booking.status === 'RESERVED' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
              Unpaid online reservations automatically expire after 15 minutes if payment is not recorded at a station desk.
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex justify-end">
        <Button onClick={onClose}>Done</Button>
      </div>
    </Modal>
  );
}
