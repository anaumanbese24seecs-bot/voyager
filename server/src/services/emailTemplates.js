import { env } from '../config/env.js';
import { CONTACT } from '../config/contact.js';
import { formatDate } from '../utils/dates.js';

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || 'traveller';
const link = (path) => `${env.clientUrl}${path}`;

const layout = ({ preheader, heading, paragraphs, details = [], cta, note }) => {
  const rows = details.filter(([, value]) => value !== undefined && value !== null && value !== '');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background:#f3ead9;">
<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3ead9;">
<tr><td align="center" style="padding:28px 14px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffaf0;border:1px solid #e4d6bd;">
<tr><td style="background:#7f3028;padding:22px 30px;font-family:Georgia,'Times New Roman',serif;font-size:26px;color:#fff8ec;">Voyager</td></tr>
<tr><td style="padding:32px 30px 10px;font-family:Georgia,'Times New Roman',serif;font-size:27px;line-height:1.25;color:#3a2a22;">${escapeHtml(heading)}</td></tr>
<tr><td style="padding:0 30px 24px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#4d3d34;">
${paragraphs.map((p) => `<p style="margin:14px 0 0;">${escapeHtml(p)}</p>`).join('\n')}
${
  rows.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;border-top:1px solid #e4d6bd;">${rows
        .map(
          ([label, value]) =>
            `<tr><td style="padding:10px 12px 10px 0;border-bottom:1px solid #e4d6bd;color:#7a675a;font-size:14px;vertical-align:top;">${escapeHtml(label)}</td><td style="padding:10px 0;border-bottom:1px solid #e4d6bd;font-size:15px;color:#3a2a22;text-align:right;">${escapeHtml(value)}</td></tr>`
        )
        .join('')}</table>`
    : ''
}
${
  cta
    ? `<p style="margin:26px 0 0;"><a href="${escapeHtml(cta.url)}" style="display:inline-block;background:#c43f34;color:#ffffff;text-decoration:none;font-weight:bold;padding:13px 26px;border-radius:999px;">${escapeHtml(cta.label)}</a></p>
<p style="margin:16px 0 0;font-size:13px;color:#7a675a;">If the button does not work, copy this link:<br><a href="${escapeHtml(cta.url)}" style="color:#7f3028;word-break:break-all;">${escapeHtml(cta.url)}</a></p>`
    : ''
}
${note ? `<p style="margin:20px 0 0;font-size:14px;color:#7a675a;">${escapeHtml(note)}</p>` : ''}
</td></tr>
<tr><td style="padding:20px 30px;border-top:1px solid #e4d6bd;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.6;color:#7a675a;">
Voyager, ${escapeHtml(CONTACT.location)}<br>
<a href="mailto:${CONTACT.email}" style="color:#7f3028;">${CONTACT.email}</a> &middot; <a href="${CONTACT.phoneHref}" style="color:#7f3028;">${CONTACT.phone}</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
  const text = [
    heading,
    ...paragraphs,
    rows.map(([label, value]) => `${label}: ${value}`).join('\n'),
    cta ? `${cta.label}: ${cta.url}` : '',
    note,
    `--\nVoyager, ${CONTACT.location}\n${CONTACT.email} | ${CONTACT.phone}`,
  ]
    .filter(Boolean)
    .join('\n\n');
  return { html, text: `${text}\n` };
};

const bookingDetails = (d) => [
  ['Booking', d.serviceName],
  ['Date', d.endDate ? `${formatDate(d.date)} to ${formatDate(d.endDate)}` : formatDate(d.date)],
  ['Time', d.startTime],
  ['Guests', d.guests],
  ['Total', `${d.currency || 'PKR'} ${Number(d.totalCost || 0).toLocaleString('en-US')}`],
  ['Reference', d.referenceNumber],
  ['Note', d.note],
];
const viewBookings = () => ({ label: 'View your bookings', url: link('/bookings') });

const TEMPLATES = {
  verifyEmail: (d) => ({
    subject: 'Confirm your Voyager email address',
    preheader: 'One quick step to finish setting up your account.',
    heading: `Welcome aboard, ${firstName(d.name)}`,
    paragraphs: ['Please confirm this is your email address so you can request bookings on Voyager.'],
    // The token sits after "#" so browsers never send it to a server or another site.
    cta: { label: 'Confirm my email', url: link(`/verify-email#token=${d.token}`) },
    note: 'This link works once and expires in 24 hours. If you did not create a Voyager account, you can ignore this email.',
  }),
  welcome: (d) => ({
    subject: 'Your Voyager account is ready',
    preheader: 'Your email is confirmed. Start planning.',
    heading: `You are all set, ${firstName(d.name)}`,
    paragraphs: [
      'Your email address is confirmed.',
      'You can now plan a trip, request bookings and keep your itinerary, budget and reminders in one place.',
    ],
    cta: { label: 'Open My Voyages', url: link('/my-voyages') },
  }),
  resetPassword: (d) => ({
    subject: 'Reset your Voyager password',
    preheader: 'Choose a new password for your account.',
    heading: 'Choose a new password',
    paragraphs: ['We received a request to reset the password for your Voyager account.'],
    cta: { label: 'Reset my password', url: link(`/reset-password#token=${d.token}`) },
    note: 'This link works once and expires in 30 minutes. If you did not ask for this, ignore this email and your password will stay the same.',
  }),
  bookingRequested: (d) => ({
    subject: `Booking request received: ${d.serviceName}`,
    preheader: 'We have your request and will confirm it soon.',
    heading: 'We have your booking request',
    paragraphs: [`Hello ${firstName(d.name)}, your request is saved and waiting for confirmation. We will email you when it changes.`],
    details: bookingDetails(d),
    cta: viewBookings(),
    note: 'No payment has been taken.',
  }),
  bookingConfirmed: (d) => ({
    subject: `Booking confirmed: ${d.serviceName}`,
    preheader: 'Your booking is confirmed.',
    heading: 'Your booking is confirmed',
    paragraphs: [`Good news, ${firstName(d.name)}. Your place is confirmed.`],
    details: bookingDetails(d),
    cta: viewBookings(),
    note: 'No payment has been taken online.',
  }),
  bookingCancelled: (d) => ({
    subject: `Booking cancelled: ${d.serviceName}`,
    preheader: 'Your booking has been cancelled.',
    heading: 'Your booking is cancelled',
    paragraphs: [`Hello ${firstName(d.name)}, this booking has been cancelled and its reminders have been removed.`],
    details: bookingDetails(d),
    cta: viewBookings(),
  }),
  bookingStatus: (d) => ({
    subject: `Booking update: ${d.serviceName}`,
    preheader: `Your booking is now ${d.status}.`,
    heading: `Your booking is now ${d.status}`,
    paragraphs: [`Hello ${firstName(d.name)}, the status of your booking has changed.`],
    details: bookingDetails(d),
    cta: viewBookings(),
  }),
  tripReminder: (d) => ({
    subject: d.title,
    preheader: 'A reminder from your Voyager itinerary.',
    heading: d.title,
    paragraphs: [`Hello ${firstName(d.name)},`, d.body],
    cta: d.tripId ? { label: 'Open your trip', url: link(`/my-voyages/trips/${d.tripId}`) } : viewBookings(),
    note: 'You can turn reminder emails off in your Voyager profile.',
  }),
  // Anyone can type any address into the contact form, so nothing they typed is repeated here.
  contactReceived: () => ({
    subject: 'We received your message',
    preheader: 'Thank you for contacting Voyager.',
    heading: 'Thank you for writing to us',
    paragraphs: ['Your message has reached the Voyager team. We will reply by email or WhatsApp as soon as we can.'],
    note: 'If you did not contact Voyager, someone may have entered your address by mistake. You can ignore this email.',
  }),
  test: () => ({
    subject: 'Voyager test email',
    preheader: 'Email sending works.',
    heading: 'Email sending works',
    paragraphs: ['This is a test message sent from the Voyager command line.'],
    cta: { label: 'Open Voyager', url: link('/') },
  }),
};

export const TEMPLATE_NAMES = Object.keys(TEMPLATES);

export const renderEmail = (template, data = {}) => {
  if (!Object.hasOwn(TEMPLATES, template)) throw new Error(`Unknown email template: ${template}`);
  const content = TEMPLATES[template](data);
  return { subject: content.subject, ...layout(content) };
};
