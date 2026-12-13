import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../store/authSlice';
import notificationReducer from '../store/notificationSlice';
import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import VendorMarketplacePage from '../pages/VendorMarketplacePage';
import ProtectedRoute from '../routes/ProtectedRoute';
import CoupleOverviewPage from '../pages/couple/CoupleOverviewPage';
import OnboardingPage from '../pages/OnboardingPage';
import VendorPortalPage from '../pages/vendor/VendorPortalPage';
import PlannerDashboardPage from '../pages/planner/PlannerDashboardPage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';

jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn((url) => {
      if (url === '/weddings/dashboard') {
        return Promise.resolve({
          data: {
            data: {
              hasWedding: true,
              wedding: {
                uniqueCode: 'WED-2026-AR01',
                partnerOneName: 'Ananya',
                partnerTwoName: 'Rohan',
                weddingDate: '2027-02-14',
                city: 'Udaipur',
              },
              metrics: {
                daysRemaining: 75,
                totalBudget: 3500000,
              },
              recentBookings: [
                {
                  _id: 'b1',
                  status: 'PENDING',
                  dateKey: '2027-02-14',
                  totalAmount: 125000,
                  vendorId: { businessName: 'Zariya Candid Studio' },
                  packageSnapshot: { title: 'Intimate Candid Day Coverage' },
                },
              ],
            },
          },
        });
      }
      if (url === '/weddings/me') {
        return Promise.resolve({ data: { data: { wedding: null } } });
      }
      if (url === '/vendors/me/profile') {
        return Promise.resolve({
          data: { data: { vendor: { _id: 'v1', businessName: 'Zariya Candid Studio' }, packages: [] } },
        });
      }
      if (url === '/vendors/me/analytics') {
        return Promise.resolve({
          data: { data: { summary: { totalEarnings: 125000, pendingRequests: 2, confirmedBookings: 4, averageRating: 4.9 } } },
        });
      }
      if (url === '/bookings') {
        return Promise.resolve({
          data: {
            data: {
              bookings: [
                {
                  _id: 'b1',
                  status: 'PENDING',
                  dateKey: '2027-02-14',
                  totalAmount: 125000,
                  weddingId: { partnerOneName: 'Ananya', partnerTwoName: 'Rohan' },
                  packageSnapshot: { title: 'Intimate Candid Day Coverage' },
                },
              ],
            },
          },
        });
      }
      if (url === '/vendors/me/availability' || url.startsWith('/reviews/vendor/')) {
        return Promise.resolve({ data: { data: { availability: [], reviews: [] } } });
      }
      if (url === '/planner/dashboard') {
        return Promise.resolve({
          data: {
            data: {
              projects: [
                {
                  assignmentId: 'pa1',
                  wedding: { _id: 'w1', uniqueCode: 'WED-1', partnerOneName: 'Ananya', partnerTwoName: 'Rohan', city: 'Udaipur', weddingDate: '2027-02-14' },
                  metrics: { progressPercent: 60 },
                },
              ],
              upcomingEvents: [{ _id: 'e1', title: 'Sangeet Gala', date: '2027-02-13', startTime: '19:30', location: 'Durbar Hall' }],
              pendingTasks: [{ _id: 't1', weddingId: 'w1', title: 'Finalize lighting', status: 'TODO' }],
            },
          },
        });
      }
      if (url === '/admin/overview') {
        return Promise.resolve({
          data: {
            data: { metrics: { totalUsers: 18, pendingVendors: 1, verifiedVendors: 13, totalBookings: 9, transactionVolume: 575000 } },
          },
        });
      }
      if (url.startsWith('/admin/vendors')) {
        return Promise.resolve({
          data: { data: { vendors: [{ _id: 'vp1', businessName: 'Jaipur Royal Events', category: 'Wedding Planners', city: 'Jaipur' }] } },
        });
      }
      if (url.startsWith('/vendors')) {
        return Promise.resolve({
          data: {
            data: {
              vendors: [
                {
                  _id: 'v1',
                  slug: 'taj-aravalli',
                  businessName: 'Taj Aravalli Heritage Palace',
                  category: 'Wedding Venues',
                  city: 'Udaipur',
                  startingPrice: 450000,
                  averageRating: 4.9,
                  totalReviews: 12,
                  isVerified: true,
                  shortDescription: 'Lakeside sandstone palace lawns.',
                  coverImage: { url: '/images/venue-palace.png' },
                },
              ],
            },
            meta: { page: 1, totalPages: 1, total: 1 },
          },
        });
      }
      return Promise.resolve({ data: { data: {} } });
    }),
    post: jest.fn(() => Promise.resolve({ data: { data: {} } })),
    patch: jest.fn(() => Promise.resolve({ data: { data: {} } })),
    delete: jest.fn(() => Promise.resolve({ data: { data: {} } })),
  },
}));

jest.mock('../services/socket', () => ({
  connectSocket: jest.fn(),
  disconnectSocket: jest.fn(),
  getSocket: jest.fn(),
}));

const renderWithProviders = (ui, { initialEntries = ['/'], authState = {} } = {}) => {
  const store = configureStore({
    reducer: { auth: authReducer, notifications: notificationReducer },
    preloadedState: {
      auth: {
        user: null,
        accessToken: null,
        initialized: true,
        loading: false,
        error: null,
        ...authState,
      },
      notifications: { items: [], unreadCount: 0, loading: false },
    },
  });

  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </Provider>
  );
};

describe('Wedora Frontend Components & Interactions', () => {
  it('renders LandingPage hero headline, CTAs, and interactive FAQ', async () => {
    renderWithProviders(<LandingPage />);
    expect(screen.getByText('Your Dream Wedding, Beautifully Planned.')).toBeInTheDocument();
    expect(screen.getAllByText('Explore Vendors').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Start Planning').length).toBeGreaterThan(0);

    await waitFor(() => {
      expect(screen.getAllByText('Taj Aravalli Heritage Palace').length).toBeGreaterThan(0);
    });

    const faqQuestion = screen.getByText('How does Wedora verify wedding vendors?');
    fireEvent.click(faqQuestion);
    expect(
      screen.getByText(/Every vendor undergoes portfolio, identity, and service verification/i)
    ).toBeInTheDocument();
  });

  it('validates LoginPage inputs and populates demo credentials', async () => {
    renderWithProviders(<LoginPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    await waitFor(() => {
      expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Couple Demo' }));
    expect(screen.getByPlaceholderText('you@example.com')).toHaveValue('couple@wedora.in');
  });

  it('allows role selection on RegisterPage', () => {
    renderWithProviders(<RegisterPage />);
    const vendorRoleBtn = screen.getByText('Vendor').closest('button');
    fireEvent.click(vendorRoleBtn);
    expect(screen.getByText('Create Wedora Account')).toBeInTheDocument();
  });

  it('displays vendor cards from API in VendorMarketplacePage', async () => {
    renderWithProviders(<VendorMarketplacePage />);
    await waitFor(() => {
      expect(screen.getByText('Taj Aravalli Heritage Palace')).toBeInTheDocument();
    });
    expect(screen.getByPlaceholderText(/Search by vendor name/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated users away from ProtectedRoute', () => {
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<div>Login Gate</div>} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['COUPLE']}>
              <div>Private Dashboard</div>
            </ProtectedRoute>
          }
        />
      </Routes>,
      { initialEntries: ['/dashboard'] }
    );
    expect(screen.getByText('Login Gate')).toBeInTheDocument();
  });

  it('renders simplified Couple, Vendor, Planner, and Admin dashboards cleanly', async () => {
    renderWithProviders(<CoupleOverviewPage />, {
      authState: { user: { name: 'Ananya & Rohan', email: 'couple@wedora.in', role: 'COUPLE' } },
    });
    await waitFor(() => expect(screen.getByText('Welcome to Wedora ❤️')).toBeInTheDocument());
    expect(screen.getByText('Your wedding journey starts here.')).toBeInTheDocument();
    expect(screen.getByText('75')).toBeInTheDocument();
    expect(screen.getAllByText('Explore Vendors').length).toBeGreaterThan(0);
    expect(screen.getByText('Zariya Candid Studio')).toBeInTheDocument();
    expect(screen.getByText('View All')).toBeInTheDocument();
    expect(screen.getByText('Find Vendors')).toBeInTheDocument();
    expect(screen.getByText('Logout')).toBeInTheDocument();
    expect(screen.queryByText('Budget Planner')).not.toBeInTheDocument();
    expect(screen.queryByText('Guest Management')).not.toBeInTheDocument();

    renderWithProviders(<OnboardingPage />, {
      authState: { user: { name: 'New Couple', email: 'new@wedora.in', role: 'COUPLE' } },
    });
    await waitFor(() => expect(screen.getByText('Set Up Your Wedding')).toBeInTheDocument());
    expect(screen.getByLabelText(/Bride’s Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Groom’s Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Wedding Date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Wedding City/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Wedding Budget in INR/i)).toBeInTheDocument();

    renderWithProviders(<VendorPortalPage section="overview" />, {
      authState: { user: { name: 'Kabir', email: 'photo@wedora.in', role: 'VENDOR' } },
    });
    await waitFor(() => expect(screen.getByText('Review Requests')).toBeInTheDocument());
    expect(screen.getAllByText('Intimate Candid Day Coverage • 2027-02-14 • ₹1,25,000').length).toBeGreaterThan(0);

    renderWithProviders(<PlannerDashboardPage />, {
      authState: { user: { name: 'Priya Nair', email: 'planner@wedora.in', role: 'PLANNER' } },
    });
    await waitFor(() => expect(screen.getAllByText('Assigned Weddings').length).toBeGreaterThan(0));
    expect(screen.getByText('Finalize lighting')).toBeInTheDocument();

    renderWithProviders(<AdminDashboardPage section="overview" />, {
      authState: { user: { name: 'Admin', email: 'admin@wedora.in', role: 'ADMIN' } },
    });
    await waitFor(() => expect(screen.getByText('Pending Vendor Approvals')).toBeInTheDocument());
    expect(screen.getByText('Jaipur Royal Events')).toBeInTheDocument();
  });
});
