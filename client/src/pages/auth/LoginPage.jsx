import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ArrowRight } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import Button from '../../components/common/Button';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage, getRoleDashboardPath } from '../../utils/formatters';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const infoNotice = location.state?.notice || '';
  const registeredEmail = location.state?.registeredEmail || '';

  useState(() => {
    if (registeredEmail && !email) {
      setEmail(registeredEmail);
    }
  });

  const validate = () => {
    const next = {};
    if (!email.trim()) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (!password) {
      next.password = 'Password is required.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      toast.success(`Welcome back, ${user.fullName}!`);

      const defaultDest = getRoleDashboardPath(user.role);
      const fromLocation = location.state?.from;
      const fromPath = fromLocation
        ? `${fromLocation.pathname || ''}${fromLocation.search || ''}`
        : null;

      // Only honor `from` if it matches the authenticated user's role area
      if (
        fromPath &&
        ((user.role === 'PASSENGER' && fromPath.startsWith('/passenger')) ||
          (user.role === 'AGENT' && fromPath.startsWith('/agent')) ||
          (user.role === 'ADMIN' && fromPath.startsWith('/admin')))
      ) {
        navigate(fromPath, { replace: true });
      } else {
        navigate(defaultDest, { replace: true });
      }
    } catch (err) {
      setApiError(extractErrorMessage(err, 'Unable to sign in. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-7xl items-center justify-center px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
        <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white p-6 sm:p-10 shadow-elevated ring-1 ring-slate-200/80">
          <h1 className="text-2xl font-extrabold text-navy-900">Welcome Back</h1>
            <p className="mt-1 text-sm text-slate-500">
              Enter your credentials to access your SwiftRoute account.
            </p>

            {infoNotice && (
              <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-xs font-medium text-brand-800">
                {infoNotice}
              </div>
            )}

            {registeredEmail && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                Account created successfully! Please sign in with your email and password.
              </div>
            )}

            {apiError && (
              <div className="mt-4">
                <ErrorBanner message={apiError} />
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div>
                <label htmlFor="login-email" className="label-text">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={`input-field pl-10 ${errors.email ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10' : ''}`}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="login-password" className="label-text">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={`input-field pl-10 pr-10 ${errors.password ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.password}</p>
                )}
              </div>

              <Button type="submit" size="lg" loading={submitting} className="w-full">
                Sign In
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              New passenger?{' '}
              <Link
                to="/register"
                className="font-semibold text-brand-600 hover:text-brand-700"
              >
                Create an account
              </Link>
            </p>
        </div>
      </div>
    </PublicLayout>
  );
}
