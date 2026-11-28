import { Link } from 'react-router-dom';

const IMAGE_FALLBACK = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%25%22 height=%22100%25%22%3E%3Crect width=%22100%25%22 height=%22100%25%22 fill=%22%23E9DCC7%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 fill=%22%236B6B6B%22 font-family=%22Inter%2C sans-serif%22 font-size=%2214%22%3EImage%20unavailable%3C/text%3E%3C/svg%3E';

const FallbackImg = ({ src, alt, className, ...rest }) => (
  <img
    src={src}
    alt={alt}
    className={className}
    onError={(e) => {
      e.target.onerror = null;
      e.target.src = IMAGE_FALLBACK;
    }}
    {...rest}
  />
);

export default function Home() {
  return (
    <div className="home">
      {/* Marquee Strip */}
      <div className="marquee-container">
        <div className="marquee-strip">
          <div className="marquee-item">GOOD DAYS, GOOD PLACES, GOOD MEMORIES</div>
          <div className="marquee-item">TAKE THE SCENIC ROUTE</div>
          <div className="marquee-item">A LITTLE MORE SUMMER</div>
          <div className="marquee-item">WANDER A LITTLE FURTHER</div>
          <div className="marquee-item">FIND YOUR OWN PARADISE</div>
          <div className="marquee-item">GOOD DAYS, GOOD PLACES, GOOD MEMORIES</div>
          <div className="marquee-item">TAKE THE SCENIC ROUTE</div>
          <div className="marquee-item">A LITTLE MORE SUMMER</div>
          <div className="marquee-item">WANDER A LITTLE FURTHER</div>
          <div className="marquee-item">FIND YOUR OWN PARADISE</div>
        </div>
      </div>

      <section className="hero">
        <div className="hero-background">
          <FallbackImg
            src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=2070&auto=format&fit=crop"
            alt="Coastal sunrise sunset beach"
          />
        </div>

        <div className="hero-content">
          <span className="hero-kicker">Wellness Travel for Solo Journeys</span>
          <h1>From Sunrise to Sunset</h1>
          <div className="hero-actions">
            <Link to="/resort-spa">
              <button className="btn btn-primary">Explore Services<span>→</span></button>
            </Link>
            <Link to="/contact">
              <button className="btn btn-outline">Plan Your Trip<span>→</span></button>
            </Link>
          </div>
        </div>

        {/* Floating decorative objects */}
        <div className="floating-object sun">SUN</div>
        <div className="floating-object postcard">POST</div>
        <div className="floating-object seashell">SHELL</div>
        <div className="floating-object surfboard">SURF</div>
      </section>

      <section className="value-section">
        <div className="container">
          <div className="section-header value-header">
            <span className="kicker">Featured Moments</span>
            <h2>Sunrise, Spa &amp; Coastal Escapes</h2>
          </div>
          <div className="value-grid">
            <article className="value-card reveal">
              <div className="value-image">
                <FallbackImg
                  src="/sunriseyogasession.jpg"
                  alt="Sunrise yoga session on the garden terrace"
                />
              </div>
              <div className="value-content">
                <span className="value-tag">Wellness</span>
                <h3>Sunrise Yoga Session</h3>
              </div>
            </article>
            <article className="value-card reveal">
              <div className="value-image">
                <FallbackImg
                  src="/aromatherapymassage.jpg"
                  alt="Aromatherapy massage in Spa Wing A"
                />
              </div>
              <div className="value-content">
                <span className="value-tag">Spa</span>
                <h3>Aromatherapy Massage</h3>
              </div>
            </article>
            <article className="value-card reveal">
              <div className="value-image">
                <FallbackImg
                  src="https://images.unsplash.com/photo-1533105079780-92b9be482077?q=80&w=1000&auto=format&fit=crop"
                  alt="Amalfi Coast cliffside"
                />
              </div>
              <div className="value-content">
                <span className="value-tag">Italy</span>
                <h3>Amalfi Coast Escape</h3>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="destinations-section">
        <div className="container">
          <div className="section-header">
            <span className="kicker">Destination Discovery</span>
            <h2>Coastal escapes &amp; mountain retreats</h2>
            <p>
              Hand-picked wellness destinations photographed with the warmth of
              a travel journal — from Hunza to the Amalfi Coast.
            </p>
          </div>
          <div className="destinations-grid">
            <article className="destination-card reveal">
              <div className="destination-image">
                <FallbackImg
                  src="https://images.unsplash.com/photo-1533105079780-92b9be482077?q=80&w=1000&auto=format&fit=crop"
                  alt="Amalfi Coast cliffside"
                />
              </div>
              <div className="destination-content">
                <span className="destination-tag">Italy</span>
                <h3>The Amalfi Coast</h3>
                <p>Cliffside wellness retreats and seaside dining.</p>
                <div className="destination-meta">
                  <span>From PKR 85,000</span>
                  <Link to="/resort-spa" className="view-destination">
                    View →
                  </Link>
                </div>
              </div>
            </article>
            <article className="destination-card reveal">
              <div className="destination-image">
                <FallbackImg
                  src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1000&auto=format&fit=crop"
                  alt="Hunza Valley mountains"
                />
              </div>
              <div className="destination-content">
                <span className="destination-tag">Pakistan</span>
                <h3>Hunza Valley</h3>
                <p>Mountain serenity and northern hospitality.</p>
                <div className="destination-meta">
                  <span>From PKR 62,000</span>
                  <Link to="/resort-spa" className="view-destination">
                    View →
                  </Link>
                </div>
              </div>
            </article>
            <article className="destination-card reveal">
              <div className="destination-image">
                <FallbackImg
                  src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=1000&auto=format&fit=crop"
                  alt="Greek Islands whitewashed"
                />
              </div>
              <div className="destination-content">
                <span className="destination-tag">Greece</span>
                <h3>Greek Islands</h3>
                <p>Whitewashed streets and tranquil seas.</p>
                <div className="destination-meta">
                  <span>From PKR 94,000</span>
                  <Link to="/resort-spa" className="view-destination">
                    View →
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="experiences-section">
        <div className="container">
          <div className="section-header">
            <span className="kicker">Featured Experiences</span>
            <h2>Stay, wellness, dining &amp; adventure</h2>
            <p>
              Curated experiences designed for solo travelers seeking relaxation,
              self-care, and mindful discovery.
            </p>
          </div>
          <div className="experiences-grid">
            <article className="experience-card reveal">
              <div className="experience-image">
                <FallbackImg
                  src="/aromatherapymassage.jpg"
                  alt="Aromatherapy Massage spa"
                />
              </div>
              <div className="experience-content">
                <span className="experience-category">Spa</span>
                <h3>Aromatherapy Massage</h3>
                <p>60 minutes of coastal calm in Spa Wing A.</p>
                <span className="experience-price">PKR 4,500</span>
              </div>
            </article>
            <article className="experience-card reveal">
              <div className="experience-image">
                <FallbackImg
                  src="/sunriseyogasession.jpg"
                  alt="Sunrise Yoga Session terrace"
                />
              </div>
              <div className="experience-content">
                <span className="experience-category">Wellness</span>
                <h3>Sunrise Yoga Session</h3>
                <p>45 minutes on the Garden Terrace at dawn.</p>
                <span className="experience-price">PKR 2,200</span>
              </div>
            </article>
            <article className="experience-card reveal">
              <div className="experience-image">
                <FallbackImg
                  src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=800&auto=format&fit=crop"
                  alt="Wellness Dining Experience restaurant"
                />
              </div>
              <div className="experience-content">
                <span className="experience-category">Dining</span>
                <h3>Wellness Dining Experience</h3>
                <p>Dinner at the Terrace Restaurant overlooking the sea.</p>
                <span className="experience-price">PKR 3,800</span>
              </div>
            </article>
            <article className="experience-card reveal">
              <div className="experience-image">
                <FallbackImg
                  src="https://images.unsplash.com/photo-1551698618-1dfe5d97d256?q=80&w=800&auto=format&fit=crop"
                  alt="Guided Nature Walk mountain trail"
                />
              </div>
              <div className="experience-content">
                <span className="experience-category">Activity</span>
                <h3>Guided Nature Walk</h3>
                <p>2 hours along the Mountain Trail with a local guide.</p>
                <span className="experience-price">PKR 1,500</span>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="cta-content">
          <h2>Your next story is out there.</h2>
          <p>
            Start building your personalized wellness itinerary today.
          </p>
          <div className="cta-actions">
            <Link to="/resort-spa">
              <button className="btn btn-primary">Begin Your Journey<span>→</span></button>
            </Link>
            <Link to="/contact">
              <button className="btn btn-outline">Plan Your Trip<span>→</span></button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
