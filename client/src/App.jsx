import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import { fetchCurrentUser } from './store/authSlice';
import { fetchNotifications, pushNotification } from './store/notificationSlice';
import { connectSocket, disconnectSocket } from './services/socket';
import ProtectedRoute from './routes/ProtectedRoute';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const VendorMarketplacePage = lazy(() => import('./pages/VendorMarketplacePage'));
const VendorDetailPage = lazy(() => import('./pages/VendorDetailPage'));
const PublicInvitationPage = lazy(() => import('./pages/PublicInvitationPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage'));

const CoupleOverviewPage = lazy(() => import('./pages/couple/CoupleOverviewPage'));
const WeddingProfilePage = lazy(() => import('./pages/couple/WeddingProfilePage'));
const CoupleBookingsPage = lazy(() => import('./pages/couple/CoupleBookingsPage'));
const BudgetPlannerPage = lazy(() => import('./pages/couple/BudgetPlannerPage'));
const GuestManagementPage = lazy(() => import('./pages/couple/GuestManagementPage'));
const EventsSchedulePage = lazy(() => import('./pages/couple/EventsSchedulePage'));
const TasksPage = lazy(() => import('./pages/couple/TasksPage'));
const InvitationBuilderPage = lazy(() => import('./pages/couple/InvitationBuilderPage'));
const NotificationsPage = lazy(() => import('./pages/couple/NotificationsPage'));
const SettingsPage = lazy(() => import('./pages/couple/SettingsPage'));

const VendorPortalPage = lazy(() => import('./pages/vendor/VendorPortalPage'));
const PlannerDashboardPage = lazy(() => import('./pages/planner/PlannerDashboardPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-gold border-t-transparent" />
    </div>
  );
}

export default function App() {
  const dispatch = useDispatch();
  const { user, accessToken } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(fetchCurrentUser());
  }, [dispatch]);

  useEffect(() => {
    if (!user || !accessToken) {
      disconnectSocket();
      return;
    }

    dispatch(fetchNotifications());
    const sock = connectSocket(accessToken);
    if (sock) {
      sock.on('notification:new', (notif) => {
        dispatch(pushNotification(notif));
      });
    }

    return () => {
      if (sock) {
        sock.off('notification:new');
      }
    };
  }, [user, accessToken, dispatch]);

  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#FFFFFF',
            color: '#292522',
            border: '1px solid #EAE2D8',
            borderRadius: '12px',
            fontSize: '14px',
          },
        }}
      />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/vendors" element={<VendorMarketplacePage />} />
          <Route path="/vendors/:idOrSlug" element={<VendorDetailPage />} />
          <Route path="/wedding/:slug" element={<PublicInvitationPage />} />
          <Route path="/rsvp/:token" element={<PublicInvitationPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route
            path="/onboarding"
            element={
              <ProtectedRoute>
                <OnboardingPage />
              </ProtectedRoute>
            }
          />

          {/* Couple Dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['COUPLE']}>
                <CoupleOverviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/wedding"
            element={
              <ProtectedRoute allowedRoles={['COUPLE']}>
                <WeddingProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/bookings"
            element={
              <ProtectedRoute allowedRoles={['COUPLE']}>
                <CoupleBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/budget"
            element={
              <ProtectedRoute allowedRoles={['COUPLE']}>
                <BudgetPlannerPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/guests"
            element={
              <ProtectedRoute allowedRoles={['COUPLE']}>
                <GuestManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/events"
            element={
              <ProtectedRoute allowedRoles={['COUPLE']}>
                <EventsSchedulePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/tasks"
            element={
              <ProtectedRoute allowedRoles={['COUPLE']}>
                <TasksPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/invitations"
            element={
              <ProtectedRoute allowedRoles={['COUPLE']}>
                <InvitationBuilderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/notifications"
            element={
              <ProtectedRoute allowedRoles={['COUPLE']}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/settings"
            element={
              <ProtectedRoute allowedRoles={['COUPLE']}>
                <SettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Vendor Portal */}
          <Route
            path="/vendor/dashboard"
            element={
              <ProtectedRoute allowedRoles={['VENDOR']}>
                <VendorPortalPage section="overview" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/bookings"
            element={
              <ProtectedRoute allowedRoles={['VENDOR']}>
                <VendorPortalPage section="bookings" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/packages"
            element={
              <ProtectedRoute allowedRoles={['VENDOR']}>
                <VendorPortalPage section="packages" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/availability"
            element={
              <ProtectedRoute allowedRoles={['VENDOR']}>
                <VendorPortalPage section="availability" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/profile"
            element={
              <ProtectedRoute allowedRoles={['VENDOR']}>
                <VendorPortalPage section="profile" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/earnings"
            element={
              <ProtectedRoute allowedRoles={['VENDOR']}>
                <VendorPortalPage section="earnings" />
              </ProtectedRoute>
            }
          />

          {/* Planner Portal */}
          <Route
            path="/planner/dashboard"
            element={
              <ProtectedRoute allowedRoles={['PLANNER']}>
                <PlannerDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Portal */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage section="overview" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/vendors"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage section="vendors" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage section="users" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/bookings"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage section="bookings" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reviews"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage section="reviews" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage section="categories" />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
