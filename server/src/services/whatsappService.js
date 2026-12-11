import { env } from '../config/env.js';

const GRAPH_VERSION = 'v21.0';

export const whatsappConfigured = () =>
  Boolean(
    env.whatsapp.enabled &&
      env.whatsapp.phoneNumberId &&
      env.whatsapp.accessToken &&
      env.whatsapp.templateName
  );

/**
 * Send an approved WhatsApp Business template message.
 *
 * This intentionally returns a skipped/failed result rather than pretending a
 * message was sent whenever credentials are absent or Meta rejects the call.
 */
export const sendWhatsAppTemplate = async ({ to, parameters = [] }) => {
  if (!whatsappConfigured()) {
    return {
      sent: false,
      skipped: true,
      detail:
        'WhatsApp Business API is not configured (WHATSAPP_ENABLED, phone number ID, access token or template name missing).',
    };
  }
  const number = String(to || '').replace(/[^\d+]/g, '');
  if (!number) {
    return { sent: false, skipped: true, detail: 'No WhatsApp number is saved on this profile.' };
  }

  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${env.whatsapp.phoneNumberId}/messages`;
  const payload = {
    messaging_product: 'whatsapp',
    to: number,
    type: 'template',
    template: {
      name: env.whatsapp.templateName,
      language: { code: env.whatsapp.templateLanguage || 'en_US' },
      components: parameters.length
        ? [
            {
              type: 'body',
              parameters: parameters.map((text) => ({ type: 'text', text: String(text) })),
            },
          ]
        : [],
    },
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.whatsapp.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        sent: false,
        failed: true,
        detail: data?.error?.message || `WhatsApp API responded ${response.status}.`,
      };
    }
    return {
      sent: true,
      detail: `WhatsApp accepted message ${data.messages?.[0]?.id || ''} for delivery.`,
      messageId: data.messages?.[0]?.id || '',
    };
  } catch (error) {
    return { sent: false, failed: true, detail: `WhatsApp delivery failed: ${error.message}` };
  }
};
