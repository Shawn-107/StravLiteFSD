// Page 5: the athlete profile and safety settings.
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { useProfile } from '../context/ProfileContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { ACTIVITIES } from '../utils/hazardInfo.js';
import PageHeader from '../components/common/PageHeader.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import SavedRoutes from '../components/profile/SavedRoutes.jsx';
import MyReports from '../components/profile/MyReports.jsx';
import NotificationPanel from '../components/profile/NotificationPanel.jsx';
import EmergencyContacts from '../components/profile/EmergencyContacts.jsx';
import SafetyGroup from '../components/profile/SafetyGroup.jsx';

function Section({ id, title, children, ref }) {
  return (
    <section ref={ref} aria-labelledby={`${id}-heading`} className="scroll-mt-20">
      <h2 id={`${id}-heading`} className="mb-3 text-lg font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function Profile() {
  const { profile, error, reload } = useProfile();
  const { alerts } = useNotifications();
  const { hash, key } = useLocation();
  const notifications = useRef(null);
  const loaded = Boolean(profile && alerts);

  // The bell in the header links straight to the notifications.
  useEffect(() => {
    if (loaded && hash === '#notifications') notifications.current.scrollIntoView();
  }, [loaded, hash, key]);

  if (error) {
    return (
      <>
        <PageHeader title="Profile" />
        <ErrorMessage message={error} onRetry={reload} />
      </>
    );
  }
  if (!profile) return <LoadingState label="Loading profile…" />;

  return (
    <>
      <PageHeader title="Profile" description="Your routes, reports and safety settings." />

      <section aria-label="Athlete" className="card mb-6 flex flex-wrap items-center gap-6 p-5">
        <span
          aria-hidden="true"
          className="flex size-16 items-center justify-center rounded-full bg-ink text-xl font-bold text-white"
        >
          {profile.avatar}
        </span>
        <div className="mr-auto">
          <p className="text-xl font-bold">{profile.name}</p>
          <p className="text-sm text-muted">
            Prefers {ACTIVITIES[profile.preferredActivity].label.toLowerCase()}
          </p>
        </div>
        <dl className="flex gap-8">
          {[
            ['Saved routes', profile.counts.savedRoutes],
            ['Reports submitted', profile.counts.reports],
          ].map(([label, count]) => (
            <div key={label}>
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-2xl font-bold tabular-nums">{count}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Section id="saved" title="Saved routes">
            <SavedRoutes routes={profile.savedRoutes} />
          </Section>
          <Section id="reports" title="My reports">
            <MyReports key={profile._id} userId={profile._id} onChange={reload} />
          </Section>
        </div>
        <div className="space-y-6">
          <Section id="notifications" title="Notifications" ref={notifications}>
            <NotificationPanel />
          </Section>
          <Section id="contacts" title="Emergency contacts">
            <EmergencyContacts
              key={profile._id}
              contacts={profile.emergencyContacts}
              onChange={reload}
            />
          </Section>
          <Section id="group" title="Safety group">
            <SafetyGroup
              key={profile._id}
              userId={profile._id}
              groupId={profile.groupId}
              onChange={reload}
            />
          </Section>
        </div>
      </div>
    </>
  );
}
