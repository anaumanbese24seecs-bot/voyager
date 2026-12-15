import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import Img from '../components/Img';
import { ErrorPanel, Loader, SectionHeader } from '../components/UI';
import { DestinationCard, ExperienceCard } from '../components/Cards';

const MARQUEE_PHRASES = [
  'GOOD DAYS, GOOD PLACES, GOOD MEMORIES',
  'TAKE THE SCENIC ROUTE',
  'A LITTLE MORE SUMMER',
  'WANDER A LITTLE FURTHER',
  'FIND YOUR OWN PARADISE',
];

const HERO_SLIDES = [
  {
    name: 'LOS ANGELES',
    eyebrow: 'Pacific light · California',
    image: '/images/home/los-angeles.jpg',
    description:
      'Follow the coast where city streets meet open water, and every late-afternoon drive feels like a scene worth keeping.',
  },
  {
    name: 'ROME',
    eyebrow: 'Old stone · New stories',
    image: '/images/home/rome.jpg',
    description:
      'Wander without a timetable through sun-warmed piazzas, storied ruins, and neighbourhood tables made for lingering.',
  },
  {
    name: 'Japan',
    eyebrow: 'Stillness · Detail · Discovery',
    image: '/images/home/japan.jpg',
    description:
      'Move between mountain quiet and vivid city ritual, finding beauty in the thoughtful details along the way.',
  },
];

const HANDPICKED_DESTINATIONS = [
  {
    name: 'Nepal',
    image: '/images/home/destinations/nepal.jpg',
    note: 'Himalayan stillness, temple mornings and paths that climb into clear blue air.',
  },
  {
    name: 'New York',
    image: '/images/home/destinations/new-york.jpg',
    note: 'Harbour light, neighbourhood rituals and a skyline that always keeps moving.',
  },
  {
    name: 'Paris',
    image: '/images/home/destinations/paris.jpg',
    note: 'Museum mornings, garden walks and long café afternoons beside the Seine.',
  },
  {
    name: 'Portofino',
    image: '/images/home/destinations/portofino.jpg',
    note: 'Painted villas, quiet coves and slow lunches along the Ligurian coast.',
  },
  {
    name: 'San Francisco',
    image: '/images/home/destinations/san-francisco.jpg',
    note: 'Pacific fog, steep streets and red bridges meeting the edge of the ocean.',
  },
  {
    name: 'Switzerland',
    image: '/images/home/destinations/switzerland.jpg',
    note: 'Alpine valleys, crisp mountain light and trails beneath wide-open skies.',
  },
];

export default function Home() {
  const { data, loading, error, refetch } = useApi('/home');
  const [activeSlide, setActiveSlide] = useState(0);
  const [slideshowPaused, setSlideshowPaused] = useState(false);
  const destinationsTrackRef = useRef(null);
  const aboutSectionRef = useRef(null);
  const handpickedRef = useRef(null);
  const [aboutProgress, setAboutProgress] = useState(0);
  const [handpickedEntrance, setHandpickedEntrance] = useState(0);
  const [handpickedCarousel, setHandpickedCarousel] = useState(0);
  const [aboutLetterPressed, setAboutLetterPressed] = useState(false);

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

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (slideshowPaused || reducedMotion.matches) return undefined;
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [slideshowPaused]);

  useEffect(() => {
    const el = aboutSectionRef.current;
    if (!el) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;

    const update = () => {
      raf = 0;
      if (reducedMotion.matches) {
        setAboutProgress(1);
        return;
      }

      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;

      // Scroll-linked progress: 0 before the section enters, 1 once it settles.
      // Reverses naturally when scrolling back out in either direction.
      const enter = (vh - rect.top) / (vh * 0.55);
      const leave = (rect.bottom) / (vh * 0.55);
      const next = Math.min(1, Math.max(0, Math.min(enter, leave)));
      setAboutProgress((prev) => (Math.abs(prev - next) < 0.001 ? prev : next));
    };

    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Handpicked section: stage 1 (heading + carousel entrance) and stage 2
  // (horizontal carousel) share one scroll-driven progress value, so the two
  // entrances overlap exactly and hand off without a jump.
  useEffect(() => {
    const el = handpickedRef.current;
    if (!el) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;

    const update = () => {
      raf = 0;
      if (reducedMotion.matches) {
        setHandpickedEntrance(1);
        // Enough progress to open the stack without hiding the first cards.
        setHandpickedCarousel(0.34);
        return;
      }

      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const stickyTravel = Math.max(1, el.offsetHeight - vh);

      // Entrance starts when the section is still low in the viewport and
      // finishes exactly when it pins at the top (rect.top === 0). This makes
      // the heading/carousel visibly travel from bottom to top with the scroll.
      const enterStart = vh * 0.8;
      const entrance = (enterStart - rect.top) / enterStart;

      // Horizontal stage starts only after entrance settles, while the section
      // is pinned; vertical scrolling then opens/slides the card strip.
      const carousel = -rect.top / Math.max(1, stickyTravel);

      const nextEntrance = Math.min(1, Math.max(0, entrance));
      const nextCarousel = Math.min(1, Math.max(0, carousel));
      setHandpickedEntrance((prev) => (Math.abs(prev - nextEntrance) < 0.001 ? prev : nextEntrance));
      setHandpickedCarousel((prev) => (Math.abs(prev - nextCarousel) < 0.001 ? prev : nextCarousel));
    };

    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const currentSlide = HERO_SLIDES[activeSlide];
  const scrollDestinations = (direction) => {
    // Manual buttons drive the same progress value used by vertical scrolling,
    // so the stack opening and strip movement stay in sync.
    setHandpickedCarousel((current) => Math.min(1, Math.max(0, current + direction * 0.25)));
  };

  const clamp01 = (value) => Math.min(1, Math.max(0, value));
  const easeOut = (value) => 1 - Math.pow(1 - value, 3);
  const aboutShift = (start, end, distance) => {
    const t = easeOut(clamp01((aboutProgress - start) / (end - start)));
    return `${(1 - t) * distance}px`;
  };

  const aboutTitleStyle = {
    transform: `translateY(calc(${aboutShift(0.08, 0.8, 34)} + var(--heading-shift, 0px)))`,
  };
  const aboutTextStyle = { transform: `translateY(${aboutShift(0.22, 0.92, 26)})` };
  const aboutLeftStyle = { transform: `translateY(${aboutShift(0.02, 0.8, 40)})` };
  const aboutRightStyle = { transform: `translateY(${aboutShift(0.1, 0.86, 34)})` };

  // Entrance vars: section pins at top; CSS moves heading bottom -> top and
  // the card stack bottom-right -> centre. Stage 2 vars then open/slide cards.
  const handpickedEnter = easeOut(clamp01(handpickedEntrance));
  const handpickedOpen = clamp01(handpickedCarousel * 3);
  const handpickedSectionStyle = {
    '--handpicked-enter': handpickedEnter,
    '--carousel-open': handpickedOpen,
    '--carousel-progress': handpickedCarousel,
  };

  return (
    <div className="home">
      <section
        className="hero home-hero"
        aria-roledescription="carousel"
        aria-label="Featured destinations"
      >
        <div className="home-hero-slides" aria-hidden="true">
          {HERO_SLIDES.map((slide, index) => (
            <Img
              key={slide.name}
              src={slide.image}
              alt=""
              className={`home-hero-image ${index === activeSlide ? 'is-active' : ''}`}
            />
          ))}
        </div>

        <div className="home-hero-shade" aria-hidden="true" />
        <div className="hero-brand" aria-label="Voyager">
          Voyager
        </div>

        <div className="hero-story" key={currentSlide.name}>
          <span className="hero-story-eyebrow">{currentSlide.eyebrow}</span>
          <h1>{currentSlide.name}</h1>
          <p>{currentSlide.description}</p>
          <Link to="/destinations" className="hero-story-link">
            Explore destinations <span aria-hidden="true">↗</span>
          </Link>
        </div>

        <div className="hero-carousel-controls">
          <div className="hero-slide-dots" aria-label="Choose a featured destination">
            {HERO_SLIDES.map((slide, index) => (
              <button
                key={slide.name}
                type="button"
                className={index === activeSlide ? 'is-active' : ''}
                onClick={() => setActiveSlide(index)}
                aria-label={`Show ${slide.name}`}
                aria-current={index === activeSlide ? 'true' : undefined}
              >
                <span>{String(index + 1).padStart(2, '0')}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="hero-pause"
            onClick={() => setSlideshowPaused((current) => !current)}
            aria-label={slideshowPaused ? 'Play destination slideshow' : 'Pause destination slideshow'}
          >
            {slideshowPaused ? 'Play' : 'Pause'}
          </button>
        </div>

        <span className="hero-scroll-note">Scroll to roam ↓</span>
      </section>

      <section className="home-about" aria-labelledby="home-about-title" ref={aboutSectionRef}>
        <div className={`home-about-collage${aboutLetterPressed ? ' is-letter-pressed' : ''}`} style={aboutLeftStyle}>
          <Img
            className="home-about-photos"
            src="/images/home/about/photo-stack.png"
            alt=""
          />
          <button
            type="button"
            className={`home-about-envelope-hit${aboutLetterPressed ? ' is-pressed' : ''}`}
            aria-label="Move letter"
            aria-pressed={aboutLetterPressed}
            onClick={() => setAboutLetterPressed((current) => !current)}
          >
            <Img
              className="home-about-envelope"
              src="/images/home/about/open-envelope.png"
              alt=""
            />
          </button>
        </div>

        <div className="home-about-copy">
          <h2 id="home-about-title" className="home-about-title-animate" style={aboutTitleStyle}>
            <span>About</span>
            <span>Us</span>
          </h2>
          <p className="home-about-text" style={aboutTextStyle}>
            We believe the best journeys begin with understanding what you need, not just where you want to go.<br />
            Voyager was created to make travel feel less like planning and more like living. From discovering destinations and finding the perfect stay to planning activities, booking experiences, organizing your itinerary, setting reminders, and keeping track of your travel plans, we bring everything together in one place.<br />
            Less time juggling tabs, more time looking forward to the moments that matter.
          </p>
        </div>

        <div className="home-about-postcard home-about-postcard-stack" style={aboutRightStyle} aria-hidden="true">
          <Img className="home-about-postcard-base" src="/images/home/about/postcard.jpg" alt="" />
          <Img className="home-about-postcard-top" src="/images/postcardsectionplaceholder.jpg" alt="" />
        </div>
      </section>

      <section className="home-atlas" aria-labelledby="home-atlas-title">
        <div className="home-atlas-heading">
          <span>Three cities, one open invitation</span>
          <h2 id="home-atlas-title">Where to next?</h2>
        </div>
        <div className="home-atlas-map" aria-hidden="true" />
      </section>

      <div className="handpicked-scroll" ref={handpickedRef}>
        <section className="handpicked-destinations" aria-labelledby="handpicked-title" style={handpickedSectionStyle}>
          <div className="handpicked-heading">
            <span className="handpicked-index">03 / Destinations</span>
            <div>
              <h2 id="handpicked-title">Handpicked Destinations</h2>
              <p>
                Our edit of places worth crossing the map for?chosen for their atmosphere, stories,
                and the kind of moments that stay with you long after the journey home.
              </p>
            </div>
            <div className="handpicked-controls" aria-label="Destination carousel controls">
              <button type="button" onClick={() => scrollDestinations(-1)} aria-label="Previous destinations">
                ?
              </button>
              <button type="button" onClick={() => scrollDestinations(1)} aria-label="Next destinations">
                ?
              </button>
            </div>
          </div>

          <div className="handpicked-carousel-stage">
            <div className="handpicked-track" ref={destinationsTrackRef}>
              <div className="handpicked-track-inner">
                {HANDPICKED_DESTINATIONS.map((destination, index) => (
                  <div className="handpicked-card-slot" style={{ '--card-index': index }} key={destination.name}>
                    <article
                      className="destination-polaroid"
                      style={{ '--polaroid-tilt': `${index % 2 === 0 ? -1.4 : 1.4}deg` }}
                    >
                      <div className="destination-polaroid-image">
                        <Img src={destination.image} alt={`${destination.name} travel view`} />
                        <span>{String(index + 1).padStart(2, '0')}</span>
                      </div>
                      <div className="destination-polaroid-copy">
                        <h3>{destination.name}</h3>
                        <p>{destination.note}</p>
                      </div>
                    </article>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="handpicked-footer">
            <span>Drag to explore</span>
            <Link to="/destinations">View all destinations ?</Link>
          </div>
        </section>
      </div>

      <div className="marquee-container home-marquee">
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
