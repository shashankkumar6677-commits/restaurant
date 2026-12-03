import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, ReceiptText, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { ProfileDrawer } from './ProfileDrawer.jsx';

export function Navbar() {
  const { user } = useAuth();
  const { totalCount, setDrawerOpen } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const mobileToggleRef = useRef(null);
  const mobilePanelRef = useRef(null);
  const prevMobileOpenRef = useRef(false);

  useEffect(() => {
    if (mobileMenuOpen) {
      requestAnimationFrame(() => {
        const firstLink = mobilePanelRef.current?.querySelector('a, button');
        firstLink?.focus();
      });
    } else if (prevMobileOpenRef.current) {
      mobileToggleRef.current?.focus();
    }
    prevMobileOpenRef.current = mobileMenuOpen;
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        return;
      }
      if (e.key === 'Tab' && mobilePanelRef.current) {
        const focusables = Array.from(
          mobilePanelRef.current.querySelectorAll('a[href], button:not([disabled])')
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    function onPointerDown(e) {
      if (
        mobilePanelRef.current &&
        !mobilePanelRef.current.contains(e.target) &&
        !mobileToggleRef.current?.contains(e.target)
      ) {
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [mobileMenuOpen]);

  const desktopLinkClass = ({ isActive }) =>
    `inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-2 text-sm font-semibold transition-colors ${
      isActive
        ? 'text-[#000000] underline decoration-[#000000] decoration-2 underline-offset-4'
        : 'text-[#5C4E4E] hover:text-[#000000]'
    }`;

  // High-contrast #000000 on #988686 (6.09:1 WCAG AA pass) inside mobile panel
  const mobileLinkClass = ({ isActive }) =>
    `inline-flex min-h-[44px] items-center text-sm font-bold transition-colors ${
      isActive
        ? 'text-[#000000] underline decoration-[#000000] decoration-2 underline-offset-4'
        : 'text-[#000000] opacity-85 hover:opacity-100'
    }`;

  const isStaff = user?.role === 'staff';

  return (
    <header className="sticky top-0 z-30 border-b border-[#5C4E4E] bg-[#D1D0D0]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        {/* Brand mark */}
        <Link to="/" className="flex min-h-[44px] items-center gap-2 text-[#000000] sm:gap-2.5">
          <svg
            width="26"
            height="28"
            viewBox="0 0 28 30"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M14 1L26.5 8.25V22.75L14 29L1.5 22.75V8.25L14 1Z"
              fill="#000000"
            />
            <path
              d="M8.5 20.5V10L14 15.2L19.5 10V20.5"
              stroke="#D1D0D0"
              strokeWidth="2.4"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
          </svg>
          <span className="font-display whitespace-nowrap text-sm font-extrabold tracking-tight uppercase sm:text-xl">
            MALABAR COUNTER
          </span>
        </Link>

        {/* Desktop navigation — Staff link appears only for authenticated staff */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          <NavLink to="/" end className={desktopLinkClass}>
            Menu
          </NavLink>
          <NavLink to="/orders" className={desktopLinkClass}>
            Orders
          </NavLink>
          {isStaff && (
            <NavLink to="/staff/menu" className={desktopLinkClass}>
              Staff
            </NavLink>
          )}
        </nav>

        {/* Right utility controls */}
        <div className="flex items-center gap-2 sm:gap-4">
          {user ? (
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              aria-label={`Open profile and settings for ${user.name}`}
              className="hidden min-h-[44px] items-center gap-2 rounded-[4px] border border-[#5C4E4E] bg-[#988686]/35 px-3 py-1.5 text-xs font-bold text-[#000000] transition-colors hover:bg-[#988686] sm:inline-flex"
            >
              <User className="h-3.5 w-3.5 shrink-0" />
              <span>{user.name.split(' ')[0]}</span>
              {isStaff && (
                <span className="rounded-[4px] border border-[#000000] bg-[#D1D0D0] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#000000]">
                  Staff
                </span>
              )}
            </button>
          ) : (
            <Link
              to="/login"
              className="hidden min-h-[44px] items-center text-sm font-semibold text-[#5C4E4E] hover:text-[#000000] sm:inline-flex"
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[#000000] px-3.5 py-2 text-xs font-bold text-[#D1D0D0] transition-colors hover:bg-[#5C4E4E] sm:gap-2 sm:px-4 sm:text-sm"
          >
            <ReceiptText className="h-4 w-4 shrink-0" />
            <span className="tabular-nums sm:hidden">Ticket ({totalCount})</span>
            <span className="hidden tabular-nums sm:inline">Order Ticket ({totalCount})</span>
          </button>

          <button
            ref={mobileToggleRef}
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-panel"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[4px] border border-[#5C4E4E] bg-[#988686]/35 text-[#000000] md:hidden"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation panel */}
      {mobileMenuOpen && (
        <nav
          ref={mobilePanelRef}
          id="mobile-nav-panel"
          aria-label="Mobile navigation"
          className="border-t border-[#5C4E4E] bg-[#988686] px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            <NavLink to="/" end className={mobileLinkClass} onClick={() => setMobileMenuOpen(false)}>
              Menu
            </NavLink>
            <NavLink to="/orders" className={mobileLinkClass} onClick={() => setMobileMenuOpen(false)}>
              Orders
            </NavLink>
            {isStaff && (
              <NavLink
                to="/staff/menu"
                className={mobileLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                Staff
              </NavLink>
            )}
            <div className="mt-1 border-t border-[#5C4E4E] pt-2">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setProfileOpen(true);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-[4px] border border-[#000000] bg-[#D1D0D0] px-3 text-xs font-bold text-[#000000]"
                >
                  <span className="inline-flex items-center gap-2">
                    <User className="h-4 w-4 shrink-0" />
                    <span>{user.name}</span>
                  </span>
                  <span>Profile &amp; Settings</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex min-h-[44px] items-center text-sm font-bold text-[#000000] underline"
                >
                  Sign In / Register
                </Link>
              )}
            </div>
          </div>
        </nav>
      )}

      <ProfileDrawer isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
    </header>
  );
}
