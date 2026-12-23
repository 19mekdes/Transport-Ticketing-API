import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Map,
  Plus,
  Pencil,
  RefreshCw,
  Power,
  PowerOff,
  ArrowRight,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import ErrorBanner from '../../components/common/ErrorBanner';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../hooks/useToast';
import { routeService } from '../../services/routeService';
import { extractErrorMessage } from '../../utils/formatters';

export default function AdminRoutesPage() {
  const toast = useToast();

  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState(null);
  const [form, setForm] = useState({ originCity: '', destinationCity: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const loadRoutes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await routeService.getAllRoutes();
      setRoutes(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load routes.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoutes();
  }, [loadRoutes]);

  const filteredRoutes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return routes;
    return routes.filter(
      (r) =>
        String(r.id).includes(q) ||
        (r.originCity || '').toLowerCase().includes(q) ||
        (r.destinationCity || '').toLowerCase().includes(q)
    );
  }, [routes, search]);

  const openCreateModal = () => {
    setEditingRoute(null);
    setForm({ originCity: '', destinationCity: '' });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (route) => {
    setEditingRoute(route);
    setForm({
      originCity: route.originCity || '',
      destinationCity: route.destinationCity || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    const orig = form.originCity.trim();
    const dest = form.destinationCity.trim();

    if (!orig) errs.originCity = 'Origin city is required.';
    else if (orig.length > 100) errs.originCity = 'Cannot exceed 100 characters.';

    if (!dest) errs.destinationCity = 'Destination city is required.';
    else if (dest.length > 100) errs.destinationCity = 'Cannot exceed 100 characters.';
    else if (orig && orig.toLowerCase() === dest.toLowerCase()) {
      errs.destinationCity = 'Origin and destination cannot be the same.';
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
        originCity: form.originCity.trim(),
        destinationCity: form.destinationCity.trim(),
      };
      if (editingRoute) {
        await routeService.updateRoute(editingRoute.id, payload);
        toast.success('Route updated successfully.');
      } else {
        await routeService.createRoute(payload);
        toast.success('New route created successfully.');
      }
      setModalOpen(false);
      await loadRoutes();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not save route.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    try {
      if (toggleTarget.active) {
        await routeService.deactivateRoute(toggleTarget.id);
        toast.success('Route deactivated.');
      } else {
        await routeService.activateRoute(toggleTarget.id);
        toast.success('Route activated.');
      }
      setToggleTarget(null);
      await loadRoutes();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to change route status.'));
    } finally {
      setToggling(false);
    }
  };

  const columns = [
    {
      key: 'id',
      header: 'ID',
      render: (r) => <span className="font-mono text-xs font-semibold">#{r.id}</span>,
    },
    {
      key: 'corridor',
      header: 'Corridor',
      render: (r) => (
        <div className="flex items-center gap-2 font-semibold text-navy-900">
          <span>{r.originCity}</span>
          <ArrowRight className="h-4 w-4 text-brand-500" />
          <span>{r.destinationCity}</span>
        </div>
      ),
    },
    {
      key: 'originCity',
      header: 'Origin City',
    },
    {
      key: 'destinationCity',
      header: 'Destination City',
    },
    {
      key: 'active',
      header: 'Status',
      render: (r) => <Badge status={r.active ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => openEditModal(r)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          {r.active ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setToggleTarget(r)}
              className="text-rose-600 hover:bg-rose-50"
            >
              <PowerOff className="h-3.5 w-3.5" />
              Deactivate
            </Button>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setToggleTarget(r)}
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
      title="Route Management"
      subtitle="Configure origin and destination city corridors across the network."
    >
      <div className="space-y-5">
        {error && <ErrorBanner message={error} onRetry={loadRoutes} />}

        <DataTable
          columns={columns}
          data={filteredRoutes}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search routes by city or ID..."
          emptyIcon={Map}
          emptyTitle="No routes configured"
          emptyDescription="Create your first intercity route to begin scheduling trips."
          toolbarExtra={
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={loadRoutes}>
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
              <Button size="sm" onClick={openCreateModal}>
                <Plus className="h-3.5 w-3.5" />
                Add Route
              </Button>
            </div>
          }
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRoute ? `Edit Route #${editingRoute.id}` : 'Create New Route'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="route-origin" className="label-text">
              Origin City
            </label>
            <input
              id="route-origin"
              type="text"
              value={form.originCity}
              onChange={(e) => setForm((p) => ({ ...p, originCity: e.target.value }))}
              placeholder="e.g. Addis Ababa"
              className="input-field"
            />
            {formErrors.originCity && (
              <p className="mt-1 text-xs text-rose-600">{formErrors.originCity}</p>
            )}
          </div>

          <div>
            <label htmlFor="route-destination" className="label-text">
              Destination City
            </label>
            <input
              id="route-destination"
              type="text"
              value={form.destinationCity}
              onChange={(e) =>
                setForm((p) => ({ ...p, destinationCity: e.target.value }))
              }
              placeholder="e.g. Bahir Dar"
              className="input-field"
            />
            {formErrors.destinationCity && (
              <p className="mt-1 text-xs text-rose-600">{formErrors.destinationCity}</p>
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
              {editingRoute ? 'Save Changes' : 'Create Route'}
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
        title={toggleTarget?.active ? 'Deactivate Route' : 'Activate Route'}
        message={
          toggleTarget
            ? `${toggleTarget.active ? 'Deactivate' : 'Activate'} route ${toggleTarget.originCity} → ${toggleTarget.destinationCity}?`
            : ''
        }
        confirmText={toggleTarget?.active ? 'Deactivate' : 'Activate'}
      />
    </DashboardLayout>
  );
}
