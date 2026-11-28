import { useState } from 'react';

const IMAGE_FALLBACK = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%25%22 height=%22100%25%22%3E%3Crect width=%22100%25%22 height=%22100%25%22 fill=%22%23E9DCC7%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 fill=%22%236B6B6B%22 font-family=%22Inter%2C sans-serif%22 font-size=%2214%22%3EMap%20unavailable%3C/text%3E%3C/svg%3E';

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

export default function Contact() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (errors[name]) {
      setErrors({ ...errors, [name]: '' });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length === 0) {
      setSubmitted(true);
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
                Thank you for reaching out. We'll get back to you via WhatsApp or
                email shortly.
              </div>
              <button className="btn btn-primary" onClick={() => setSubmitted(false)}>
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
            <h2>Get in Touch</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="John Doe"
                  value={form.name}
                  onChange={handleChange}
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
                />
                {errors.message && <span className="error-text">{errors.message}</span>}
              </div>

              <button className="btn btn-submit" type="submit">
                Send Message<span>→</span>
              </button>
            </form>
          </div>

          <div className="contact-info">
            <h3>Contact Information</h3>
            <p>
              <span>•</span> Resort Road, Islamabad, Pakistan
            </p>
            <p>
              <span>@</span> contact@voyager.example
            </p>
            <p>
              <span>☎</span> +92 51 000 0000
            </p>
            <div className="map-placeholder">
              <FallbackImg
                src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?q=80&w=600&auto=format&fit=crop"
                alt="Resort location map"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
