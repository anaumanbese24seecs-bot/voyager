import { Link } from 'react-router-dom';

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M7.5 2.5h9A5 5 0 0 1 21.5 7.5v9a5 5 0 0 1-5 5h-9a5 5 0 0 1-5-5v-9a5 5 0 0 1 5-5Zm0 2A3 3 0 0 0 4.5 7.5v9a3 3 0 0 0 3 3h9a3 3 0 0 0 3-3v-9a3 3 0 0 0-3-3h-9Zm4.5 3.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.2-.9a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Z"
        fill="currentColor"
      />
    </svg>
  );
}

function PinterestIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M12.04 2C6.58 2 3.5 5.42 3.5 9.15c0 1.94.74 3.66 2.34 4.3.26.1.5.01.58-.28.05-.2.18-.71.23-.93.08-.28.05-.38-.17-.62-.46-.55-.76-1.27-.76-2.28 0-2.94 2.2-5.57 5.72-5.57 3.12 0 4.84 1.91 4.84 4.46 0 3.36-1.49 6.19-3.7 6.19-1.22 0-2.13-.99-1.84-2.21.35-1.47 1.03-3.06 1.03-4.12 0-.95-.51-1.74-1.57-1.74-1.24 0-2.24 1.28-2.24 3 0 1.1.37 1.85.37 1.85l-1.5 6.35c-.45 1.9-.07 4.24-.04 4.48.02.14.2.17.28.07.12-.15 1.62-2.01 2.13-3.86.14-.53.83-3.23.83-3.23.41.78 1.61 1.47 2.89 1.47 3.8 0 6.38-3.47 6.38-8.12C20.5 5.1 17.03 2 12.04 2Z"
        fill="currentColor"
      />
    </svg>
  );
}

export default function Footer() {
  return (
    <footer className="voyager-footer">
      <section className="voyager-footer-cta" aria-labelledby="voyager-footer-cta-title">
        <div className="voyager-footer-checker voyager-footer-checker-top" aria-hidden="true" />
        <div className="voyager-footer-cta-inner">
          <p className="voyager-footer-cta-kicker">PLAN THIS JOURNEY</p>
          <h2 id="voyager-footer-cta-title" className="voyager-footer-cta-title">
            Could this be your next journey?
          </h2>
          <p className="voyager-footer-cta-text">
            Tell us your preferred dates and any questions. We&apos;ll share current availability and a clear breakdown of what is included.
          </p>
          <Link to="/contact" className="voyager-footer-cta-btn">
            <span className="voyager-footer-cta-diamond" aria-hidden="true" />
            Enquire About This Trip
          </Link>
        </div>
        <div className="voyager-footer-checker voyager-footer-checker-bottom" aria-hidden="true" />
      </section>

      <section className="voyager-footer-main" aria-label="Footer">
        <div className="voyager-footer-main-inner">
          <div className="voyager-footer-top-grid">
            <div className="voyager-footer-brand-col">
              <div className="voyager-footer-wordmark">Voyager</div>
              <p className="voyager-footer-brand-desc">
                Voyager creates meaningful journeys shaped by discovery, place, and the moments that stay with you.
              </p>
              <div className="voyager-footer-social">
                <span className="voyager-footer-social-label">FOLLOW US</span>
                <div className="voyager-footer-social-icons">
                  <a
                    className="voyager-footer-social-link"
                    href="https://instagram.com"
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label="Instagram"
                  >
                    <InstagramIcon />
                  </a>
                  <a
                    className="voyager-footer-social-link"
                    href="https://pinterest.com"
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label="Pinterest"
                  >
                    <PinterestIcon />
                  </a>
                </div>
              </div>
            </div>

            <div className="voyager-footer-nav-col">
              <div className="voyager-footer-nav-group">
                <h3 className="voyager-footer-nav-heading">NAVIGATION</h3>
                <ul className="voyager-footer-nav-list">
                  <li><Link to="/">Home</Link></li>
                  <li><Link to="/about">About</Link></li>
                  <li><Link to="/contact">Contact</Link></li>
                </ul>
              </div>
              <div className="voyager-footer-nav-group">
                <h3 className="voyager-footer-nav-heading">JOURNEYS</h3>
                <ul className="voyager-footer-nav-list">
                  <li><Link to="/destinations">Destinations</Link></li>
                  <li><Link to="/resorts">Resorts</Link></li>
                  <li><Link to="/spa">Spa</Link></li>
                  <li><Link to="/guides">Guides</Link></li>
                </ul>
              </div>
              <div className="voyager-footer-nav-group">
                <h3 className="voyager-footer-nav-heading">LEGAL</h3>
                <ul className="voyager-footer-nav-list">
                  <li><Link to="/privacy">Privacy Policy</Link></li>
                  <li><Link to="/terms">Terms of Service</Link></li>
                </ul>
              </div>
            </div>
          </div>

          <div className="voyager-footer-divider" aria-hidden="true" />

          <div className="voyager-footer-contact-grid">
            <div className="voyager-footer-contact-item">
              <span className="voyager-footer-contact-label">EMAIL</span>
              <a className="voyager-footer-contact-value" href="mailto:hello@voyagertravel.com">
                hello@voyagertravel.com
              </a>
            </div>
            <div className="voyager-footer-contact-item">
              <span className="voyager-footer-contact-label">PHONE</span>
              <a className="voyager-footer-contact-value" href="tel:+923088806651">
                +92 308 8806651
              </a>
            </div>
            <div className="voyager-footer-contact-item">
              <span className="voyager-footer-contact-label">STUDIO</span>
              <span className="voyager-footer-contact-value">Islamabad, Pakistan</span>
            </div>
          </div>
        </div>
      </section>

      <section className="voyager-footer-wordmark-section" aria-label="Voyager">
        <div className="voyager-footer-wordmark-section-inner">
          <div className="voyager-footer-oversized" aria-hidden="true">Voyager</div>
          <div className="voyager-footer-bottom-row">
            <p className="voyager-footer-copyright">© 2026 Voyager Wellness Travel. All rights reserved.</p>
            <p className="voyager-footer-tagline">Meaningful journeys, shaped by discovery and the moments in between.</p>
          </div>
        </div>
      </section>
    </footer>
  );
}