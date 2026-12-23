import { useMemo } from 'react';
import { Armchair, Compass, DoorOpen } from 'lucide-react';

/**
 * Interactive 2+2 coach bus seat selector.
 * Maps seats 1..seatCapacity into rows with a realistic central aisle,
 * driver cabin at the front-left, boarding entrance at the front-right,
 * and optional 5-seat rear bench if capacity leaves a remainder.
 */
export default function SeatMap({
  seatCapacity = 44,
  bookedSeats = [],
  selectedSeat = null,
  onSelectSeat,
  disabled = false,
}) {
  const bookedSet = useMemo(() => new Set(bookedSeats.map(Number)), [bookedSeats]);

  const rows = useMemo(() => {
    const cap = Math.max(4, Number(seatCapacity) || 44);
    const result = [];
    let seatNum = 1;

    while (seatNum <= cap) {
      const remaining = cap - seatNum + 1;
      // Last row with 5 seats (rear bench) if exact 5 remaining
      if (remaining === 5) {
        result.push({
          type: 'bench',
          seats: [seatNum, seatNum + 1, seatNum + 2, seatNum + 3, seatNum + 4],
        });
        break;
      }

      const rowSeats = [];
      for (let i = 0; i < 4 && seatNum <= cap; i += 1) {
        rowSeats.push(seatNum);
        seatNum += 1;
      }
      result.push({
        type: 'standard',
        left: rowSeats.slice(0, 2),
        right: rowSeats.slice(2, 4),
      });
    }

    return result;
  }, [seatCapacity]);

  const availableCount = Math.max(0, seatCapacity - bookedSet.size);

  const renderSeatButton = (seatNumber, positionLabel) => {
    const isBooked = bookedSet.has(seatNumber);
    const isSelected = selectedSeat === seatNumber;

    return (
      <button
        key={seatNumber}
        type="button"
        disabled={isBooked || disabled}
        onClick={() => onSelectSeat?.(seatNumber)}
        aria-label={`Seat ${seatNumber} (${positionLabel}) - ${
          isBooked ? 'Booked' : isSelected ? 'Selected' : 'Available'
        }`}
        aria-pressed={isSelected}
        title={
          isBooked
            ? `Seat ${seatNumber} — Already booked`
            : `Seat ${seatNumber} (${positionLabel})`
        }
        className={`relative flex h-11 w-11 sm:h-12 sm:w-12 flex-col items-center justify-center rounded-xl border text-xs font-bold transition-all duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/30 ${
          isBooked
            ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
            : isSelected
            ? 'border-brand-600 bg-brand-600 text-white shadow-md ring-4 ring-brand-500/20 -translate-y-0.5'
            : 'border-slate-200 bg-white text-navy-900 hover:border-brand-500 hover:bg-brand-50/70 hover:text-brand-700 hover:-translate-y-0.5 shadow-sm'
        }`}
      >
        <Armchair
          className={`h-3.5 w-3.5 mb-0.5 ${
            isBooked
              ? 'text-slate-300'
              : isSelected
              ? 'text-white'
              : 'text-slate-400'
          }`}
        />
        <span>{seatNumber}</span>
        {isBooked && (
          <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-slate-400 ring-2 ring-white" />
        )}
      </button>
    );
  };

  return (
    <div className="space-y-5">
      {/* Legend & Live Availability */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 px-4 py-3">
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
          <span className="inline-flex items-center gap-2">
            <span className="h-4 w-4 rounded-md border border-slate-300 bg-white shadow-sm" />
            Available
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-4 w-4 rounded-md border border-brand-600 bg-brand-600 shadow-sm" />
            Selected
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-4 w-4 rounded-md border border-slate-200 bg-slate-200" />
            Booked
          </span>
        </div>
        <div className="text-xs font-semibold text-navy-900">
          <span className="text-emerald-600">{availableCount}</span> of {seatCapacity} seats open
        </div>
      </div>

      {/* Coach Interior Shell */}
      <div className="mx-auto max-w-md rounded-[2rem] border-2 border-slate-200 bg-gradient-to-b from-slate-100/80 via-white to-slate-100/70 p-4 sm:p-6 shadow-inner">
        {/* Windshield Nose */}
        <div className="mb-4 rounded-t-2xl border-b-2 border-slate-200 bg-navy-900/5 px-4 py-2 text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-navy-800/70">
            Front of Coach
          </span>
        </div>

        {/* Driver Cabin & Front Boarding Door */}
        <div className="mb-5 flex items-center justify-between border-b border-dashed border-slate-200 pb-4">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
            <Compass className="h-4 w-4 text-navy-800" />
            Driver
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-dashed border-brand-300 bg-brand-50/70 px-3 py-2 text-xs font-semibold text-brand-700">
            <DoorOpen className="h-4 w-4" />
            Entry Door
          </div>
        </div>

        {/* Seat Rows */}
        <div className="space-y-2.5">
          {rows.map((row, rowIdx) => {
            if (row.type === 'bench') {
              return (
                <div
                  key={`bench-${rowIdx}`}
                  className="flex items-center justify-center gap-1.5 sm:gap-2 pt-2 border-t border-dashed border-slate-200"
                >
                  {row.seats.map((num, idx) =>
                    renderSeatButton(
                      num,
                      idx === 0 || idx === row.seats.length - 1 ? 'Window' : 'Rear Bench'
                    )
                  )}
                </div>
              );
            }

            return (
              <div
                key={`row-${rowIdx}`}
                className="flex items-center justify-between gap-2"
              >
                {/* Left Pair */}
                <div className="flex items-center gap-2">
                  {row.left[0] && renderSeatButton(row.left[0], 'Left Window')}
                  {row.left[1] && renderSeatButton(row.left[1], 'Left Aisle')}
                </div>

                {/* Central Aisle */}
                <div className="flex flex-1 items-center justify-center">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-300">
                    {rowIdx + 1}
                  </span>
                </div>

                {/* Right Pair */}
                <div className="flex items-center gap-2">
                  {row.right[0] ? (
                    renderSeatButton(row.right[0], 'Right Aisle')
                  ) : (
                    <div className="h-11 w-11 sm:h-12 sm:w-12" />
                  )}
                  {row.right[1] ? (
                    renderSeatButton(row.right[1], 'Right Window')
                  ) : (
                    <div className="h-11 w-11 sm:h-12 sm:w-12" />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Rear Label */}
        <div className="mt-5 border-t border-slate-200 pt-3 text-center">
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Rear Exit / Luggage Bay
          </span>
        </div>
      </div>
    </div>
  );
}
