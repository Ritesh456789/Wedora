import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCheck } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { COUPLE_NAV_ITEMS } from '../../features/wedding/coupleNav';
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../../store/notificationSlice';
import { formatDate } from '../../utils/formatters';

export default function NotificationsPage() {
  const dispatch = useDispatch();
  const { items, unreadCount } = useSelector((state) => state.notifications);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  return (
    <DashboardLayout title="Notifications" navItems={COUPLE_NAV_ITEMS}>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted">{unreadCount} unread notifications</p>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => dispatch(markAllNotificationsRead())}
              className="btn-secondary px-3.5 py-2 text-xs"
            >
              <CheckCheck className="h-4 w-4" />
              Mark all read
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="card-luxury p-8 text-center text-sm text-muted">
            You’re all caught up!
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((n) => (
              <div
                key={n._id}
                onClick={() => !n.isRead && dispatch(markNotificationRead(n._id))}
                className={`card-luxury cursor-pointer p-4 transition ${
                  n.isRead ? 'opacity-75' : 'border-gold bg-champagne/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-charcoal">{n.title}</p>
                  <span className="text-xs text-muted">{formatDate(n.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm text-muted">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
