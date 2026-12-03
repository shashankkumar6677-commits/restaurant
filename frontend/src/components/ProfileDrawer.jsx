import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BadgeCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  LogOut,
  ReceiptText,
  Settings,
  Trash2,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog.js';
import { ConfirmDialog } from './ConfirmDialog.jsx';

export function ProfileDrawer({ isOpen, onClose }) {
  const { user, token, updateUser, logout } = useAuth();
  const [name, setName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const [confirmAction, setConfirmAction] = useState(''); // '' | 'logout' | 'delete'

  const dialogRef = useAccessibleDialog(isOpen && !confirmAction, onClose);

  useEffect(() => {
    if (isOpen && user) {
      setName(user.name || '');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setStatusMessage('');
      setError('');
      setFieldErrors({});
      setDeletePassword('');
      setDeleteError('');
      setConfirmAction('');
    }
    // Only reset drawer state when opening, not when user updates after saving
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen || !user) return null;

  const isStaff = user.role === 'staff';

  async function handleSaveProfile(e) {
    e.preventDefault();
    const trimmed = name.trim();
    const errs = {};
    if (trimmed.length < 2) {
      errs.name = 'Name must be at least 2 characters';
    }
    if (newPassword) {
      if (!currentPassword) {
        errs.currentPassword = 'Enter your current password to change password';
      }
      if (newPassword.length < 6 || !/(?=.*[A-Za-z])(?=.*\d)/.test(newPassword)) {
        errs.newPassword = 'New password must be >= 6 chars with a letter and number';
      }
      if (newPassword !== confirmNewPassword) {
        errs.confirmNewPassword = 'New passwords do not match';
      }
    }
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setError('Please fix the highlighted fields.');
      return;
    }

    setSaving(true);
    setError('');
    setStatusMessage('');
    setFieldErrors({});
    try {
      const data = await apiRequest('/api/auth/profile', {
        method: 'PATCH',
        token,
        body: {
          name: trimmed,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        },
      });
      updateUser(data.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setStatusMessage(data.message || 'Account settings updated.');
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
    } finally {
      setSaving(false);
    }
  }

  function handleRequestDelete(e) {
    e.preventDefault();
    if (!deletePassword) {
      setDeleteError('Enter your current password to delete your account.');
      return;
    }
    setDeleteError('');
    setConfirmAction('delete');
  }

  async function handleConfirmDelete() {
    setDeleting(true);
    setDeleteError('');
    try {
      await apiRequest('/api/auth/account', {
        method: 'DELETE',
        token,
        body: { currentPassword: deletePassword },
      });
      setConfirmAction('');
      onClose();
      logout();
    } catch (err) {
      setConfirmAction('');
      setDeleteError(err.message || 'Could not delete account.');
    } finally {
      setDeleting(false);
    }
  }

  function handleConfirmLogout() {
    setConfirmAction('');
    onClose();
    logout();
  }

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex justify-end bg-[#000000]/55"
        onClick={(e) => {
          if (e.target === e.currentTarget && !confirmAction) {
            onClose();
          }
        }}
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="Account Settings"
          className="flex h-full w-full max-w-md flex-col border-l border-[#5C4E4E] bg-[#D1D0D0]"
        >
          {/* Header */}
          <div className="noir-texture flex items-center justify-between border-b border-[#5C4E4E] px-5 py-4 text-[#D1D0D0]">
            <div className="flex items-center gap-2.5">
              <User className="h-5 w-5" />
              <div>
                <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
                  Account &amp; Profile
                </h2>
                <p className="text-xs text-[#D1D0D0]">
                  Manage your details, orders, and security
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close account settings"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] border border-[#D1D0D0]/50 bg-[#000000] text-[#D1D0D0] hover:bg-[#988686] hover:text-[#000000]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
            {/* Identity & Quick Links */}
            <section className="rounded-[4px] border border-[#5C4E4E] bg-[#988686] p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-extrabold text-[#000000]">
                    {user.name}
                  </p>
                  <p className="truncate text-xs font-medium text-[#000000]">
                    {user.email}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-[#000000] bg-[#D1D0D0] px-2 py-0.5 text-[11px] font-bold uppercase text-[#000000]">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  <span>{user.isVerified ? 'Verified' : 'Pending'}</span>
                </span>
              </div>
              <p className="mt-2 font-mono-tabular text-xs font-bold uppercase text-[#000000]">
                Role: {isStaff ? 'Kitchen Staff' : 'Diner'}
              </p>

              <div className="mt-3 flex flex-wrap gap-2 border-t border-[#5C4E4E] pt-3">
                <Link
                  to="/orders"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[4px] border border-[#000000] bg-[#D1D0D0] px-3 py-1.5 text-xs font-bold text-[#000000] hover:bg-[#000000] hover:text-[#D1D0D0]"
                >
                  <ReceiptText className="h-3.5 w-3.5" />
                  <span>Order Tickets</span>
                </Link>
                {isStaff && (
                  <Link
                    to="/staff/menu"
                    onClick={onClose}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[4px] border border-[#000000] bg-[#D1D0D0] px-3 py-1.5 text-xs font-bold text-[#000000] hover:bg-[#000000] hover:text-[#D1D0D0]"
                  >
                    <UtensilsCrossed className="h-3.5 w-3.5" />
                    <span>Menu Console</span>
                  </Link>
                )}
              </div>
            </section>

            {/* Edit Account Form */}
            <form
              noValidate
              onSubmit={handleSaveProfile}
              className="space-y-3 rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] p-4"
            >
              <div className="flex items-center gap-2 border-b border-[#988686] pb-2">
                <Settings className="h-4 w-4 text-[#000000]" />
                <h3 className="font-display text-sm font-extrabold uppercase text-[#000000]">
                  Edit Account
                </h3>
              </div>

              {statusMessage && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-[4px] border border-[#000000] bg-[#988686] px-3 py-2 text-xs font-bold text-[#000000]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-[4px] border-2 border-[#000000] bg-[#5C4E4E] px-3 py-2 text-xs font-semibold text-[#D1D0D0]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label htmlFor="profile-name" className="block text-xs font-bold text-[#000000]">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFieldErrors((p) => (p.name ? { ...p, name: '' } : p));
                  }}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'profile-name-error' : undefined}
                  className="mt-1 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm text-[#000000]"
                />
                {fieldErrors.name && (
                  <span
                    id="profile-name-error"
                    className="mt-1 flex items-center gap-1 text-xs font-bold text-[#000000]"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{fieldErrors.name}</span>
                  </span>
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-current-password"
                  className="block text-xs font-bold text-[#000000]"
                >
                  Current Password (optional, to change password)
                </label>
                <div className="relative mt-1">
                  <input
                    id="profile-current-password"
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      setFieldErrors((p) =>
                        p.currentPassword ? { ...p, currentPassword: '' } : p
                      );
                    }}
                    placeholder="Current password"
                    aria-invalid={Boolean(fieldErrors.currentPassword)}
                    aria-describedby={
                      fieldErrors.currentPassword ? 'profile-current-password-error' : undefined
                    }
                    className="min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] py-2 pr-12 pl-3 text-sm text-[#000000] placeholder:text-[#5C4E4E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((v) => !v)}
                    aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                    className="absolute top-1/2 right-0 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center text-[#5C4E4E] hover:text-[#000000]"
                  >
                    {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.currentPassword && (
                  <span
                    id="profile-current-password-error"
                    className="mt-1 flex items-center gap-1 text-xs font-bold text-[#000000]"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{fieldErrors.currentPassword}</span>
                  </span>
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-new-password"
                  className="block text-xs font-bold text-[#000000]"
                >
                  New Password
                </label>
                <input
                  id="profile-new-password"
                  type={showPasswords ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setFieldErrors((p) => (p.newPassword ? { ...p, newPassword: '' } : p));
                  }}
                  placeholder="At least 6 chars with letter & number"
                  aria-invalid={Boolean(fieldErrors.newPassword)}
                  aria-describedby={
                    fieldErrors.newPassword ? 'profile-new-password-error' : undefined
                  }
                  className="mt-1 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm text-[#000000] placeholder:text-[#5C4E4E]"
                />
                {fieldErrors.newPassword && (
                  <span
                    id="profile-new-password-error"
                    className="mt-1 flex items-center gap-1 text-xs font-bold text-[#000000]"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{fieldErrors.newPassword}</span>
                  </span>
                )}
              </div>

              {newPassword && (
                <div>
                  <label
                    htmlFor="profile-confirm-password"
                    className="block text-xs font-bold text-[#000000]"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="profile-confirm-password"
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmNewPassword}
                    onChange={(e) => {
                      setConfirmNewPassword(e.target.value);
                      setFieldErrors((p) =>
                        p.confirmNewPassword ? { ...p, confirmNewPassword: '' } : p
                      );
                    }}
                    placeholder="Re-enter new password"
                    aria-invalid={Boolean(fieldErrors.confirmNewPassword)}
                    aria-describedby={
                      fieldErrors.confirmNewPassword ? 'profile-confirm-password-error' : undefined
                    }
                    className="mt-1 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm text-[#000000] placeholder:text-[#5C4E4E]"
                  />
                  {fieldErrors.confirmNewPassword && (
                    <span
                      id="profile-confirm-password-error"
                      className="mt-1 flex items-center gap-1 text-xs font-bold text-[#000000]"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{fieldErrors.confirmNewPassword}</span>
                    </span>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] w-full rounded-[4px] bg-[#000000] px-4 py-2 text-sm font-bold text-[#D1D0D0] hover:bg-[#5C4E4E] disabled:opacity-60"
              >
                {saving ? 'Saving Changes...' : 'Save Account Changes'}
              </button>
            </form>

            {/* Danger Zone: Logout & Delete Account */}
            <section className="space-y-3 rounded-[4px] border-2 border-[#000000] bg-[#988686] p-4">
              <h3 className="font-display text-sm font-extrabold uppercase text-[#000000]">
                Session &amp; Danger Zone
              </h3>

              <button
                type="button"
                onClick={() => setConfirmAction('logout')}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[4px] border border-[#000000] bg-[#D1D0D0] px-4 py-2 text-sm font-bold text-[#000000] hover:bg-[#000000] hover:text-[#D1D0D0]"
              >
                <LogOut className="h-4 w-4" />
                <span>Log Out</span>
              </button>

              <form
                noValidate
                onSubmit={handleRequestDelete}
                className="space-y-2 border-t border-[#5C4E4E] pt-3"
              >
                <label
                  htmlFor="delete-account-password"
                  className="block text-xs font-bold text-[#000000]"
                >
                  Confirm password to delete account permanently
                </label>
                <input
                  id="delete-account-password"
                  type="password"
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(e) => {
                    setDeletePassword(e.target.value);
                    if (deleteError) setDeleteError('');
                  }}
                  placeholder="Enter your password"
                  className="min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm text-[#000000] placeholder:text-[#5C4E4E]"
                />
                {deleteError && (
                  <span
                    role="alert"
                    className="flex items-center gap-1 text-xs font-bold text-[#000000]"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{deleteError}</span>
                  </span>
                )}
                <button
                  type="submit"
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[4px] bg-[#000000] px-4 py-2 text-sm font-bold text-[#D1D0D0] hover:bg-[#5C4E4E]"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete Account</span>
                </button>
              </form>
            </section>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmAction === 'logout'}
        title="Log Out"
        message="Log out of Malabar Counter? Any dishes in your Order Ticket will remain saved on this device."
        confirmLabel="Log Out"
        cancelLabel="Stay Signed In"
        onConfirm={handleConfirmLogout}
        onCancel={() => setConfirmAction('')}
      />

      <ConfirmDialog
        isOpen={confirmAction === 'delete'}
        title="Delete Account Permanently"
        message="This will permanently delete your account and sign you out immediately. This action cannot be undone."
        confirmLabel="Delete Account"
        cancelLabel="Keep Account"
        danger
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmAction('')}
      />
    </>
  );
}

