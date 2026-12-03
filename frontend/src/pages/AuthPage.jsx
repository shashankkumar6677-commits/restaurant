import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, MailCheck, ShieldCheck, UserPlus } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

function buildRedirectTarget(nextRaw, openTicket) {
  const safeNext = nextRaw && nextRaw.startsWith('/') ? nextRaw : '/';
  if (!openTicket) return safeNext;
  const parsed = new URL(safeNext, 'http://localhost');
  parsed.searchParams.set('openTicket', '1');
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <span id={id} className="mt-1 flex items-center gap-1 text-xs font-bold text-[#000000]">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </span>
  );
}

export function AuthPage({ mode = 'login' }) {
  const isRegisterDefault = mode === 'register';
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { saveSession } = useAuth();
  const { totalCount, subtotal } = useCart();

  // step: 'login' | 'register' | 'verify-otp' | 'forgot' | 'reset-otp'
  const [step, setStep] = useState(isRegisterDefault ? 'register' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmPasswordRef = useRef(null);
  const otpRef = useRef(null);
  const newPasswordRef = useRef(null);

  const nextUrl = searchParams.get('next') || '/';
  const openTicket = searchParams.get('openTicket') === '1';

  function clearFieldError(field) {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  }

  function finishSignIn(data) {
    saveSession(data.token, data.user);
    if (data.user.role === 'staff' && !searchParams.get('next')) {
      navigate('/staff/menu');
    } else {
      navigate(buildRedirectTarget(nextUrl, openTicket));
    }
  }

  function validateCredentials() {
    const errors = {};
    if (step === 'register' && name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address';
    }
    if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    } else if (step === 'register' && !/(?=.*[A-Za-z])(?=.*\d)/.test(password)) {
      errors.password = 'Password must include at least one letter and one number';
    }
    if (step === 'register' && password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    return errors;
  }

  async function handleCredentialSubmit(e) {
    e.preventDefault();
    const clientErrors = validateCredentials();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setError('Please fix the highlighted fields.');
      if (clientErrors.name) nameRef.current?.focus();
      else if (clientErrors.email) emailRef.current?.focus();
      else if (clientErrors.password) passwordRef.current?.focus();
      else if (clientErrors.confirmPassword) confirmPasswordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setError('');
    setInfoMessage('');
    setFieldErrors({});

    try {
      const endpoint = step === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body =
        step === 'register'
          ? { name: name.trim(), email: email.trim(), password }
          : { email: email.trim(), password };
      const data = await apiRequest(endpoint, { method: 'POST', body });

      if (data.requiresVerification) {
        setEmail(data.email || email.trim().toLowerCase());
        setOtp('');
        setInfoMessage(data.message || 'Enter the 6-digit OTP sent to your email.');
        setStep('verify-otp');
        requestAnimationFrame(() => otpRef.current?.focus());
        return;
      }

      finishSignIn(data);
    } catch (err) {
      if (err.data?.requiresVerification) {
        setEmail(err.data.email || email.trim().toLowerCase());
        setOtp('');
        setError('');
        setInfoMessage(err.message);
        setStep('verify-otp');
        requestAnimationFrame(() => otpRef.current?.focus());
        return;
      }
      setError(err.message);
      setFieldErrors(err.fields || {});
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) {
      setFieldErrors({ otp: 'Enter the 6-digit numeric OTP from your email' });
      setError('Please enter a valid 6-digit verification code.');
      otpRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      const data = await apiRequest('/api/auth/verify-otp', {
        method: 'POST',
        body: { email: email.trim(), otp: otp.trim() },
      });
      finishSignIn(data);
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendOtp(purpose = 'register') {
    setResending(true);
    setError('');
    try {
      const data = await apiRequest('/api/auth/resend-otp', {
        method: 'POST',
        body: { email: email.trim(), purpose },
      });
      setInfoMessage(data.message || 'A fresh 6-digit code was sent to your email.');
    } catch (err) {
      setError(err.message);
    } finally {
      setResending(false);
    }
  }

  async function handleForgotSubmit(e) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldErrors({ email: 'Please enter a valid email address' });
      setError('Enter your registered email address.');
      emailRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      const data = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: { email: email.trim() },
      });
      setInfoMessage(data.message);
      setOtp('');
      setNewPassword('');
      setConfirmNewPassword('');
      setStep('reset-otp');
      requestAnimationFrame(() => otpRef.current?.focus());
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!/^\d{6}$/.test(otp.trim())) {
      errs.otp = 'Enter the 6-digit reset code';
    }
    if (newPassword.length < 6 || !/(?=.*[A-Za-z])(?=.*\d)/.test(newPassword)) {
      errs.newPassword = 'Password must be >= 6 chars with a letter and number';
    }
    if (newPassword !== confirmNewPassword) {
      errs.confirmNewPassword = 'Passwords do not match';
    }
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setError('Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      const data = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: { email: email.trim(), otp: otp.trim(), newPassword },
      });
      setInfoMessage(data.message || 'Password updated. Please sign in.');
      setPassword('');
      setStep('login');
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
    } finally {
      setSubmitting(false);
    }
  }

  const headerMeta = {
    login: {
      icon: KeyRound,
      title: 'Sign In to Malabar Counter',
      subtitle: 'Sign in as a diner or kitchen staff member using your verified account.',
    },
    register: {
      icon: UserPlus,
      title: 'Create Diner Account',
      subtitle: 'Use a real email address — we will send a 6-digit OTP to verify it.',
    },
    'verify-otp': {
      icon: MailCheck,
      title: 'Verify Your Email',
      subtitle: `Enter the 6-digit OTP sent to ${email || 'your email'}.`,
    },
    forgot: {
      icon: ShieldCheck,
      title: 'Reset Password',
      subtitle: 'Enter your real email address to receive a 6-digit password reset OTP.',
    },
    'reset-otp': {
      icon: ShieldCheck,
      title: 'Enter Reset OTP',
      subtitle: `Enter the 6-digit OTP sent to ${email} and choose a new password.`,
    },
  }[step];

  const HeaderIcon = headerMeta.icon;

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="overflow-hidden rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0]">
        <div className="noir-texture border-b border-[#5C4E4E] px-6 py-5 text-[#D1D0D0]">
          <div className="flex items-center gap-2.5">
            <HeaderIcon className="h-5 w-5 text-[#D1D0D0]" />
            <h1 className="font-display text-2xl font-extrabold tracking-tight uppercase">
              {headerMeta.title}
            </h1>
          </div>
          <p className="mt-1 text-sm text-[#D1D0D0]">{headerMeta.subtitle}</p>
        </div>

        <div className="space-y-4 p-6">
          {openTicket && totalCount > 0 && (
            <div
              role="status"
              className="rounded-[4px] border border-[#5C4E4E] bg-[#988686] px-3 py-2 text-xs font-bold text-[#000000]"
            >
              Your ticket ({totalCount} {totalCount === 1 ? 'item' : 'items'} · ₹{subtotal}) is
              saved — sign in to finish submitting.
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-[4px] border border-[#000000] bg-[#988686] px-3 py-2.5 text-xs font-bold text-[#000000]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{infoMessage}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[4px] border-2 border-[#000000] bg-[#5C4E4E] px-3 py-2.5 text-sm font-semibold text-[#D1D0D0]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {(step === 'login' || step === 'register') && (
            <form noValidate onSubmit={handleCredentialSubmit} className="space-y-4">
              {step === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-sm font-bold text-[#000000]">
                    Full Name
                  </label>
                  <input
                    ref={nameRef}
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      clearFieldError('name');
                    }}
                    placeholder="Meera Nair"
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? 'auth-name-error' : undefined}
                    className="mt-1.5 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm font-normal text-[#000000] placeholder:text-[#5C4E4E]"
                  />
                  <FieldError id="auth-name-error" message={fieldErrors.name} />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-sm font-bold text-[#000000]">
                  Email Address
                </label>
                <input
                  ref={emailRef}
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  placeholder="you@gmail.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
                  className="mt-1.5 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm font-normal text-[#000000] placeholder:text-[#5C4E4E]"
                />
                <FieldError id="auth-email-error" message={fieldErrors.email} />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="auth-password" className="block text-sm font-bold text-[#000000]">
                    Password
                  </label>
                  {step === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setInfoMessage('');
                        setFieldErrors({});
                        setStep('forgot');
                      }}
                      className="inline-flex min-h-[44px] items-center text-xs font-bold text-[#5C4E4E] underline hover:text-[#000000]"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative mt-1">
                  <input
                    ref={passwordRef}
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={step === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('password');
                    }}
                    placeholder="At least 6 chars with letter & number"
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
                    className="min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] py-2 pr-12 pl-3 text-sm font-normal text-[#000000] placeholder:text-[#5C4E4E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-0 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[4px] text-[#5C4E4E] hover:text-[#000000]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <FieldError id="auth-password-error" message={fieldErrors.password} />
              </div>

              {step === 'register' && (
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="block text-sm font-bold text-[#000000]"
                  >
                    Confirm Password
                  </label>
                  <input
                    ref={confirmPasswordRef}
                    id="auth-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      clearFieldError('confirmPassword');
                    }}
                    placeholder="Re-enter your password"
                    aria-invalid={Boolean(fieldErrors.confirmPassword)}
                    aria-describedby={
                      fieldErrors.confirmPassword ? 'auth-confirm-password-error' : undefined
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm font-normal text-[#000000] placeholder:text-[#5C4E4E]"
                  />
                  <FieldError
                    id="auth-confirm-password-error"
                    message={fieldErrors.confirmPassword}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full rounded-[4px] bg-[#000000] px-4 py-2.5 text-sm font-bold text-[#D1D0D0] transition-colors hover:bg-[#5C4E4E] disabled:opacity-60"
              >
                {submitting
                  ? step === 'register'
                    ? 'Sending Verification OTP...'
                    : 'Signing In...'
                  : step === 'register'
                  ? 'Register & Send OTP'
                  : 'Sign In'}
              </button>

              <p className="border-t border-[#988686] pt-3 text-center text-sm text-[#5C4E4E]">
                {step === 'register' ? (
                  <>
                    Already have an account?{' '}
                    <Link
                      to={`/login${location.search}`}
                      onClick={() => {
                        setError('');
                        setFieldErrors({});
                        setStep('login');
                      }}
                      className="inline-flex min-h-[44px] items-center font-bold text-[#000000] underline"
                    >
                      Sign In
                    </Link>
                  </>
                ) : (
                  <>
                    New diner?{' '}
                    <Link
                      to={`/register${location.search}`}
                      onClick={() => {
                        setError('');
                        setFieldErrors({});
                        setStep('register');
                      }}
                      className="inline-flex min-h-[44px] items-center font-bold text-[#000000] underline"
                    >
                      Create an account
                    </Link>
                  </>
                )}
              </p>
            </form>
          )}

          {step === 'verify-otp' && (
            <form noValidate onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label htmlFor="auth-otp" className="block text-sm font-bold text-[#000000]">
                  6-Digit Verification Code
                </label>
                <input
                  ref={otpRef}
                  id="auth-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, ''));
                    clearFieldError('otp');
                  }}
                  placeholder="123456"
                  aria-invalid={Boolean(fieldErrors.otp)}
                  aria-describedby={fieldErrors.otp ? 'auth-otp-error' : undefined}
                  className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-center text-lg font-bold tracking-[0.35em] text-[#000000]"
                />
                <FieldError id="auth-otp-error" message={fieldErrors.otp} />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full rounded-[4px] bg-[#000000] px-4 py-2.5 text-sm font-bold text-[#D1D0D0] hover:bg-[#5C4E4E] disabled:opacity-60"
              >
                {submitting ? 'Verifying...' : 'Verify & Activate Account'}
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#988686] pt-3">
                <button
                  type="button"
                  disabled={resending}
                  onClick={() => handleResendOtp('register')}
                  className="min-h-[44px] text-xs font-bold text-[#000000] underline disabled:opacity-50"
                >
                  {resending ? 'Resending...' : 'Resend OTP'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setInfoMessage('');
                    setStep('login');
                  }}
                  className="min-h-[44px] text-xs font-bold text-[#5C4E4E] underline hover:text-[#000000]"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

          {step === 'forgot' && (
            <form noValidate onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="block text-sm font-bold text-[#000000]">
                  Registered Email Address
                </label>
                <input
                  ref={emailRef}
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  placeholder="you@gmail.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  className="mt-1.5 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm text-[#000000]"
                />
                <FieldError id="forgot-email-error" message={fieldErrors.email} />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full rounded-[4px] bg-[#000000] px-4 py-2.5 text-sm font-bold text-[#D1D0D0] hover:bg-[#5C4E4E] disabled:opacity-60"
              >
                {submitting ? 'Sending Reset Code...' : 'Send Password Reset OTP'}
              </button>

              <div className="border-t border-[#988686] pt-3 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setInfoMessage('');
                    setStep('login');
                  }}
                  className="min-h-[44px] text-xs font-bold text-[#000000] underline"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

          {step === 'reset-otp' && (
            <form noValidate onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <label htmlFor="reset-otp" className="block text-sm font-bold text-[#000000]">
                  6-Digit Reset OTP
                </label>
                <input
                  ref={otpRef}
                  id="reset-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, ''));
                    clearFieldError('otp');
                  }}
                  placeholder="123456"
                  className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-center text-lg font-bold tracking-[0.35em] text-[#000000]"
                />
                <FieldError id="reset-otp-error" message={fieldErrors.otp} />
              </div>

                <div>
                  <label htmlFor="reset-new-password" className="block text-sm font-bold text-[#000000]">
                    New Password
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      ref={newPasswordRef}
                      id="reset-new-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        clearFieldError('newPassword');
                      }}
                      placeholder="At least 6 chars with letter & number"
                      aria-invalid={Boolean(fieldErrors.newPassword)}
                      aria-describedby={fieldErrors.newPassword ? 'reset-password-error' : undefined}
                      className="min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] py-2 pr-12 pl-3 text-sm text-[#000000]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-pressed={showPassword}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-0 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[4px] text-[#5C4E4E] hover:text-[#000000]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <FieldError id="reset-password-error" message={fieldErrors.newPassword} />
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-sm font-bold text-[#000000]"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="reset-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={(e) => {
                    setConfirmNewPassword(e.target.value);
                    clearFieldError('confirmNewPassword');
                  }}
                  placeholder="Re-enter your new password"
                  aria-invalid={Boolean(fieldErrors.confirmNewPassword)}
                  aria-describedby={
                    fieldErrors.confirmNewPassword ? 'reset-confirm-password-error' : undefined
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm text-[#000000]"
                />
                <FieldError
                  id="reset-confirm-password-error"
                  message={fieldErrors.confirmNewPassword}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full rounded-[4px] bg-[#000000] px-4 py-2.5 text-sm font-bold text-[#D1D0D0] hover:bg-[#5C4E4E] disabled:opacity-60"
              >
                {submitting ? 'Updating Password...' : 'Reset Password'}
              </button>
            </form>
          )}

          <div className="text-center">
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center text-xs font-bold text-[#5C4E4E] underline hover:text-[#000000]"
            >
              Back to Menu
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
