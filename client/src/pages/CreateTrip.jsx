import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ErrorPanel, FieldError, Loader } from '../components/UI';
import DestinationPostcard from '../components/voyages/DestinationPostcard';
import PhotoFrame from '../components/voyages/PhotoFrame';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import api, { getApiError } from '../api/client';
import { getDestinationBySlug, getDestinationForCatalogue } from '../data/destinations';
import { isoDate } from '../utils/format';
import { applySuggestedItinerary, tripDays } from '../utils/itinerary';

const STEPS = ['Where', 'When', 'Name it'];

const addDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return isoDate(date);
};

export default function CreateTrip() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { data: catalogue, loading, error, refetch } = useApi('/destinations?limit=100');
  const requested = getDestinationBySlug(searchParams.get('destination') || '');
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    destination: '',
    startDate: addDays(14),
    endDate: addDays(17),
    title: '',
    totalBudget: '',
    useTemplate: searchParams.get('template') === 'suggested',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState('');

  const options = useMemo(
    () =>
      (catalogue || []).map((record) => {
        const local = getDestinationForCatalogue(record);
        return { record, local, image: local?.heroImage || record.heroImage, name: local?.name || record.name };
      }),
    [catalogue]
  );
  const requestedOption = requested
    ? options.find((option) => option.local?.slug === requested.slug || option.record.slug === requested.backendSlug)
    : null;
  const requestedUnavailable = Boolean(requested && catalogue && !requestedOption);
  const selected = options.find((option) => option.record._id === form.destination);
  const template = selected?.local?.itinerary || [];

  useEffect(() => {
    if (form.destination || !options.length) return;
    if (requestedOption) {
      setForm((current) => ({
        ...current,
        destination: requestedOption.record._id,
        title: current.title || `${requestedOption.local?.postcard.from || requestedOption.name} voyage`,
      }));
      setStep(1);
    }
  }, [options, requestedOption, form.destination]);

  const update = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
    setServerError('');
  };

  const chooseDestination = (option) => {
    setForm((current) => ({
      ...current,
      destination: option.record._id,
      title:
        !current.title || current.title.endsWith(' voyage')
          ? `${option.local?.postcard.from || option.name} voyage`
          : current.title,
    }));
    setErrors({});
  };

  const validateStep = (index) => {
    const next = {};
    if (index === 0 && !form.destination) next.destination = 'Choose a destination to continue.';
    if (index === 1) {
      if (!form.startDate) next.startDate = 'Choose a departure date.';
      if (!form.endDate) next.endDate = 'Choose a return date.';
      if (form.startDate && form.endDate && form.endDate < form.startDate)
        next.endDate = 'Return date must be on or after the departure date.';
    }
    if (index === 2 && form.title.trim().length < 2) next.title = 'Give your trip a name.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const next = () => validateStep(step) && setStep((current) => Math.min(current + 1, STEPS.length - 1));

  const submit = async (event) => {
    event.preventDefault();
    if (step < STEPS.length - 1) {
      next();
      return;
    }
    if (![0, 1, 2].every((index) => validateStep(index))) return;
    setSaving('Creating your trip…');
    setServerError('');
    try {
      const { data } = await api.post('/trips', {
        title: form.title.trim(),
        destination: form.destination,
        startDate: form.startDate,
        endDate: form.endDate,
        totalBudget: Number(form.totalBudget || 0),
        coverImage: selected?.local?.heroImage || undefined,
      });
      const trip = data.data;
      if (form.useTemplate && template.length) {
        setSaving('Adding the suggested itinerary…');
        const result = await applySuggestedItinerary(trip._id, tripDays(trip.startDate, trip.endDate), template);
        showToast(
          result.skipped
            ? `Trip created with ${result.added} suggested stops. ${result.skipped} didn’t fit your dates.`
            : `Trip created with ${result.added} suggested stops.`
        );
      } else {
        showToast('Trip created. Your journal is ready.');
      }
      navigate(`/my-voyages/trips/${trip._id}`, { replace: true });
    } catch (err) {
      const parsed = getApiError(err);
      setErrors(parsed.fieldErrors);
      setServerError(parsed.message);
    } finally {
      setSaving('');
    }
  };

  const previewDestination = selected?.local || requested;

  return (
    <div className="vx-page vx-create">
      <div className="vx-create-head">
        <Link to="/my-voyages" className="vx-text-link">
          ← My Voyages
        </Link>
        <h1>
          Begin a new <em>voyage</em>
        </h1>
        <ol className="vx-steps" aria-label="Trip creation steps">
          {STEPS.map((label, index) => (
            <li key={label} className={index === step ? 'is-current' : index < step ? 'is-done' : ''}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              {label}
            </li>
          ))}
        </ol>
      </div>

      <div className="vx-create-layout">
        <form className="vx-create-form" onSubmit={submit} noValidate>
          {step === 0 && (
            <fieldset>
              <legend>Where are you going?</legend>
              {requestedUnavailable && (
                <div className="vx-notice-card" role="note">
                  <strong>{requested.name} isn’t available for trip planning yet.</strong>
                  <p>
                    Trips can only be created for destinations in the Voyager catalogue. Choose another destination,
                    or ask an administrator to add {requested.name}.
                  </p>
                </div>
              )}
              {error ? (
                <ErrorPanel message={error.message} onRetry={refetch} />
              ) : loading ? (
                <Loader label="Opening the atlas…" />
              ) : options.length ? (
                <div className="vx-destination-options" role="radiogroup" aria-label="Destination">
                  {options.map((option) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={form.destination === option.record._id}
                      key={option.record._id}
                      className={form.destination === option.record._id ? 'is-selected' : ''}
                      onClick={() => chooseDestination(option)}
                    >
                      <PhotoFrame src={option.image} alt="" />
                      <span>
                        <strong>{option.name}</strong>
                        <small>{option.record.country}</small>
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="vx-muted">No destinations are available in the catalogue yet.</p>
              )}
              <FieldError>{errors.destination}</FieldError>
            </fieldset>
          )}

          {step === 1 && (
            <fieldset>
              <legend>When are you travelling?</legend>
              <div className="vx-field-grid">
                <label className="vx-field">
                  <span>Departure date</span>
                  <input type="date" value={form.startDate} onChange={(event) => update('startDate', event.target.value)} />
                  <FieldError>{errors.startDate}</FieldError>
                </label>
                <label className="vx-field">
                  <span>Return date</span>
                  <input
                    type="date"
                    min={form.startDate}
                    value={form.endDate}
                    onChange={(event) => update('endDate', event.target.value)}
                  />
                  <FieldError>{errors.endDate}</FieldError>
                </label>
              </div>
              {form.startDate && form.endDate >= form.startDate && (
                <p className="vx-hand vx-create-days">
                  {tripDays(form.startDate, form.endDate).length} days of blank pages
                </p>
              )}
            </fieldset>
          )}

          {step === 2 && (
            <fieldset>
              <legend>Name your trip</legend>
              <label className="vx-field">
                <span>Trip name</span>
                <input value={form.title} onChange={(event) => update('title', event.target.value)} placeholder="Summer in the north" />
                <FieldError>{errors.title}</FieldError>
              </label>
              <label className="vx-field">
                <span>Estimated budget (optional, PKR)</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={form.totalBudget}
                  onChange={(event) => update('totalBudget', event.target.value)}
                  placeholder="0"
                />
                <FieldError>{errors.totalBudget}</FieldError>
              </label>
              {template.length > 0 && (
                <label className="vx-check vx-template-check">
                  <input
                    type="checkbox"
                    checked={form.useTemplate}
                    onChange={(event) => update('useTemplate', event.target.checked)}
                  />
                  <span>
                    Start with Voyager’s suggested {template.length}-day itinerary. You can edit, move or remove every
                    stop afterwards.
                  </span>
                </label>
              )}
            </fieldset>
          )}

          {serverError && (
            <div className="vx-form-error" role="alert">
              {serverError}
            </div>
          )}

          <div className="vx-create-actions">
            {step > 0 ? (
              <button type="button" className="vx-btn vx-btn-outline" onClick={() => setStep((current) => current - 1)}>
                Back
              </button>
            ) : (
              <span />
            )}
            {step < STEPS.length - 1 ? (
              <button type="button" className="vx-btn vx-btn-primary" onClick={next}>
                Continue
              </button>
            ) : (
              <button type="submit" className="vx-btn vx-btn-primary" disabled={Boolean(saving)}>
                {saving || 'Create Trip'}
              </button>
            )}
          </div>
        </form>

        <aside className="vx-create-preview" aria-label="Trip preview">
          {previewDestination ? (
            <DestinationPostcard destination={previewDestination} />
          ) : (
            <div className="vx-create-preview-empty">
              <span className="vx-hand">your postcard appears here</span>
            </div>
          )}
          <dl>
            <div>
              <dt>Trip</dt>
              <dd>{form.title || '—'}</dd>
            </div>
            <div>
              <dt>Dates</dt>
              <dd>
                {form.startDate} → {form.endDate}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
