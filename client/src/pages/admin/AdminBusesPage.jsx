import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bus, Plus, Pencil, RefreshCw, Power, PowerOff } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import ErrorBanner from '../../components/common/ErrorBanner';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../hooks/useToast';
import { busService } from '../../services/busService';
import { extractErrorMessage } from '../../utils/formatters';

export default function AdminBusesPage() {
  const toast = useToast();

  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBus, setEditingBus] = useState(null);
  const [form, setForm] = useState({
    plateNumber: '',
    model: '',
    seatCapacity: '44',
  });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const loadBuses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await busService.getAllBuses();
      setBuses(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load fleet vehicles.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBuses();
  }, [loadBuses]);

  const filteredBuses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return buses;
    return buses.filter(
      (b) =>
        String(b.id).includes(q) ||
        (b.plateNumber || '').toLowerCase().includes(q) ||
        (b.model || '').toLowerCase().includes(q)
    );
  }, [buses, search]);

  const openCreateModal = () => {
    setEditingBus(null);
    setForm({ plateNumber: '', model: '', seatCapacity: '44' });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (bus) => {
    setEditingBus(bus);
    setForm({
      plateNumber: bus.plateNumber || '',
      model: bus.model || '',
      seatCapacity: String(bus.seatCapacity || ''),
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    const plate = form.plateNumber.trim();
    const model = form.model.trim();
    const cap = Number(form.seatCapacity);

    if (!plate) errs.plateNumber = 'Plate number is required.';
    else if (plate.length > 30) errs.plateNumber = 'Cannot exceed 30 characters.';

    if (model.length > 100) errs.model = 'Cannot exceed 100 characters.';

    if (!Number.isInteger(cap) || cap <= 0) {
      errs.seatCapacity = 'Seat capacity must be a positive whole number.';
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
        plateNumber: form.plateNumber.trim(),
        model: form.model.trim(),
        seatCapacity: Number(form.seatCapacity),
      };
      if (editingBus) {
        await busService.updateBus(editingBus.id, payload);
        toast.success('Bus updated successfully.');
      } else {
        await busService.createBus(payload);
        toast.success('New bus added to fleet.');
      }
      setModalOpen(false);
      await loadBuses();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not save bus details.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    try {
      if (toggleTarget.active) {
        await busService.deactivateBus(toggleTarget.id);
        toast.success('Bus deactivated.');
      } else {
        await busService.activateBus(toggleTarget.id);
        toast.success('Bus activated.');
      }
      setToggleTarget(null);
      await loadBuses();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to change bus status.'));
    } finally {
      setToggling(false);
    }
  };

  const columns = [
    {
      key: 'id',
      header: 'ID',
      render: (b) => <span className="font-mono text-xs font-semibold">#{b.id}</span>,
    },
    {
      key: 'plateNumber',
      header: 'Plate Number',
      render: (b) => (
        <span className="rounded-lg bg-navy-900/5 px-2.5 py-1 font-mono text-xs font-bold text-navy-900">
          {b.plateNumber}
        </span>
      ),
    },
    {
      key: 'model',
      header: 'Coach Model',
      render: (b) => <span className="font-semibold text-slate-800">{b.model || '—'}</span>,
    },
    {
      key: 'seatCapacity',
      header: 'Seat Capacity',
      render: (b) => <span className="font-semibold">{b.seatCapacity} seats</span>,
    },
    {
      key: 'active',
      header: 'Status',
      render: (b) => <Badge status={b.active ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (b) => (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => openEditModal(b)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          {b.active ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setToggleTarget(b)}
              className="text-rose-600 hover:bg-rose-50"
            >
              <PowerOff className="h-3.5 w-3.5" />
              Deactivate
            </Button>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setToggleTarget(b)}
              className="text-emerald-700 hover:bg-emerald-50"
            >
              <Power className="h-3.5 w-3.5" />
              Activate
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="Bus Fleet Management"
      subtitle="Register coaches, update seating capacities, and toggle operational status."
    >
      <div className="space-y-5">
        {error && <ErrorBanner message={error} onRetry={loadBuses} />}

        <DataTable
          columns={columns}
          data={filteredBuses}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by plate number, model, or ID..."
          emptyIcon={Bus}
          emptyTitle="No fleet buses registered"
          emptyDescription="Add a coach bus to start assigning trips."
          toolbarExtra={
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={loadBuses}>
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
              <Button size="sm" onClick={openCreateModal}>
                <Plus className="h-3.5 w-3.5" />
                Add Bus
              </Button>
            </div>
          }
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBus ? `Edit Bus #${editingBus.id}` : 'Register New Bus'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="bus-plate" className="label-text">
              Plate Number
            </label>
            <input
              id="bus-plate"
              type="text"
              value={form.plateNumber}
              onChange={(e) => setForm((p) => ({ ...p, plateNumber: e.target.value }))}
              placeholder="e.g. ET-3-45821"
              className="input-field"
            />
            {formErrors.plateNumber && (
              <p className="mt-1 text-xs text-rose-600">{formErrors.plateNumber}</p>
            )}
          </div>

          <div>
            <label htmlFor="bus-model" className="label-text">
              Coach Model
            </label>
            <input
              id="bus-model"
              type="text"
              value={form.model}
              onChange={(e) => setForm((p) => ({ ...p, model: e.target.value }))}
              placeholder="e.g. Yutong ZK6122H9"
              className="input-field"
            />
            {formErrors.model && (
              <p className="mt-1 text-xs text-rose-600">{formErrors.model}</p>
            )}
          </div>

          <div>
            <label htmlFor="bus-capacity" className="label-text">
              Seat Capacity
            </label>
            <input
              id="bus-capacity"
              type="number"
              min="1"
              value={form.seatCapacity}
              onChange={(e) => setForm((p) => ({ ...p, seatCapacity: e.target.value }))}
              className="input-field"
            />
            {formErrors.seatCapacity && (
              <p className="mt-1 text-xs text-rose-600">{formErrors.seatCapacity}</p>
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
              {editingBus ? 'Save Changes' : 'Register Bus'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleConfirmToggle}
        loading={toggling}
        variant={toggleTarget?.active ? 'danger' : 'success'}
        title={toggleTarget?.active ? 'Deactivate Bus' : 'Activate Bus'}
        message={
          toggleTarget
            ? `${toggleTarget.active ? 'Deactivate' : 'Activate'} bus ${toggleTarget.plateNumber} (${toggleTarget.model})?`
            : ''
        }
        confirmText={toggleTarget?.active ? 'Deactivate' : 'Activate'}
      />
    </DashboardLayout>
  );
}
