import { ArrowRight, Bus, Calendar, Clock, Armchair } from 'lucide-react';
import Badge from '../common/Badge';
import Button from '../common/Button';
import {
  formatDateOnly,
  formatDuration,
  formatTimeOnly,
} from '../../utils/dateUtils';
import { formatCurrency } from '../../utils/formatters';

export default function TripCard({
  trip,
  route,
  bus,
  onSelect,
  actionLabel = 'Select Seat',
  disabledAction = false,
}) {
  const isScheduled = trip?.status === 'SCHEDULED';

  return (
    <div className="card-surface group overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-elevated">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 p-5 sm:p-6">
        {/* Route & Schedule */}
        <div className="flex-1 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500">
              <span className="rounded-md bg-navy-900/5 px-2 py-0.5 font-mono text-navy-900">
                TRIP #{trip.id}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-brand-500" />
                {formatDateOnly(trip.departureTime)}
              </span>
            </div>
            <Badge status={trip.status} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-5">
            <div>
              <p className="text-xl font-bold text-navy-900">
                {formatTimeOnly(trip.departureTime)}
              </p>
              <p className="text-sm font-semibold text-slate-700">
                {route?.originCity || `Route #${trip.routeId}`}
              </p>
            </div>

            <div className="flex items-center gap-2 text-slate-400">
              <div className="h-2 w-2 rounded-full bg-brand-500" />
              <div className="h-px flex-1 sm:w-16 bg-gradient-to-r from-brand-500 via-slate-300 to-navy-800" />
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                <Clock className="h-3 w-3" />
                {formatDuration(trip.departureTime, trip.arrivalTime)}
              </span>
              <div className="h-px flex-1 sm:w-16 bg-gradient-to-r from-slate-300 to-navy-800" />
              <ArrowRight className="h-4 w-4 text-navy-800" />
            </div>

            <div className="sm:text-right">
              <p className="text-xl font-bold text-navy-900">
                {formatTimeOnly(trip.arrivalTime)}
              </p>
              <p className="text-sm font-semibold text-slate-700">
                {route?.destinationCity || 'Destination'}
              </p>
            </div>
          </div>

          {/* Bus Metadata */}
          <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Bus className="h-3.5 w-3.5 text-brand-500" />
              {bus ? `${bus.model || 'Express Coach'} • ${bus.plateNumber}` : `Bus #${trip.busId}`}
            </span>
            {bus?.seatCapacity && (
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Armchair className="h-3.5 w-3.5 text-brand-500" />
                {bus.seatCapacity} Seats Capacity
              </span>
            )}
          </div>
        </div>

        {/* Price & Action */}
        <div className="flex sm:flex-row lg:flex-col items-center lg:items-end justify-between gap-3 border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-6 shrink-0">
          <div className="lg:text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Standard Fare
            </p>
            <p className="text-2xl font-extrabold text-navy-900">
              {formatCurrency(trip.fare)}
            </p>
          </div>
          <Button
            onClick={() => onSelect?.(trip)}
            disabled={!isScheduled || disabledAction}
            className="w-auto lg:w-full"
          >
            {isScheduled ? actionLabel : 'Unavailable'}
            {isScheduled && <ArrowRight className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
