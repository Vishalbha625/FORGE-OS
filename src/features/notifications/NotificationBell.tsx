import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useAuth } from '../../store/AuthContext';
import { useUnreadCount } from '../../hooks/useUnreadCount';

/** "9+" past nine, nothing at zero. */
export const badgeText = (count: number) => (count <= 0 ? null : count > 9 ? '9+' : String(count));

/** Notification bell with high-contrast brand unread badge. */
export function NotificationBellView({ count }: { count: number }) {
  const badge = badgeText(count);
  return (
    <Link
      to="/notifications"
      aria-label={badge ? `Notifications, ${count} unread` : 'Notifications'}
      className="tap relative grid h-9 w-9 place-items-center rounded-xl border border-border/70 bg-secondary/50 text-foreground/80 transition-colors hover:border-foreground/30 hover:text-foreground"
    >
      <Bell className="h-4 w-4" aria-hidden />
      {badge && (
        <span
          aria-hidden
          className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-brand-foreground ring-2 ring-background tabular-nums"
        >
          {badge}
        </span>
      )}
    </Link>
  );
}

/** Shown only to signed-in members: notifications are a community feature. */
export function NotificationBell() {
  const { isAuthenticated } = useAuth();
  const { unreadCount } = useUnreadCount();
  if (!isAuthenticated) return null;
  return <NotificationBellView count={unreadCount} />;
}
