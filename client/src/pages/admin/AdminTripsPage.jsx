import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarClock, Plus, Pencil, RefreshCw } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import ErrorBanner from '../../components/common/ErrorBanner';
import Modal from '../../components/common/Modal';
import { useToast } from '../../hooks/useToast';
import { tripService } from '../../services/tripService';
import { routeService } from '../../services/routeService';
import { busService } from '../../services/busService';
import {
  formatDateTime,
  toBackendLocalDateTime,
  toInputDateTimeValue,
} from '../../utils/dateUtils';
import { extractErrorMessage, formatCurrency } from '../../utils/formatters';

export default function AdminTripsPage() {
  const toast = useToast();

  const [trips, setTrips] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState(null);
  const [form, setForm] = useState({
    routeId: '',
    busId: '',
    departureTime: '',
    arrivalTime: '',
    fare: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [statusUpdatingId, setStatusUpdatingId] = useState(null);

  const loadData = useCallback(async () => {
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
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load trips.'));
    } finally {
      setLoading(false);
    }
  }, []);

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

  const activeRoutes = useMemo(() => routes.filter((r) => r.active), [routes]);
  const activeBuses = useMemo(() => buses.filter((b) => b.active), [buses]);

  const filteredTrips = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...trips]
      .sort((a, b) => Number(b.id) - Number(a.id))
      .filter((t) => {
        if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
        if (!q) return true;
        const r = routeMap[t.routeId];
        const b = busMap[t.busId];
        return (
          String(t.id).includes(q) ||
          (r?.originCity || '').toLowerCase().includes(q) ||
          (r?.destinationCity || '').toLowerCase().includes(q) ||
          (b?.plateNumber || '').toLowerCase().includes(q)
        );
      });
  }, [trips, statusFilter, search, routeMap, busMap]);

  const openCreateModal = () => {
    setEditingTrip(null);
    setForm({
      routeId: activeRoutes[0] ? String(activeRoutes[0].id) : '',
      busId: activeBuses[0] ? String(activeBuses[0].id) : '',
      departureTime: '',
      arrivalTime: '',
      fare: '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (trip) => {
    setEditingTrip(trip);
    setForm({
      routeId: String(trip.routeId),
      busId: String(trip.busId),
      departureTime: toInputDateTimeValue(trip.departureTime),
      arrivalTime: toInputDateTimeValue(trip.arrivalTime),
      fare: String(trip.fare),
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    if (!form.routeId) errs.routeId = 'Select a route.';
    if (!form.busId) errs.busId = 'Select a bus.';
    if (!form.departureTime) errs.departureTime = 'Departure time is required.';
    if (!form.arrivalTime) errs.arrivalTime = 'Arrival time is required.';
    if (
      form.departureTime &&
      form.arrivalTime &&
      new Date(form.arrivalTime) <= new Date(form.departureTime)
    ) {
      errs.arrivalTime = 'Arrival time must be after departure time.';
    }
    if (!form.fare || Number(form.fare) <= 0) {
      errs.fare = 'Fare must be greater than zero.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        routeId: Number(form.routeId),
        busId: Number(form.busId),
        departureTime: toBackendLocalDateTime(form.departureTime),
        arrivalTime: toBackendLocalDateTime(form.arrivalTime),
        fare: Number(form.fare),
      };
      if (editingTrip) {
        await tripService.updateTrip(editingTrip.id, payload);
        toast.success(`Trip #${editingTrip.id} updated.`);
      } else {
        await tripService.createTrip(payload);
        toast.success('New trip scheduled.');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save trip.'));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (tripId, newStatus) => {
    setStatusUpdatingId(tripId);
    try {
      await tripService.updateTripStatus(tripId, newStatus);
      toast.success(`Trip #${tripId} marked as ${newStatus}.`);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update trip status.'));
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const columns = [
    {
      key: 'id',
      header: 'Trip',
      render: (t) => <span className="font-mono text-xs font-bold">#{t.id}</span>,
    },
    {
      key: 'route',
      header: 'Route',
      render: (t) => {
        const r = routeMap[t.routeId];
        return (
          <span className="font-semibold text-navy-900">
            {r ? `${r.originCity} → ${r.destinationCity}` : `Route #${t.routeId}`}
          </span>
        );
      },
    },
    {
      key: 'bus',
      header: 'Assigned Coach',
      render: (t) => {
        const b = busMap[t.busId];
        return b ? (
          <div>
            <p className="font-medium text-slate-800">{b.model}</p>
            <p className="text-xs font-mono text-slate-500">{b.plateNumber}</p>
          </div>
        ) : (
          `Bus #${t.busId}`
        );
      },
    },
    {
      key: 'schedule',
      header: 'Departure / Arrival',
      render: (t) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-800">{formatDateTime(t.departureTime)}</p>
          <p className="text-slate-500">Arr: {formatDateTime(t.arrivalTime)}</p>
        </div>
      ),
    },
    {
      key: 'fare',
      header: 'Fare',
      render: (t) => (
        <span className="font-bold text-navy-900">{formatCurrency(t.fare)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (t) => <Badge status={t.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (t) => (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => openEditModal(t)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <select
            value={t.status}
            disabled={statusUpdatingId === t.id}
            onChange={(e) => handleStatusChange(t.id, e.target.value)}
            aria-label={`Change status for trip ${t.id}`}
            className="input-field py-1.5 text-xs w-auto"
          >
            <option value="SCHEDULED">SCHEDULED</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="Trip Scheduling"
      subtitle="Assign buses to routes, set departure/arrival windows and fares, and manage trip statuses."
    >
      <div className="space-y-5">
        {error && <ErrorBanner message={error} onRetry={loadData} />}

        <DataTable
          columns={columns}
          data={filteredTrips}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by route city, bus plate, or ID..."
          emptyIcon={CalendarClock}
          emptyTitle="No trips scheduled"
          emptyDescription="Schedule a trip by selecting an active route and bus."
          toolbarExtra={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="input-field py-2 text-xs w-auto"
                aria-label="Filter by trip status"
              >
                <option value="ALL">All Statuses</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
              <Button variant="secondary" size="sm" onClick={loadData}>
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
              <Button size="sm" onClick={openCreateModal}>
                <Plus className="h-3.5 w-3.5" />
                Schedule Trip
              </Button>
            </div>
          }
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTrip ? `Edit Trip #${editingTrip.id}` : 'Schedule New Trip'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="trip-route" className="label-text">
              Route
            </label>
            <select
              id="trip-route"
              value={form.routeId}
              onChange={(e) => setForm((p) => ({ ...p, routeId: e.target.value }))}
              className="input-field"
            >
              <option value="">Select route...</option>
              {(editingTrip ? routes : activeRoutes).map((r) => (
                <option key={r.id} value={r.id}>
                  #{r.id} • {r.originCity} → {r.destinationCity}
                  {!r.active ? ' (Inactive)' : ''}
                </option>
              ))}
            </select>
            {formErrors.routeId && (
              <p className="mt-1 text-xs text-rose-600">{formErrors.routeId}</p>
            )}
          </div>

          <div>
            <label htmlFor="trip-bus" className="label-text">
              Assigned Bus
            </label>
            <select
              id="trip-bus"
              value={form.busId}
              onChange={(e) => setForm((p) => ({ ...p, busId: e.target.value }))}
              className="input-field"
            >
              <option value="">Select bus...</option>
              {(editingTrip ? buses : activeBuses).map((b) => (
                <option key={b.id} value={b.id}>
                  #{b.id} • {b.plateNumber} ({b.model}, {b.seatCapacity} seats)
                  {!b.active ? ' (Inactive)' : ''}
                </option>
              ))}
            </select>
            {formErrors.busId && (
              <p className="mt-1 text-xs text-rose-600">{formErrors.busId}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="trip-departure" className="label-text">
                Departure Time
              </label>
              <input
                id="trip-departure"
                type="datetime-local"
                value={form.departureTime}
                onChange={(e) =>
                  setForm((p) => ({ ...p, departureTime: e.target.value }))
                }
                className="input-field"
              />
              {formErrors.departureTime && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.departureTime}</p>
              )}
            </div>

            <div>
              <label htmlFor="trip-arrival" className="label-text">
                Arrival Time
              </label>
              <input
                id="trip-arrival"
                type="datetime-local"
                value={form.arrivalTime}
                onChange={(e) =>
                  setForm((p) => ({ ...p, arrivalTime: e.target.value }))
                }
                className="input-field"
              />
              {formErrors.arrivalTime && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.arrivalTime}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="trip-fare" className="label-text">
              Standard Fare (ETB)
            </label>
            <input
              id="trip-fare"
              type="number"
              step="0.01"
              min="1"
              value={form.fare}
              onChange={(e) => setForm((p) => ({ ...p, fare: e.target.value }))}
              placeholder="e.g. 650.00"
              className="input-field"
            />
            {formErrors.fare && (
              <p className="mt-1 text-xs text-rose-600">{formErrors.fare}</p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingTrip ? 'Save Changes' : 'Schedule Trip'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
