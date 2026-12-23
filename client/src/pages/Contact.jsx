import { useEffect, useState } from 'react';
import MapView from '../components/MapView';
import { useAuth } from '../context/AuthContext';
import { CONTACT } from '../config/contact';
import api, { getApiError } from '../api/client';

const emptyForm = { name: '', email: '', phone: '', subject: '', message: '' };

export default function Contact() {
  const { user } = useAuth();
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (!user) return;
    setForm((current) => ({
      ...current,
      name: current.name || user.name || '',
      email: current.email || user.email || '',
      phone: current.phone || user.phone || '',
    }));
  }, [user]);

  const validate = () => {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = 'Full name is required.';
    if (!form.email.trim()) newErrors.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      newErrors.email = 'Please enter a valid email address.';
    }
    if (!form.phone.trim()) newErrors.phone = 'Phone/WhatsApp number is required.';
    if (!form.subject.trim()) newErrors.subject = 'Subject is required.';
    if (!form.message.trim()) newErrors.message = 'Please enter a message.';
    return newErrors;
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: '' }));
    if (serverError) setServerError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    setServerError('');
    try {
      await api.post('/contact', form);
      setSubmitted(true);
    } catch (error) {
      const parsed = getApiError(error);
      setErrors(parsed.fieldErrors);
      setServerError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="contact">
        <div className="container">
          <div className="contact-layout">
            <div className="contact-form">
              <h2>Message Sent</h2>
              <div className="confirmation">
                Thank you for reaching out. We'll get back to you via WhatsApp or email shortly.
              </div>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setSubmitted(false);
                  setForm(emptyForm);
                }}
              >
                Send Another Message<span>→</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="contact">
      <div className="container">
        <div className="contact-layout">
          <div className="contact-form">
            <h1>Get in Touch</h1>
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="John Doe"
                  value={form.name}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.name)}
                />
                {errors.name && <span className="error-text">{errors.name}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="email">Email Address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="john@example.com"
                  value={form.email}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.email)}
                />
                {errors.email && <span className="error-text">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone / WhatsApp</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="+92 300 0000000"
                  value={form.phone}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.phone)}
                />
                {errors.phone && <span className="error-text">{errors.phone}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="subject">Subject</label>
                <input
                  id="subject"
                  name="subject"
                  type="text"
                  placeholder="Itinerary question"
                  value={form.subject}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.subject)}
                />
                {errors.subject && <span className="error-text">{errors.subject}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="message">Message</label>
                <textarea
                  id="message"
                  name="message"
                  placeholder="Type your message here..."
                  value={form.message}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.message)}
                />
                {errors.message && <span className="error-text">{errors.message}</span>}
              </div>

              {serverError && <div className="v-error-inline">{serverError}</div>}

              <button className="btn btn-submit" type="submit" disabled={submitting}>
                {submitting ? 'Sending…' : 'Send Message'}
                {!submitting && <span>→</span>}
              </button>
              <p className="muted small contact-privacy">
                Your message is stored in the Voyager dashboard so the team can reply. It is never sold or
                used for marketing.
              </p>
            </form>
          </div>

          <div className="contact-info">
            <h3>Contact Information</h3>
            <p>
              <span>•</span> Resort Road, Islamabad, Pakistan
            </p>
            <p>
              <span>@</span> <a href={CONTACT.emailHref}>{CONTACT.email}</a>
            </p>
            <p>
              <span>☎</span> <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
            </p>
            <div className="map-placeholder">
              <MapView
                center={{ lat: 33.6844, lng: 73.0479 }}
                zoom={12}
                height={230}
                markers={[
                  {
                    id: 'voyager-studio',
                    lat: 33.6844,
                    lng: 73.0479,
                    name: 'Voyager Travel Studio',
                    subtitle: 'Resort Road, Islamabad',
                  },
                ]}
              />
            </div>
            <p className="map-caption muted small">
              Map data © OpenStreetMap contributors. The marker shows our demonstration studio location.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
