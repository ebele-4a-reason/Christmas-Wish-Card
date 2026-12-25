import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

/**
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * @param {string} value
 * @returns {string}
 */
function sanitizeSubject(value) {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

/**
 * @param {import('next').NextApiRequest} req
 * @param {import('next').NextApiResponse} res
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body =
    req.body && typeof req.body === 'object'
      ? /** @type {{ name?: unknown; message?: unknown }} */ (req.body)
      : {};

  const name = body.name;
  const message = body.message;

  if (
    typeof name !== 'string' ||
    typeof message !== 'string' ||
    !name.trim() ||
    !message.trim()
  ) {
    return res.status(400).json({ error: 'Name and message are required' });
  }

  const trimmedName = sanitizeSubject(name);
  const trimmedMessage = message.trim();
  const safeName = escapeHtml(trimmedName);
  const safeMessage = escapeHtml(trimmedMessage).replace(/\r?\n/g, '<br>');

  try {
    const response = await resend.emails.send({
      from: 'Christmas Card <onboarding@resend.dev>',
      to: ['ebeleunodinma237@gmail.com'],
      subject: `Christmas Wish from ${trimmedName}`,
      html: `
        <div style="font-family: sans-serif; line-height: 1.6; color: #333;">
          <h2 style="color: #c41e3a;">New Christmas Wish 🎄</h2>
          <p><strong>From:</strong> ${safeName}</p>
          <p><strong>Message:</strong></p>
          <div style="background: #f8f8f8; padding: 16px; border-radius: 8px; margin-top: 8px;">
            ${safeMessage}
          </div>
        </div>
      `,
    });

    if (response.error) {
      console.error('Resend API error:', response.error);
      return res.status(500).json({ error: 'Failed to send email' });
    }

    const emailId = response.data && typeof response.data === 'object' ? response.data.id : undefined;
    return res.status(200).json({ success: true, id: emailId });
  } catch (error) {
    console.error('Unexpected send error:', error);
    return res.status(500).json({ error: 'Failed to send email' });
  }
}
