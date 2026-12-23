import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users,
  UserPlus,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Eye,
  EyeOff,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import ErrorBanner from '../../components/common/ErrorBanner';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { authService } from '../../services/authService';
import { extractErrorMessage } from '../../utils/formatters';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Create Agent Modal
  const [agentModalOpen, setAgentModalOpen] = useState(false);
  const [agentForm, setAgentForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [agentErrors, setAgentErrors] = useState({});
  const [creatingAgent, setCreatingAgent] = useState(false);

  // Toggle Status Confirm
  const [statusTarget, setStatusTarget] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await authService.getUsers();
      setUsers(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load user accounts.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        String(u.id).includes(q) ||
        (u.fullName || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, search]);

  const handleCreateAgent = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!agentForm.fullName.trim()) errs.fullName = 'Full name is required.';
    if (!agentForm.email.trim()) {
      errs.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(agentForm.email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    if (!agentForm.password || agentForm.password.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    }
    setAgentErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setCreatingAgent(true);
    try {
      const created = await authService.createAgent({
        fullName: agentForm.fullName.trim(),
        email: agentForm.email.trim(),
        phone: agentForm.phone.trim(),
        password: agentForm.password,
      });
      toast.success(`Agent account created for ${created.fullName}.`);
      setAgentModalOpen(false);
      setAgentForm({ fullName: '', email: '', phone: '', password: '' });
      await loadUsers();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to create agent account.'));
    } finally {
      setCreatingAgent(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!statusTarget) return;
    setUpdatingStatus(true);
    try {
      if (statusTarget.active) {
        await authService.deactivateUser(statusTarget.id);
        toast.success(`Deactivated ${statusTarget.fullName}.`);
      } else {
        await authService.activateUser(statusTarget.id);
        toast.success(`Activated ${statusTarget.fullName}.`);
      }
      setStatusTarget(null);
      await loadUsers();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update user status.'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const columns = [
    {
      key: 'id',
      header: 'ID',
      render: (u) => <span className="font-mono text-xs font-semibold">#{u.id}</span>,
    },
    {
      key: 'fullName',
      header: 'User',
      render: (u) => (
        <div>
          <p className="font-semibold text-navy-900">
            {u.fullName}
            {u.id === currentUser?.id && (
              <span className="ml-2 text-[11px] font-semibold text-brand-600">(You)</span>
            )}
          </p>
          <p className="text-xs text-slate-500">{u.email}</p>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (u) => u.phone || <span className="text-slate-400">—</span>,
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => <Badge status={u.role} />,
    },
    {
      key: 'active',
      header: 'Status',
      render: (u) => <Badge status={u.active ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (u) => {
        const isSelf = u.id === currentUser?.id;
        return u.active ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={isSelf}
            title={isSelf ? 'You cannot deactivate your own account' : 'Deactivate user'}
            onClick={() => setStatusTarget(u)}
            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          >
            <ShieldOff className="h-3.5 w-3.5" />
            Deactivate
          </Button>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setStatusTarget(u)}
            className="text-emerald-700 hover:bg-emerald-50"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Activate
          </Button>
        );
      },
    },
  ];

  return (
    <DashboardLayout
      title="User & Agent Management"
      subtitle="View all accounts, onboard new station agents, and manage account access."
    >
      <div className="space-y-5">
        {error && <ErrorBanner message={error} onRetry={loadUsers} />}

        <DataTable
          columns={columns}
          data={filteredUsers}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by name, email, phone, or ID..."
          emptyIcon={Users}
          emptyTitle="No users found"
          emptyDescription="No accounts match your search filters."
          toolbarExtra={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="input-field py-2 text-xs w-auto"
                aria-label="Filter by role"
              >
                <option value="ALL">All Roles</option>
                <option value="PASSENGER">Passengers</option>
                <option value="AGENT">Agents</option>
                <option value="ADMIN">Administrators</option>
              </select>
              <Button variant="secondary" size="sm" onClick={loadUsers}>
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
              <Button size="sm" onClick={() => setAgentModalOpen(true)}>
                <UserPlus className="h-3.5 w-3.5" />
                Create Agent
              </Button>
            </div>
          }
        />
      </div>

      {/* Create Agent Modal */}
      <Modal
        open={agentModalOpen}
        onClose={() => setAgentModalOpen(false)}
        title="Create Station Agent Account"
        subtitle="Creates a new staff account with the AGENT role."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateAgent} className="space-y-4">
          <div>
            <label htmlFor="agent-name" className="label-text">
              Full Name
            </label>
            <input
              id="agent-name"
              type="text"
              value={agentForm.fullName}
              onChange={(e) =>
                setAgentForm((p) => ({ ...p, fullName: e.target.value }))
              }
              placeholder="Agent full name"
              className="input-field"
            />
            {agentErrors.fullName && (
              <p className="mt-1 text-xs text-rose-600">{agentErrors.fullName}</p>
            )}
          </div>

          <div>
            <label htmlFor="agent-email" className="label-text">
              Email Address
            </label>
            <input
              id="agent-email"
              type="email"
              value={agentForm.email}
              onChange={(e) =>
                setAgentForm((p) => ({ ...p, email: e.target.value }))
              }
              placeholder="agent@swiftroute.com"
              className="input-field"
            />
            {agentErrors.email && (
              <p className="mt-1 text-xs text-rose-600">{agentErrors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="agent-phone" className="label-text">
              Phone Number
            </label>
            <input
              id="agent-phone"
              type="tel"
              value={agentForm.phone}
              onChange={(e) =>
                setAgentForm((p) => ({ ...p, phone: e.target.value }))
              }
              placeholder="+251 911 000 000"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="agent-password" className="label-text">
              Initial Password (min. 8 chars)
            </label>
            <div className="relative">
              <input
                id="agent-password"
                type={showPassword ? 'text' : 'password'}
                value={agentForm.password}
                onChange={(e) =>
                  setAgentForm((p) => ({ ...p, password: e.target.value }))
                }
                placeholder="At least 8 characters"
                className="input-field pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {agentErrors.password && (
              <p className="mt-1 text-xs text-rose-600">{agentErrors.password}</p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setAgentModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={creatingAgent}>
              Create Agent
            </Button>
          </div>
        </form>
      </Modal>

      {/* Activate / Deactivate User Confirm */}
      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleConfirmToggle}
        loading={updatingStatus}
        variant={statusTarget?.active ? 'danger' : 'success'}
        title={statusTarget?.active ? 'Deactivate Account' : 'Activate Account'}
        message={
          statusTarget
            ? statusTarget.active
              ? `Deactivate ${statusTarget.fullName} (${statusTarget.email})? They will immediately lose access to the API.`
              : `Re-activate ${statusTarget.fullName} (${statusTarget.email})?`
            : ''
        }
        confirmText={statusTarget?.active ? 'Deactivate' : 'Activate'}
      />
    </DashboardLayout>
  );
}
