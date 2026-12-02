import DashboardLayout from '../components/layout/DashboardLayout.jsx';
import ActionError from '../components/ui/ActionError.jsx';
import Button from '../components/ui/Button.jsx';
import QueryState from '../components/ui/QueryState.jsx';
import { useMarkRead, useNotifications } from '../features/notifications/useNotifications.js';
import { useAuth } from '../state/AuthProvider.jsx';

export default function NotificationsPage() {
  const { session } = useAuth();
  const notifications = useNotifications();
  const markRead = useMarkRead();

  return (
    <DashboardLayout role={session.role} title="Notifications" lead="Updates about your listings, viewings and reports.">
      <ActionError error={markRead.error} />
      <QueryState query={notifications} label="notifications">
        {({ data }) => (data.length > 0 ? (
          <ul className="stack plain-list">
            {data.map((item) => (
              <li key={item.id} className={`card notification ${item.readAt ? '' : 'notification--unread'}`}>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.body}</p>
                  <p>{new Date(item.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                </div>
                {!item.readAt && (
                  <Button size="sm" variant="secondary" disabled={markRead.isPending} onClick={() => markRead.mutate(item.id)}>
                    Mark as read
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : <p>You have no notifications.</p>)}
      </QueryState>
    </DashboardLayout>
  );
}
