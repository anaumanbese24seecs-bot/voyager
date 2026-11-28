import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import Img from '../components/Img';
import { ErrorPanel, Loader, SectionHeader } from '../components/UI';
import { DestinationCard, ExperienceCard } from '../components/Cards';
import { formatPKR } from '../utils/format';

const MARQUEE_PHRASES = [
  'GOOD DAYS, GOOD PLACES, GOOD MEMORIES',
  'TAKE THE SCENIC ROUTE',
  'A LITTLE MORE SUMMER',
  'WANDER A LITTLE FURTHER',
  'FIND YOUR OWN PARADISE',
];

export default function Home() {
  const { data, loading, error, refetch } = useApi('/home');

  const destinations = data?.destinations || [];
  const experiences = data?.featuredExperiences || [];
  const marquee = data?.marquee?.length ? data.marquee : MARQUEE_PHRASES;

  const findExperience = (...names) =>
    experiences.find((item) => names.includes(item.name)) || experiences[names.length - 1];
  const findDestination = (slug) => destinations.find((item) => item.slug === slug);

  const orderedDestinations = ['amalfi-coast', 'hunza-valley', 'greek-islands']
    .map(findDestination)
    .filter(Boolean)
    .concat(destinations.filter((item) => !['amalfi-coast', 'hunza-valley', 'greek-islands'].includes(item.slug)))
    .slice(0, 3);

  const sunriseYoga = findExperience('Sunrise Yoga Session');
  const aromatherapy = findExperience('Aromatherapy Massage', 'Aromatherapy');
  const amalfi = findDestination('amalfi-coast') || destinations[0];

  const moments = [
    sunriseYoga && {
      to: sunriseYoga.serviceType === 'spa' ? `/spa/${sunriseYoga.slug}` : `/activities/${sunriseYoga.slug}`,
      image: sunriseYoga.image,
      tag: sunriseYoga.category || 'Wellness',
      name: sunriseYoga.name,
    },
    aromatherapy && {
      to: aromatherapy.serviceType === 'spa' ? `/spa/${aromatherapy.slug}` : `/activities/${aromatherapy.slug}`,
      image: aromatherapy.image,
      tag: aromatherapy.category || 'Spa',
      name: aromatherapy.name,
    },
    amalfi && {
      to: `/destinations/${amalfi.slug}`,
      image: amalfi.heroImage,
      tag: amalfi.country,
      name: amalfi.name,
    },
  ].filter(Boolean);

  const selectedExperiences = [
    findExperience('Aromatherapy Massage', 'Aromatherapy'),
    findExperience('Sunrise Yoga Session'),
    findExperience('Wellness Dining Experience'),
    findExperience('Guided Nature Walk'),
  ].filter(Boolean);

  const uniqueExperiences = selectedExperiences.filter(
    (item, index, list) => item && list.findIndex((other) => other?._id === item._id) === index
  );

  return (
    <div className="home">
      <div className="marquee-container">
        <div className="marquee-strip">
          {[0, 1].map((copy) =>
            marquee.map((phrase, index) => (
              <div className="marquee-item" key={`${copy}-${index}`}>
                {phrase}
              </div>
            ))
          )}
        </div>
      </div>

      <section className="hero">
        <div className="hero-background">
          <Img src="/images/greek-islands.jpg" alt="Coastal sunrise over a quiet beach" />
        </div>

        <div className="hero-content">
          <span className="hero-kicker">Wellness Travel for Solo Journeys</span>
          <h1>From Sunrise to Sunset</h1>
          <div className="hero-actions">
            <Link to="/resort-spa">
              <button className="btn btn-primary" type="button">
                Explore Services<span>→</span>
              </button>
            </Link>
            <Link to="/contact">
              <button className="btn btn-outline" type="button">
                Plan Your Trip<span>→</span>
              </button>
            </Link>
          </div>
        </div>

        <div className="floating-object sun">SUN</div>
        <div className="floating-object postcard">POST</div>
        <div className="floating-object seashell">SHELL</div>
        <div className="floating-object surfboard">SURF</div>
      </section>

      {error ? (
        <section className="container home-state">
          <ErrorPanel message={error.message} onRetry={refetch} />
        </section>
      ) : loading ? (
        <section className="container home-state">
          <Loader label="Folding the map…" />
        </section>
      ) : (
        <>
          <section className="value-section">
            <div className="container">
              <SectionHeader kicker="Featured Moments" title="Sunrise, Spa & Coastal Escapes" />
              <div className="value-grid">
                {moments.map((moment) => (
                  <Link className="value-card reveal" to={moment.to} key={moment.name}>
                    <div className="value-image">
                      <Img src={moment.image} alt={moment.name} />
                    </div>
                    <div className="value-content">
                      <span className="value-tag">{moment.tag}</span>
                      <h3>{moment.name}</h3>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <section className="destinations-section">
            <div className="container">
              <SectionHeader
                kicker="Destination Discovery"
                title="Coastal escapes & mountain retreats"
              >
                Hand-picked wellness destinations photographed with the warmth of a travel journal — from
                Hunza to the Amalfi Coast.
              </SectionHeader>
              <div className="destinations-grid">
                {orderedDestinations.map((destination) => (
                  <DestinationCard destination={destination} key={destination._id} />
                ))}
              </div>
            </div>
          </section>

          <section className="experiences-section">
            <div className="container">
              <SectionHeader kicker="Featured Experiences" title="Stay, wellness, dining & adventure">
                Curated experiences designed for solo travellers seeking relaxation, self-care, and mindful
                discovery.
              </SectionHeader>
              <div className="experiences-grid">
                {uniqueExperiences.map((service) => (
                  <ExperienceCard key={service._id} service={service} />
                ))}
              </div>
              <div className="section-tail-link">
                <Link to="/resort-spa" className="btn btn-text">
                  Browse every service<span>→</span>
                </Link>
              </div>
            </div>
          </section>

          <section className="home-journal">
            <div className="container journal-two-col">
              <div className="journal-note">
                <span className="kicker">From the journal</span>
                <h2>Plan less. Notice more.</h2>
                <p>
                  Voyager brings the spa diary, the mountain walk, the long lunch and the flight home into
                  one calm place. Start with a destination and let the days fill themselves.
                </p>
                <Link to="/about" className="btn btn-outline">
                  About Voyager<span>→</span>
                </Link>
              </div>
              <div className="journal-media">
                <Img src="/images/guide-hunza.jpg" alt="Hunza valley in autumn" />
                <span className="handwritten">a summer somewhere</span>
              </div>
            </div>
          </section>

          <section className="cta-section">
            <div className="cta-content">
              <h2>Your next story is out there.</h2>
              <p>Start building your personalized wellness itinerary today.</p>
              <div className="cta-actions">
                <Link to="/resort-spa">
                  <button className="btn btn-primary" type="button">
                    Begin Your Journey<span>→</span>
                  </button>
                </Link>
                <Link to="/contact">
                  <button className="btn btn-outline" type="button">
                    Plan Your Trip<span>→</span>
                  </button>
                </Link>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
