import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorPanel, Loader, PageHeader } from '../components/UI';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import api, { downloadIcs, getApiError } from '../api/client';
import { formatDate, to12Hour } from '../utils/format';

const TYPE_LABELS = {
  booking_reminder: 'Booking',
  itinerary_reminder: 'Itinerary',
  departure_reminder: 'Departure',
  departure_change: 'Departure changed',
  booking_update: 'Booking update',
  system: 'Voyager',
};

const CHANNEL_LABELS = {
  inApp: 'In-app',
  calendar: 'Calendar',
  email: 'Email',
  whatsapp: 'WhatsApp',
  browserPush: 'Browser push',
};

const VAPID_PUBLIC_KEY = null;

const urlBase64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const output = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) output[i] = rawData.charCodeAt(i);
  return output;
};

export default function Notifications() {
  const { data, loading, error, refetch } = useApi('/notifications?limit=60');
  const { showToast } = useToast();
  const [syncing, setSyncing] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushState, setPushState] = useState({ supported: false, enabled: false, permission: 'default' });
  const [capabilities, setCapabilities] = useState(null);

  useEffect(() => {
    const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    setPushState((current) => ({
      ...current,
      supported,
      permission: supported ? Notification.permission : 'unsupported',
    }));
    api
      .get('/notifications/capabilities')
      .then(({ data: response }) => setCapabilities(response.data))
      .catch(() => setCapabilities(null));
    if (supported && navigator.serviceWorker) {
      navigator.serviceWorker.ready
        .then((registration) => registration.pushManager.getSubscription())
        .then((subscription) => {
          if (subscription) setPushState((current) => ({ ...current, enabled: true }));
        })
        .catch(() => {});
    }
  }, []);

  const enablePush = async () => {
    if (!pushState.supported) {
      showToast('This browser does not support web push notifications.', 'error');
      return;
    }
    setPushBusy(true);
    try {
      const { data: keyResponse } = await api.get('/notifications/push/public-key');
      if (!keyResponse.data?.enabled || !keyResponse.data?.publicKey) {
        throw new Error('Browser push is not configured on the server (VAPID keys are missing).');
      }
      const permission = await Notification.requestPermission();
      setPushState((current) => ({ ...current, permission }));
      if (permission !== 'granted') {
        throw new Error('Notification permission was not granted.');
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ||
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(
            keyResponse.data.publicKey || VAPID_PUBLIC_KEY
          ),
        }));
      await api.post('/notifications/push/subscribe', subscription.toJSON());
      setPushState((current) => ({ ...current, enabled: true }));
      showToast('Browser push is enabled for this device.');
    } catch (err) {
      showToast(getApiError(err).message || err.message, 'error');
    } finally {
      setPushBusy(false);
    }
  };

  const disablePush = async () => {
    setPushBusy(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await api.delete('/notifications/push/subscribe', { data: subscription.toJSON() });
        await subscription.unsubscribe();
      }
      setPushState((current) => ({ ...current, enabled: false }));
      showToast('Browser push is disabled for this device.');
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    } finally {
      setPushBusy(false);
    }
  };

  const testPush = async () => {
    setPushBusy(true);
    try {
      await api.post('/notifications/push/test');
      showToast('Test notification sent. Check your system notifications.');
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    } finally {
      setPushBusy(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    api
      .post('/notifications/sync')
      .catch(() => {})
      .finally(async () => {
        if (cancelled) return;
        await refetch();
        if (!cancelled) setSyncing(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const notifications = (data || []).filter((item) => !item.dismissedAt);
  const visible = unreadOnly ? notifications.filter((item) => !item.readAt) : notifications;
  const unread = notifications.filter((item) => !item.readAt).length;

  const markRead = async (notification) => {
    if (notification.readAt) return;
    setBusyId(notification._id);
    try {
      await api.patch(`/notifications/${notification._id}/read`);
      await refetch();
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const markAll = async () => {
    try {
      await api.patch('/notifications/read-all');
      await refetch();
      showToast('All notifications marked as read.');
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    }
  };

  const dismiss = async (notification) => {
    setBusyId(notification._id);
    try {
      await api.delete(`/notifications/${notification._id}`);
      await refetch();
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const downloadCalendar = async () => {
    try {
      await downloadIcs('/notifications/calendar.ics', 'voyager-reminders.ics');
      showToast('Reminders exported. Open the .ics file in your calendar.');
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    }
  };

  return (
    <div className="page-shell notifications-page">
      <div className="container">
        <PageHeader kicker="Smart reminders" title="The notification centre">
          Booking reminders, itinerary notes and weather-aware departure advice, generated from your real
          bookings and planned days.
        </PageHeader>

        <div className="page-toolbar">
          <div className="filter-tabs">
            <button
              type="button"
              className={`filter-tab ${!unreadOnly ? 'active' : ''}`}
              onClick={() => setUnreadOnly(false)}
            >
              All {notifications.length}
            </button>
            <button
              type="button"
              className={`filter-tab ${unreadOnly ? 'active' : ''}`}
              onClick={() => setUnreadOnly(true)}
            >
              Unread {unread}
            </button>
          </div>
          <div className="toolbar-actions">
            <button className="btn btn-outline btn-small" type="button" onClick={downloadCalendar}>
              Download .ics
            </button>
            <button className="btn btn-outline btn-small" type="button" onClick={markAll} disabled={!unread}>
              Mark all read
            </button>
            <Link to="/profile#notifications" className="btn btn-primary btn-small">
              Alert settings
            </Link>
          </div>
        </div>

        <div className="notification-note notification-push-panel">
          <div className="push-copy">
            <strong>Delivery channels</strong>
            <div className="push-badges">
              <span className="source-badge source-live">In-app working</span>
              <span className={`source-badge ${capabilities?.calendar ? 'source-live' : 'source-demo'}`}>
                Calendar .ics
              </span>
              <span className={`source-badge ${capabilities?.browserPush ? 'source-live' : 'source-demo'}`}>
                {capabilities?.browserPush ? 'Browser push available' : 'Browser push not configured'}
              </span>
              <span className={`source-badge ${capabilities?.whatsapp ? 'source-live' : 'source-demo'}`}>
                {capabilities?.whatsapp ? 'WhatsApp configured' : 'WhatsApp not configured'}
              </span>
              <span className={`source-badge ${capabilities?.email ? 'source-live' : 'source-demo'}`}>
                {capabilities?.email ? 'Email available' : 'Email not configured'}
              </span>
            </div>
            <p className="muted small">
              {pushState.supported
                ? pushState.enabled
                  ? 'Browser push is enabled on this device.'
                  : 'Enable browser push to receive reminders even when this tab is closed.'
                : 'This browser does not support web push. In-app reminders remain available.'}
            </p>
          </div>
          <div className="push-actions">
            {pushState.enabled ? (
              <>
                <button className="btn btn-outline btn-small" type="button" onClick={testPush} disabled={pushBusy}>
                  Send test push
                </button>
                <button className="btn btn-text btn-small" type="button" onClick={disablePush} disabled={pushBusy}>
                  Disable
                </button>
              </>
            ) : (
              <button
                className="btn btn-primary btn-small"
                type="button"
                onClick={enablePush}
                disabled={pushBusy || !capabilities?.browserPush}
              >
                {pushBusy ? 'Enabling…' : 'Enable browser push'}
              </button>
            )}
            <Link to="/profile#notifications" className="muted small">
              Change channels
            </Link>
          </div>
        </div>

        {error ? (
          <ErrorPanel message={error.message} onRetry={refetch} />
        ) : loading || syncing ? (
          <Loader label="Checking your reminders…" />
        ) : visible.length ? (
          <div className="notification-list">
            {visible.map((notification) => (
              <article
                className={`notification-card ${notification.readAt ? '' : 'unread'}`}
                key={notification._id}
              >
                <div className="notification-icon" aria-hidden="true">
                  ✦
                </div>
                <div className="notification-main">
                  <div className="notification-head">
                    <div>
                      <span className="kicker">{TYPE_LABELS[notification.type] || 'Voyager'}</span>
                      <h3>{notification.title}</h3>
                    </div>
                    {!notification.readAt && <span className="unread-dot">New</span>}
                  </div>
                  <p>{notification.body}</p>
                  <div className="notification-meta">
                    <span>
                      {new Date(notification.scheduledFor).toLocaleString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {notification.relatedTrip && (
                      <Link to={`/trips/${notification.relatedTrip}`} className="muted small">
                        Open trip ↗
                      </Link>
                    )}
                  </div>
                  <div className="channel-row">
                    {(notification.channels || []).map((channel) => (
                      <span
                        className={`channel-chip channel-${channel.status}`}
                        key={`${notification._id}-${channel.channel}`}
                        title={channel.detail}
                      >
                        {CHANNEL_LABELS[channel.channel] || channel.channel}
                        <small>{channel.status}</small>
                      </span>
                    ))}
                  </div>
                  <div className="notification-actions">
                    {!notification.readAt && (
                      <button
                        className="btn btn-text"
                        type="button"
                        onClick={() => markRead(notification)}
                        disabled={busyId === notification._id}
                      >
                        Mark read<span>→</span>
                      </button>
                    )}
                    <button
                      className="btn btn-text"
                      type="button"
                      onClick={() => dismiss(notification)}
                      disabled={busyId === notification._id}
                    >
                      Dismiss<span>→</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title={unreadOnly ? 'No unread reminders' : 'No reminders yet'}>
            <p>
              Reminders appear automatically once you have an upcoming booking or trip. They are generated
              from your actual journal, not demo messages.
            </p>
            <Link to="/trips" className="btn btn-primary btn-small">
              Open my trips
            </Link>
          </EmptyState>
        )}
      </div>
    </div>
  );
}
