import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { getRoleDashboardPath } from '../../utils/formatters';

export default function UnauthorizedPage() {
  const { isAuthenticated, role } = useAuth();
  const homePath = isAuthenticated ? getRoleDashboardPath(role) : '/';

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-200">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="mt-6 text-2xl font-extrabold text-navy-900">
          Access Restricted
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Your current account role does not have permission to view this workspace.
          Please return to your authorized dashboard.
        </p>
        <div className="mt-6">
          <Link to={homePath}>
            <Button>
              <ArrowLeft className="h-4 w-4" />
              Return to My Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
