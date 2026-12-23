import { Link } from 'react-router-dom';
import { PageHeader } from '../components/UI';

const content = {
  privacy: {
    kicker: 'Privacy',
    title: 'What Voyager stores, and why',
    sections: [
      {
        heading: 'Account and travel data',
        body: 'Voyager stores the name, email address, phone number and travel preferences you provide when creating an account. Trips, bookings, reviews and saved places are linked to your user record so the journal can work across devices.',
      },
      {
        heading: 'Passwords',
        body: 'Passwords are hashed with bcrypt before storage. Voyager never stores or displays a plaintext password, and the API never returns the password hash.',
      },
      {
        heading: 'External services',
        body: 'Explore Nearby uses the public OpenStreetMap Overpass API and contact page maps use OpenStreetMap tiles. Weather uses Open-Meteo and route estimates use OSRM when enabled. These requests send coordinates or place queries, not your account identity.',
      },
      {
        heading: 'Notifications',
        body: 'Reminders are generated from your bookings and itinerary. In-app delivery is always recorded. Account and booking emails are sent through Google Gmail, so Google processes your email address and the message. Email and WhatsApp are marked as sent only when the provider accepts the message. You can turn reminder and booking emails off in Profile.',
      },
      {
        heading: 'Your controls',
        body: 'You can update or clear travel preferences at any time from Profile, remove itinerary items, cancel eligible bookings and dismiss notifications. Contact the team if you want your account deactivated.',
      },
    ],
  },
  terms: {
    kicker: 'Terms',
    title: 'A clear, fair use of the demo',
    sections: [
      {
        heading: 'A university project',
        body: 'Voyager is a functional MERN application built for an academic assignment. Resorts, spa treatments, prices and demonstration places are sample content. Live map data and weather are provided by public services and may change or be unavailable.',
      },
      {
        heading: 'Bookings and payment',
        body: 'Booking requests are saved in Voyager and confirmed by the resort team through the admin dashboard. No payment is taken online. External bookings are records you enter manually; Voyager does not synchronise with Skyscanner, Bookkaro, TicketWala or any other third party.',
      },
      {
        heading: 'Availability',
        body: 'Spa and activity availability is calculated against Voyager bookings and published capacity, then checked again on the server. It is a demonstration inventory, not a live connection to a resort property management system.',
      },
      {
        heading: 'Content and conduct',
        body: 'Reviews must reflect a genuine visit or intended visit. The administrator can remove abusive or misleading content and recalculate ratings. Do not enter another person’s private information into the contact form.',
      },
      {
        heading: 'External links',
        body: 'Links to partner sites are provided for convenience. Their terms and privacy practices apply once you leave Voyager.',
      },
    ],
  },
};

export default function Legal({ kind = 'privacy' }) {
  const page = content[kind] || content.privacy;
  return (
    <div className="page-shell legal-page">
      <div className="container">
        <PageHeader kicker={page.kicker} title={page.title}>
          Plain-language notes for the Voyager demonstration.
        </PageHeader>
        <div className="legal-body">
          {page.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              <p>{section.body}</p>
            </section>
          ))}
          <div className="legal-foot">
            <span className="handwritten">a summer somewhere</span>
            <Link to="/contact" className="btn btn-outline btn-small">
              Ask a question<span>→</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
