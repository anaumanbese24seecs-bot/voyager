import { env } from '../config/env.js';
import { CONTACT } from '../config/contact.js';

// Sends through the Gmail API over HTTPS. Render's free plan blocks SMTP ports.
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
const TIMEOUT_MS = 15000;

export class EmailError extends Error {
  constructor(message, { retryable = false } = {}) {
    super(message);
    this.retryable = retryable;
  }
}

let cached = { token: '', expiresAt: 0 };

const getAccessToken = async () => {
  if (cached.token && cached.expiresAt > Date.now() + 60000) return cached.token;
  let response;
  try {
    response = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: env.gmail.clientId,
        client_secret: env.gmail.clientSecret,
        refresh_token: env.gmail.refreshToken,
        grant_type: 'refresh_token',
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // Nothing has been sent yet, so trying again is safe.
    throw new EmailError('Could not reach Google to sign in.', { retryable: true });
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) {
    throw new EmailError(`Google sign-in was refused (${data.error || response.status}).`, {
      retryable: response.status === 429 || response.status >= 500,
    });
  }
  cached = { token: data.access_token, expiresAt: Date.now() + (data.expires_in || 3600) * 1000 };
  return cached.token;
};

const oneLine = (value) => String(value).replace(/[\r\n]+/g, ' ').trim();

// RFC 2047 encoded words, split so that no character is broken across words.
const encodeHeader = (value) => {
  const words = [];
  let current = '';
  for (const char of oneLine(value)) {
    if (Buffer.byteLength(current + char) > 42) {
      words.push(current);
      current = '';
    }
    current += char;
  }
  words.push(current);
  return words.map((word) => `=?UTF-8?B?${Buffer.from(word).toString('base64')}?=`).join('\r\n ');
};

const encodeBody = (value) => Buffer.from(value).toString('base64').replace(/.{76}/g, '$&\r\n');

export const buildMime = ({ to, subject, html, text }) => {
  if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+$/.test(to)) throw new EmailError('The recipient address is not valid.');
  const boundary = `voyager-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  const part = (type, content) =>
    `--${boundary}\r\nContent-Type: ${type}; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${encodeBody(content)}\r\n`;
  return [
    `From: ${CONTACT.name} <${env.gmail.sender}>`,
    `To: ${to}`,
    `Subject: ${encodeHeader(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `${part('text/plain', text)}${part('text/html', html)}--${boundary}--`,
  ].join('\r\n');
};

// Resolves with Gmail's message id only when Gmail accepted the email.
export const sendViaGmail = async (message) => {
  const raw = Buffer.from(buildMime(message)).toString('base64url');
  const token = await getAccessToken();
  let response;
  try {
    response = await fetch(SEND_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // Gmail may already have accepted it, so retrying could send a duplicate.
    throw new EmailError('No reply from Gmail; delivery could not be confirmed.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.id) {
    if (response.status === 401) cached = { token: '', expiresAt: 0 };
    throw new EmailError(`Gmail refused the message (${data.error?.status || response.status}).`, {
      retryable: [401, 429, 500, 502, 503].includes(response.status),
    });
  }
  return data.id;
};
