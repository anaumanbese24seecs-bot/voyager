import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiError, TOKEN_KEY } from '../api/client';
import { PASSWORD_HINT } from '../utils/password';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FieldError, Loader, PageHeader } from '../components/UI';
import { useApi } from '../hooks/useApi';
import { formatDate, splitList } from '../utils/format';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();
  const { data: savedPlaces, loading: savedLoading } = useApi('/places/saved');
  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    whatsappNumber: user?.whatsappNumber || user?.phone || '',
    bio: user?.bio || '',
    interests: (user?.travelPreferences?.interests || []).join(', '),
    dietary: (user?.travelPreferences?.dietary || []).join(', '),
    travelStyle: user?.travelPreferences?.travelStyle || 'balanced',
    wellnessGoals: (user?.travelPreferences?.wellnessGoals || []).join(', '),
    alertInApp: user?.travelPreferences?.alertChannels?.inApp ?? true,
    alertCalendar: user?.travelPreferences?.alertChannels?.calendar ?? true,
    alertWhatsapp: user?.travelPreferences?.alertChannels?.whatsapp ?? false,
    alertEmail: user?.travelPreferences?.alertChannels?.email ?? true,
    alertBrowserPush: user?.travelPreferences?.alertChannels?.browserPush ?? false,
    budgetMin: String(user?.budgetPreference?.min ?? 0),
    budgetMax: String(user?.budgetPreference?.max ?? 0),
    bookingReminders: user?.notificationPreferences?.bookingReminders ?? true,
    itineraryReminders: user?.notificationPreferences?.itineraryReminders ?? true,
    departureReminders: user?.notificationPreferences?.departureReminders ?? true,
    marketing: user?.notificationPreferences?.marketing ?? false,
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileErrors, setProfileErrors] = useState({});
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordErrors, setPasswordErrors] = useState({});

  const update = (event) => {
    const { name, value, type, checked } = event.target;
    setProfile((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    if (profileErrors[name]) setProfileErrors((current) => ({ ...current, [name]: '' }));
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    setProfileErrors({});
    try {
      const { data } = await api.put('/auth/me', {
        name: profile.name,
        phone: profile.phone,
        whatsappNumber: profile.whatsappNumber,
        bio: profile.bio,
        travelPreferences: {
          interests: splitList(profile.interests),
          dietary: splitList(profile.dietary),
          travelStyle: profile.travelStyle,
          wellnessGoals: splitList(profile.wellnessGoals),
          alertChannels: {
            inApp: profile.alertInApp,
            calendar: profile.alertCalendar,
            whatsapp: profile.alertWhatsapp,
            email: profile.alertEmail,
            browserPush: profile.alertBrowserPush,
          },
        },
        budgetPreference: {
          min: Number(profile.budgetMin || 0),
          max: Number(profile.budgetMax || 0),
          currency: 'PKR',
        },
        notificationPreferences: {
          bookingReminders: profile.bookingReminders,
          itineraryReminders: profile.itineraryReminders,
          departureReminders: profile.departureReminders,
          marketing: profile.marketing,
        },
      });
      updateUser(data.data.user);
      showToast('Your profile and travel preferences have been saved.');
    } catch (error) {
      const parsed = getApiError(error);
      setProfileErrors(parsed.fieldErrors);
      showToast(parsed.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordErrors({});
    if (passwords.newPassword !== passwords.confirm) {
      setPasswordError('The new passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      const { data } = await api.put('/auth/password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      // The old token no longer works anywhere, so keep the replacement.
      localStorage.setItem(TOKEN_KEY, data.data.token);
      setPasswords({ currentPassword: '', newPassword: '', confirm: '' });
      showToast(data.message);
    } catch (error) {
      const parsed = getApiError(error);
      setPasswordError(parsed.message);
      setPasswordErrors(parsed.fieldErrors);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="page-shell profile-page">
      <div className="container">
        <PageHeader kicker="Your account" title="Profile & travel preferences">
          Keep the details that shape your itinerary, reminders and the way we recommend places.
        </PageHeader>

        <div className="profile-layout">
          <aside className="profile-aside">
            <div className="profile-summary-card">
              <span className="avatar-mark">{user?.name?.charAt(0) || 'V'}</span>
              <h3>{user?.name}</h3>
              <p className="muted small">{user?.email}</p>
              <span className="status-badge status-confirmed">{user?.role === 'admin' ? 'Administrator' : 'Traveller'}</span>
              <p className="muted small">Member since {formatDate(user?.createdAt)}</p>
            </div>
            <nav className="profile-nav-card">
              <a href="#account">Account details</a>
              <a href="#travel">Travel preferences</a>
              <a href="#budget">Trip budget</a>
              <a href="#notifications">Reminders</a>
              <a href="#security">Password</a>
              <Link to="/trips">My trips</Link>
              <Link to="/bookings">Bookings</Link>
              <Link to="/nearby">Saved places</Link>
            </nav>
            <div className="profile-saved-card">
              <span className="kicker">Saved places</span>
              {savedLoading ? (
                <Loader label="Loading…" />
              ) : savedPlaces?.length ? (
                <>
                  <strong>{savedPlaces.length} in your journal</strong>
                  <ul className="saved-mini-list">
                    {savedPlaces.slice(0, 4).map((place) => (
                      <li key={place._id}>{place.name}</li>
                    ))}
                  </ul>
                  <Link to="/nearby" className="btn btn-outline btn-small">
                    Explore nearby<span>→</span>
                  </Link>
                </>
              ) : (
                <p className="muted small">No saved places yet. Save a café or walk from Explore Nearby.</p>
              )}
            </div>
          </aside>

          <div className="profile-main">
            <form className="profile-card" id="account" onSubmit={saveProfile}>
              <div className="profile-card-head">
                <span className="kicker">Account</span>
                <h2>The essentials</h2>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="profile-name">Full name</label>
                  <input id="profile-name" name="name" value={profile.name} onChange={update} required />
                  <FieldError>{profileErrors.name}</FieldError>
                </div>
                <div className="form-group">
                  <label>Email address</label>
                  <input value={user?.email || ''} disabled />
                  <span className="muted small">Email changes are handled by support.</span>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="profile-phone">Phone</label>
                  <input id="profile-phone" name="phone" value={profile.phone} onChange={update} />
                  <FieldError>{profileErrors.phone}</FieldError>
                </div>
                <div className="form-group">
                  <label htmlFor="profile-whatsapp">WhatsApp number</label>
                  <input
                    id="profile-whatsapp"
                    name="whatsappNumber"
                    value={profile.whatsappNumber}
                    onChange={update}
                  />
                  <FieldError>{profileErrors.whatsappNumber}</FieldError>
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="profile-bio">A line about you</label>
                <textarea
                  id="profile-bio"
                  name="bio"
                  value={profile.bio}
                  onChange={update}
                  rows={3}
                  placeholder="Solo traveller, slow mornings, mountain air…"
                />
              </div>
              <div className="form-actions-row">
                <button className="btn btn-primary" type="submit" disabled={savingProfile}>
                  {savingProfile ? 'Saving…' : 'Save Profile'}
                  {!savingProfile && <span>→</span>}
                </button>
              </div>
            </form>

            <form className="profile-card" id="travel" onSubmit={saveProfile}>
              <div className="profile-card-head">
                <span className="kicker">Travel preferences</span>
                <h2>How you like to travel</h2>
                <p>These inform recommendations and the filters we pre-select for you.</p>
              </div>
              <div className="form-group">
                <label htmlFor="profile-interests">Interests</label>
                <input
                  id="profile-interests"
                  name="interests"
                  value={profile.interests}
                  onChange={update}
                  placeholder="Spa, Hiking, Mindful dining"
                />
                <span className="muted small">Separate with commas.</span>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="profile-dietary">Dietary needs</label>
                  <input
                    id="profile-dietary"
                    name="dietary"
                    value={profile.dietary}
                    onChange={update}
                    placeholder="Halal, Vegetarian"
                  />
                  <span className="muted small">Used by nearby restaurant filters.</span>
                </div>
                <div className="form-group">
                  <label htmlFor="profile-style">Travel style</label>
                  <select id="profile-style" name="travelStyle" value={profile.travelStyle} onChange={update}>
                    <option value="slow">Slow & restorative</option>
                    <option value="balanced">Balanced</option>
                    <option value="active">Active & outdoors</option>
                    <option value="luxury">Quiet luxury</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="profile-goals">Wellness goals</label>
                <input
                  id="profile-goals"
                  name="wellnessGoals"
                  value={profile.wellnessGoals}
                  onChange={update}
                  placeholder="Relaxation, Detox, Fitness"
                />
              </div>
              <div className="form-actions-row">
                <button className="btn btn-primary" type="submit" disabled={savingProfile}>
                  {savingProfile ? 'Saving…' : 'Save Preferences'}
                  {!savingProfile && <span>→</span>}
                </button>
              </div>
            </form>

            <form className="profile-card" id="budget" onSubmit={saveProfile}>
              <div className="profile-card-head">
                <span className="kicker">Budget preference</span>
                <h2>Your usual travel budget</h2>
                <p>
                  This is a profile-level guide used to pre-fill new trips. Each trip still keeps its own
                  independent budget.
                </p>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="profile-budget-min">Typical minimum (PKR)</label>
                  <input
                    id="profile-budget-min"
                    name="budgetMin"
                    type="number"
                    min="0"
                    step="500"
                    value={profile.budgetMin}
                    onChange={update}
                  />
                  <FieldError>{profileErrors['budgetPreference.min']}</FieldError>
                </div>
                <div className="form-group">
                  <label htmlFor="profile-budget-max">Typical maximum (PKR)</label>
                  <input
                    id="profile-budget-max"
                    name="budgetMax"
                    type="number"
                    min="0"
                    step="500"
                    value={profile.budgetMax}
                    onChange={update}
                  />
                  <FieldError>{profileErrors['budgetPreference.max']}</FieldError>
                </div>
              </div>
              <div className="form-actions-row">
                <button className="btn btn-primary" type="submit" disabled={savingProfile}>
                  {savingProfile ? 'Saving…' : 'Save Budget Preference'}
                  {!savingProfile && <span>→</span>}
                </button>
              </div>
            </form>

            <form className="profile-card" id="notifications" onSubmit={saveProfile}>
              <div className="profile-card-head">
                <span className="kicker">Smart reminders</span>
                <h2>When Voyager should nudge you</h2>
                <p>Reminders are generated from your real bookings and itinerary items.</p>
              </div>
              <div className="pref-grid">
                <label className="check-line">
                  <input
                    type="checkbox"
                    name="bookingReminders"
                    checked={profile.bookingReminders}
                    onChange={update}
                  />
                  <span>Booking reminders before check-in or treatment</span>
                </label>
                <label className="check-line">
                  <input
                    type="checkbox"
                    name="itineraryReminders"
                    checked={profile.itineraryReminders}
                    onChange={update}
                  />
                  <span>Itinerary reminders for each planned day</span>
                </label>
                <label className="check-line">
                  <input
                    type="checkbox"
                    name="departureReminders"
                    checked={profile.departureReminders}
                    onChange={update}
                  />
                  <span>Departure alerts for trips in the next 48 hours</span>
                </label>
                <label className="check-line">
                  <input type="checkbox" name="marketing" checked={profile.marketing} onChange={update} />
                  <span>Occasional journal notes and destination letters</span>
                </label>
              </div>
              <h3 className="pref-subhead">Delivery channels</h3>
              <div className="pref-grid">
                <label className="check-line">
                  <input type="checkbox" name="alertInApp" checked={profile.alertInApp} onChange={update} />
                  <span>In-app notifications (always available)</span>
                </label>
                <label className="check-line">
                  <input
                    type="checkbox"
                    name="alertCalendar"
                    checked={profile.alertCalendar}
                    onChange={update}
                  />
                  <span>Calendar downloads (.ics)</span>
                </label>
                <label className="check-line">
                  <input
                    type="checkbox"
                    name="alertEmail"
                    checked={profile.alertEmail}
                    onChange={update}
                  />
                  <span>Email copies of reminders and booking updates</span>
                </label>
                <label className="check-line">
                  <input
                    type="checkbox"
                    name="alertWhatsapp"
                    checked={profile.alertWhatsapp}
                    onChange={update}
                  />
                  <span>WhatsApp (optional integration; demo fallback is labelled)</span>
                </label>
                <label className="check-line">
                  <input
                    type="checkbox"
                    name="alertBrowserPush"
                    checked={profile.alertBrowserPush}
                    onChange={update}
                  />
                  <span>Browser push (enable the device in the notification centre)</span>
                </label>
              </div>
              <div className="v-notice v-notice-info">
                Each reminder shows how it was delivered. Email and WhatsApp are only marked as sent when the
                provider accepts the message, and the notification centre always keeps the in-app copy.
              </div>
              <div className="form-actions-row">
                <button className="btn btn-primary" type="submit" disabled={savingProfile}>
                  {savingProfile ? 'Saving…' : 'Save Reminder Settings'}
                  {!savingProfile && <span>→</span>}
                </button>
                <Link to="/notifications" className="btn btn-outline">
                  Open notifications<span>→</span>
                </Link>
              </div>
            </form>

            <form className="profile-card" id="security" onSubmit={changePassword}>
              <div className="profile-card-head">
                <span className="kicker">Security</span>
                <h2>Change your password</h2>
              </div>
              <div className="form-group">
                <label htmlFor="current-password">Current password</label>
                <input
                  id="current-password"
                  type="password"
                  value={passwords.currentPassword}
                  onChange={(event) =>
                    setPasswords((current) => ({ ...current, currentPassword: event.target.value }))
                  }
                  autoComplete="current-password"
                  required
                />
                <FieldError>{passwordErrors.currentPassword}</FieldError>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="new-password">New password</label>
                  <input
                    id="new-password"
                    type="password"
                    value={passwords.newPassword}
                    onChange={(event) =>
                      setPasswords((current) => ({ ...current, newPassword: event.target.value }))
                    }
                    autoComplete="new-password"
                    required
                  />
                  <FieldError>{passwordErrors.newPassword}</FieldError>
                  <span className="muted small">{PASSWORD_HINT}.</span>
                </div>
                <div className="form-group">
                  <label htmlFor="confirm-password">Confirm new password</label>
                  <input
                    id="confirm-password"
                    type="password"
                    value={passwords.confirm}
                    onChange={(event) =>
                      setPasswords((current) => ({ ...current, confirm: event.target.value }))
                    }
                    autoComplete="new-password"
                    required
                  />
                </div>
              </div>
              {passwordError && <div className="v-error-inline">{passwordError}</div>}
              <button className="btn btn-outline" type="submit" disabled={savingPassword}>
                {savingPassword ? 'Updating…' : 'Update Password'}
                {!savingPassword && <span>→</span>}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
