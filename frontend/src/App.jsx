import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { ReceiptText } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { CartProvider, useCart } from './context/CartContext.jsx';
import { Navbar } from './components/Navbar.jsx';
import { OrderTicketDrawer } from './components/OrderTicketDrawer.jsx';
import { StorefrontPage } from './pages/StorefrontPage.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { OrdersPage } from './pages/OrdersPage.jsx';
import { StaffMenuPage } from './pages/StaffMenuPage.jsx';

function AppShell() {
  const location = useLocation();
  const { user, authNotice, clearAuthNotice, retrySession } = useAuth();
  const { totalCount, subtotal, drawerOpen, setDrawerOpen } = useCart();
  const showMobileBar = location.pathname === '/' && totalCount > 0 && !drawerOpen;

  return (
    <div className="flex min-h-screen flex-col bg-[#D1D0D0] text-[#000000]">
      <a
        href={location.pathname === '/' ? '#menu-board' : '#main-content'}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[4px] focus:bg-[#000000] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#D1D0D0]"
      >
        {location.pathname === '/' ? 'Skip to Menu Board' : 'Skip to main content'}
      </a>
      <Navbar />
      {authNotice && (
        <div className="border-b border-[#5C4E4E] bg-[#988686]">
          <div
            role="status"
            className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-xs font-bold text-[#000000] sm:px-6 lg:px-8"
          >
            <span>{authNotice}</span>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={retrySession}
                className="min-h-[44px] px-2 font-bold underline"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={clearAuthNotice}
                className="min-h-[44px] px-2 font-bold underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<StorefrontPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/staff/menu" element={<StaffMenuPage />} />
          <Route path="*" element={<StorefrontPage />} />
        </Routes>
      </div>
      <footer
        className={`mt-14 border-t border-[#5C4E4E] bg-[#988686] py-5 text-xs text-[#000000] ${
          showMobileBar ? 'pb-24 md:pb-5' : ''
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <span className="font-bold">
            Malabar Counter · Coastal South Indian Kitchen
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <span>Counter pickup &amp; pay at pass</span>
            {user?.role === 'staff' ? (
              <Link
                to="/staff/menu"
                className="inline-flex min-h-[44px] items-center font-bold underline decoration-[#000000]/60 hover:decoration-[#000000]"
              >
                Staff Console
              </Link>
            ) : !user ? (
              <Link
                to="/login"
                className="inline-flex min-h-[44px] items-center font-bold underline decoration-[#000000]/60 hover:decoration-[#000000]"
              >
                Staff Sign In
              </Link>
            ) : null}
          </div>
        </div>
      </footer>

      {/* Sticky thumb-zone mobile Order Ticket bar */}
      {showMobileBar && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#5C4E4E] bg-[#D1D0D0] p-3 md:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex min-h-[44px] w-full items-center justify-between rounded-[4px] bg-[#000000] px-4 py-2.5 text-sm font-bold text-[#D1D0D0]"
          >
            <span className="inline-flex items-center gap-2">
              <ReceiptText className="h-4 w-4" />
              <span className="font-mono-tabular">
                {totalCount} {totalCount === 1 ? 'item' : 'items'} · ₹{subtotal}
              </span>
            </span>
            <span>View Order Ticket</span>
          </button>
        </div>
      )}

      <OrderTicketDrawer />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
