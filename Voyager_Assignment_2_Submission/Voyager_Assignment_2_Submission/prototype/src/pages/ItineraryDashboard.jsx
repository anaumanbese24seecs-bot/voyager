import { useState } from 'react';
import { INITIAL_ITINERARY } from '../data/services';

const IMAGE_FALLBACK = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%25%22 height=%22100%25%22%3E%3Crect width=%22100%25%22 height=%22100%25%22 fill=%22%23E9DCC7%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 fill=%22%236B6B6B%22 font-family=%22Inter%2C sans-serif%22 font-size=%2214%22%3EImage%20unavailable%3C/text%3E%3C/svg%3E';

const FallbackImg = ({ src, alt, ...rest }) => (
  <img
    src={src}
    alt={alt}
    onError={(e) => {
      e.target.onerror = null;
      e.target.src = IMAGE_FALLBACK;
    }}
    {...rest}
  />
);

const MOCK_ADDABLE_ITEMS = [
  {
    id: 'a1',
    day: 'Day 3',
    date: 'Oct 14, 2026',
    title: 'Wellness Dining Experience',
    time: '07:00 PM',
    price: 'PKR 3,800',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=300&auto=format&fit=crop',
  },
  {
    id: 'a2',
    day: 'Day 3',
    date: 'Oct 14, 2026',
    title: 'Guided Nature Walk',
    time: '10:00 AM',
    price: 'PKR 1,500',
    image: 'https://images.unsplash.com/photo-1551698618-1dfe5d97d256?q=80&w=300&auto=format&fit=crop',
  },
  {
    id: 'a3',
    day: 'Day 4',
    date: 'Oct 15, 2026',
    title: 'Sunrise Yoga Session',
    time: '08:00 AM',
    price: 'PKR 2,200',
    image: '/sunriseyogasession.jpg',
  },
];

export default function ItineraryDashboard() {
  const [itinerary, setItinerary] = useState([...INITIAL_ITINERARY]);
  const [budgetUsed, setBudgetUsed] = useState(12400);
  const [message, setMessage] = useState('');

  const totalBudget = 20000;

  const removeItem = (id) => {
    setItinerary(itinerary.filter((item) => item.id !== id));
    setMessage('Item removed from your itinerary.');
    setTimeout(() => setMessage(''), 3000);
  };

  const addItem = (item) => {
    const newItem = {
      id: item.id,
      day: item.day,
      date: item.date,
      title: item.title,
      time: item.time,
      status: 'Pending',
      image: item.image,
    };
    setItinerary([...itinerary, newItem]);
    setBudgetUsed(budgetUsed + parseInt(item.price.replace(/[^0-9]/g, '')));
    setMessage(`${item.title} added to your itinerary.`);
    setTimeout(() => setMessage(''), 3000);
  };

  return (
    <div className="itinerary">
      <div className="container">
        <div className="itinerary-header">
          <span className="kicker">My Itinerary</span>
          <h1>Your Travel Journal</h1>
          <p>
            A personalised timeline of your wellness trip — bookings, activities,
            reminders, and budget, all in one place.
          </p>
        </div>

        <div className="trip-cover">
          <FallbackImg
            src="https://images.unsplash.com/photo-1533105079780-92b9be482077?q=80&w=1600&auto=format&fit=crop"
            alt="Trip destination cover"
          />
          <div className="trip-cover-overlay">
            <span className="trip-cover-dates">Oct 12 – Oct 16, 2026</span>
            <h3>Pakistan Wellness Retreat</h3>
          </div>
        </div>

        <div className="dashboard-grid">
          <div className="trip-summary">
            <h3>Trip Overview</h3>
            <p>Pakistan Wellness Retreat</p>
            <p>Oct 12 – Oct 16, 2026 · 5 days</p>
            <p>{itinerary.length} activities planned</p>
          </div>

          <div className="budget-card">
            <h3>Budget Tracker</h3>
            <div className="budget-amount">
              PKR {budgetUsed.toLocaleString()} / PKR {totalBudget.toLocaleString()}
            </div>
            <div className="budget-progress">
              <div
                className="budget-progress-fill"
                style={{ width: `${Math.min((budgetUsed / totalBudget) * 100, 100)}%` }}
              ></div>
            </div>
            <div className="budget-text">
              {Math.round((budgetUsed / totalBudget) * 100)}% of budget used
            </div>
          </div>

          <aside className="aside-actions">
            <button
              className="btn btn-add-activity"
              onClick={() => {
                const item =
                  MOCK_ADDABLE_ITEMS[
                    Math.floor(Math.random() * MOCK_ADDABLE_ITEMS.length)
                  ];
                addItem(item);
              }}
            >
              + Add Activity<span>→</span>
            </button>
            <div className="alerts-card">
              <h3>Smart Reminders</h3>
              <p>
                Traffic- and weather-adjusted departure alerts via in-app,
                calendar, and WhatsApp.
              </p>
              <button className="btn btn-accent">Alert Settings<span>→</span></button>
            </div>
          </aside>
        </div>

        {message && (
          <div className="confirmation">
            ✦ {message}
          </div>
        )}

        <section className="itinerary-timeline">
          <h3>Trip Timeline</h3>
          <div className="timeline">
            {itinerary.map((item, index) => (
              <article key={item.id} className="timeline-item">
                <span className="timeline-marker" />
                <span className="timeline-time">{item.time}</span>
                <h4>{item.title}</h4>
                <p>{item.day} · {item.date}</p>
                <span
                  className="timeline-status"
                  style={{
                    backgroundColor: 'rgba(119, 124, 83, 0.15)',
                    color: '#777C53',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  {item.status}
                </span>
                <div className="timeline-actions">
                  <button
                    className="btn btn-text"
                    onClick={() => {
                      setMessage(`${item.title} opened for editing.`);
                      setTimeout(() => setMessage(''), 2000);
                    }}
                  >
                    Edit<span>→</span>
                  </button>
                  <button
                    className="btn btn-text"
                    onClick={() => removeItem(item.id)}
                  >
                    Cancel<span>→</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
