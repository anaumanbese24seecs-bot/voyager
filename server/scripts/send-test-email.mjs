// Sends one real email. Usage: npm run email:test -- you@example.com
import { emailConfigured, env } from '../src/config/env.js';
import { renderEmail } from '../src/services/emailTemplates.js';
import { sendViaGmail } from '../src/services/gmailClient.js';

const to = process.argv[2];
if (!to?.includes('@')) {
  console.error('Usage: npm run email:test -- you@example.com');
  process.exitCode = 1;
} else if (!emailConfigured()) {
  console.error('Email is not configured. Set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET and GMAIL_REFRESH_TOKEN (and a public CLIENT_URL in production).');
  process.exitCode = 1;
} else {
  try {
    const id = await sendViaGmail({ to, ...renderEmail('test') });
    console.log(`Gmail accepted the message from ${env.gmail.sender} (id ${id}). Check the inbox to confirm it arrived.`);
  } catch (error) {
    console.error(`Not sent: ${error.message}`);
    process.exitCode = 1;
  }
}
