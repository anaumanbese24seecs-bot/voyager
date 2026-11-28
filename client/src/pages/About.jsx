import { Link } from 'react-router-dom';
import Img from '../components/Img';
import { Loader, PageHeader, SectionHeader } from '../components/UI';
import { useApi } from '../hooks/useApi';

const values = [
  {
    title: 'One plan, not six tabs',
    text: 'Stays, spa rituals, walks, dinner and transport live in one itinerary that you can change at any hour.',
  },
  {
    title: 'Budget-aware by design',
    text: 'Every recommendation can be filtered against the money you actually want to spend, with a running breakdown.',
  },
  {
    title: 'A journal, not a checkout',
    text: 'The design is warm, editorial and quiet. Planning is part of the holiday, not an obstacle before it.',
  },
];

export default function About() {
  const { data: stats, loading } = useApi('/stats');

  return (
    <div className="about-page page-shell">
      <div className="container">
        <PageHeader kicker="About Voyager" title="A softer way to plan a journey">
          Voyager is a fictional wellness travel company built around a real problem: the planning is
          scattered. We bring the resort, the spa diary, the nearby table and the flight home into one
          thoughtful place.
        </PageHeader>

        <div className="about-feature">
          <div className="about-feature-image">
            <Img src="/images/resort-amalfi.jpg" alt="A cliffside Voyager resort at golden hour" />
          </div>
          <div className="about-feature-copy">
            <span className="kicker">Our idea</span>
            <h2>Travel slowly. Keep what matters.</h2>
            <p>
              Voyager is designed for solo travellers who want a trip with room to breathe. That means a
              spa treatment that actually fits the day, a walk that starts before the heat, and a dinner
              reservation that leaves time for the sunset.
            </p>
            <p>
              We do not sell every part of the journey ourselves. Where another platform is better —
              flights, local tickets, a particular stay — we point you there, then help you record the
              booking so the whole trip still lives in one journal.
            </p>
            <Link className="btn btn-outline" to="/destinations">
              Explore destinations<span>→</span>
            </Link>
          </div>
        </div>

        <section className="about-values">
          <SectionHeader kicker="What we believe" title="Small decisions, better trips" />
          <div className="value-grid">
            {values.map((value) => (
              <article className="value-card about-value-card" key={value.title}>
                <div className="value-content">
                  <span className="value-tag">Voyager principle</span>
                  <h3>{value.title}</h3>
                  <p className="about-value-text">{value.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="about-stats">
          {loading ? (
            <Loader label="Counting the miles…" />
          ) : (
            <div className="stat-strip">
              {[
                ['Destinations', stats?.destinations],
                ['Resorts & stays', stats?.resorts],
                ['Wellness experiences', stats?.experiences],
                ['Traveller reviews', stats?.reviews],
              ].map(([label, value]) => (
                <div className="stat-cell" key={label}>
                  <strong>{value ?? '—'}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="about-journal">
          <div className="journal-note">
            <span className="kicker">The Voyager promise</span>
            <h2>Nothing invented. Nothing hidden.</h2>
            <p>
              Live place data comes from OpenStreetMap and live weather from Open-Meteo. Where a public
              service is unavailable, Voyager labels demonstration data clearly rather than pretending it
              is real. External bookings are recorded manually and never presented as synchronised.
            </p>
          </div>
          <div className="about-journal-image">
            <Img src="/images/guide-amalfi.jpg" alt="The Amalfi coast path" />
            <span className="stamp">made for slow days</span>
          </div>
        </section>

        <section className="cta-section about-cta">
          <div className="cta-content">
            <h2>Begin with a single day.</h2>
            <p>Choose a destination, set a budget and build the rest around how you want to feel.</p>
            <div className="cta-actions">
              <Link to="/trips" className="btn btn-primary">
                Start a trip<span>→</span>
              </Link>
              <Link to="/contact" className="btn btn-outline">
                Ask a question<span>→</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
