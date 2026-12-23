import { addDoc, collection } from 'firebase/firestore';
import { db } from '../firebase';
import { appId } from '../constants';
import { parseUserAgent } from './adminService';

const MAIL_COLLECTION = ['mail'];

const escapeHtml = (value = '') =>
    String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const SEVERITY_STYLE = {
    critical: { bg: '#FEE2E2', color: '#991B1B', label: 'Critical' },
    high: { bg: '#FEF3C7', color: '#92400E', label: 'High' },
    medium: { bg: '#E0F2FE', color: '#00355F', label: 'Medium' },
    low: { bg: '#F1F5F9', color: '#475569', label: 'Low' },
};

const STATUS_LABELS = {
    new: 'New',
    in_progress: 'In Progress',
    fixed: 'Fixed (Pending Verification)',
    resolved: 'Resolved',
    dismissed: 'Dismissed',
};

/**
 * Returns true if a live client-side email transport is configured via .env.
 */
export const isEmailTransportConfigured = () => {
    const webhookUrl = (import.meta.env?.VITE_EMAIL_WEBHOOK_URL || '').trim();
    const ejsService = (import.meta.env?.VITE_EMAILJS_SERVICE_ID || '').trim();
    const ejsTemplate = (import.meta.env?.VITE_EMAILJS_TEMPLATE_ID || '').trim();
    const ejsKey = (import.meta.env?.VITE_EMAILJS_PUBLIC_KEY || '').trim();
    return Boolean(webhookUrl || (ejsService && ejsTemplate && ejsKey));
};

/**
 * Build branded HTML + plain-text email for developer bug assignment.
 * Sign-off: "Travel CFO Team Admin"
 */
export const buildBugAssignedEmail = ({ developer, bug, adminUser, pmNotes = '', portalUrl }) => {
    const devName = developer?.displayName || developer?.email || 'Developer';
    const devEmail = developer?.email || '';
    const bugTitle = bug?.title || 'Untitled Bug';
    const bugDesc = bug?.description || 'No additional description provided.';
    const bugType = String(bug?.category || 'bug').toUpperCase();
    const sev = SEVERITY_STYLE[bug?.severity] || SEVERITY_STYLE.medium;
    const statusLabel = STATUS_LABELS[bug?.status] || 'New';
    const device = parseUserAgent(bug?.userAgent || '');
    const assignedBy = adminUser?.displayName || adminUser?.email || 'Travel CFO Admin';
    const targetUrl = portalUrl || `${typeof window !== 'undefined' ? window.location.origin : 'https://travelcfo.app'}/developer`;

    const subject = `[TravelCFO] Bug Assigned: ${bugTitle} (${sev.label})`;

    const notesBlockHtml = pmNotes
        ? `
        <div style="margin-top:16px;padding:12px 14px;background:#E0F2FE;border:1px solid #BAE6FD;border-radius:10px;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#00355F;margin-bottom:4px;">PM Notes</div>
          <div style="font-size:13px;line-height:1.5;color:#0F172A;white-space:pre-wrap;">${escapeHtml(pmNotes)}</div>
        </div>`
        : '';

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#F9F9FE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F9F9FE;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background:#0F172A;padding:20px 28px;">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="width:34px;height:34px;background:#D97706;border-radius:8px;text-align:center;vertical-align:middle;font-weight:800;font-size:17px;color:#FFFFFF;">T</td>
                  <td style="padding-left:12px;">
                    <div style="font-size:17px;font-weight:800;color:#FFFFFF;letter-spacing:-0.02em;">Travel CFO</div>
                    <div style="font-size:11px;color:rgba(255,255,255,0.65);text-transform:uppercase;letter-spacing:0.06em;">Developer Notification</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:28px;">
              <p style="margin:0 0 12px;font-size:15px;color:#0F172A;">Hi <strong>${escapeHtml(devName)}</strong>,</p>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
                A new issue has been assigned to you by <strong>${escapeHtml(assignedBy)}</strong>. Please review the details below and update the status in your Developer Portal once you begin working on it.
              </p>

              <!-- Bug Card -->
              <div style="border:1px solid #E2E8F0;border-radius:12px;background:#F9F9FE;padding:18px;">
                <div style="margin-bottom:10px;">
                  <span style="display:inline-block;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700;background:${sev.bg};color:${sev.color};margin-right:6px;">${escapeHtml(sev.label)} Severity</span>
                  <span style="display:inline-block;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700;background:#E2E8F0;color:#0F172A;margin-right:6px;">${escapeHtml(bugType)}</span>
                  <span style="display:inline-block;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:600;background:#FFFFFF;border:1px solid #E2E8F0;color:#475569;">${escapeHtml(statusLabel)}</span>
                </div>
                <h2 style="margin:0 0 8px;font-size:16px;font-weight:700;color:#0F172A;line-height:1.35;">${escapeHtml(bugTitle)}</h2>
                <p style="margin:0;font-size:13px;line-height:1.55;color:#334155;white-space:pre-wrap;">${escapeHtml(bugDesc)}</p>
                ${notesBlockHtml}
                <div style="margin-top:14px;padding-top:12px;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;">
                  <strong>Environment:</strong> ${escapeHtml(device)}
                  ${bug?.id ? ` &nbsp;·&nbsp; <strong>ID:</strong> <span style="font-family:monospace;">${escapeHtml(bug.id)}</span>` : ''}
                </div>
              </div>

              <!-- CTA -->
              <div style="margin:24px 0 22px;">
                <a href="${escapeHtml(targetUrl)}" style="display:inline-block;background:#00355F;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:12px 22px;border-radius:10px;">
                  Open Developer Portal &rarr;
                </a>
              </div>

              <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">
                Thanks and regards,<br />
                <strong style="color:#0F172A;">Travel CFO Team Admin</strong>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:16px 28px;border-top:1px solid #E2E8F0;background:#F9F9FE;font-size:11px;color:#64748B;line-height:1.5;">
              This notification was sent from the Travel CFO Admin Portal. Please do not reply directly if your inbox does not accept automated replies.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const text = [
        `Hi ${devName},`,
        '',
        `A bug has been assigned to you by ${assignedBy} on Travel CFO.`,
        '',
        `Title: ${bugTitle}`,
        `Type: ${bugType}`,
        `Severity: ${sev.label}`,
        `Status: ${statusLabel}`,
        `Environment: ${device}`,
        bug?.id ? `Bug ID: ${bug.id}` : '',
        '',
        'Description:',
        bugDesc,
        pmNotes ? `\nPM Notes:\n${pmNotes}` : '',
        '',
        `Open Developer Portal: ${targetUrl}`,
        '',
        'Thanks and regards,',
        'Travel CFO Team Admin',
    ]
        .filter((line) => line !== undefined)
        .join('\n')
        .replace(/\n{3,}/g, '\n\n');

    const mailtoUrl = `mailto:${encodeURIComponent(devEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;

    return { to: devEmail, toName: devName, subject, html, text, mailtoUrl };
};

/**
 * Branded HTML template to paste into Firebase Console → Authentication → Templates
 * (Email address verification). Sign-off: "Thanks and regards, Travel CFO Team".
 */
export const USER_VERIFICATION_EMAIL_SUBJECT = 'Verify your email for Travel CFO';

export const USER_VERIFICATION_EMAIL_TEMPLATE = `<p>Hello %DISPLAY_NAME%,</p>
<p>Welcome to <strong>Travel CFO</strong>! We're excited to help you plan smarter and stay in control of your travel budget.</p>
<p>Please verify your email address by clicking the link below:</p>
<p><a href="%LINK%" style="display:inline-block;background:#00355F;color:#FFFFFF;text-decoration:none;font-weight:700;padding:11px 20px;border-radius:8px;">Verify Email Address</a></p>
<p>If the button doesn't work, copy and paste this link into your browser:<br />%LINK%</p>
<p>If you didn't create a Travel CFO account, you can safely ignore this email.</p>
<p>Thanks and regards,<br /><strong>Travel CFO Team</strong></p>`;

export const USER_PASSWORD_RESET_TEMPLATE = `<p>Hello %DISPLAY_NAME%,</p>
<p>We received a request to reset the password for your <strong>Travel CFO</strong> account (%EMAIL%).</p>
<p><a href="%LINK%" style="display:inline-block;background:#00355F;color:#FFFFFF;text-decoration:none;font-weight:700;padding:11px 20px;border-radius:8px;">Reset Password</a></p>
<p>If you didn't ask to reset your password, you can safely ignore this email.</p>
<p>Thanks and regards,<br /><strong>Travel CFO Team</strong></p>`;

/**
 * Send developer bug assignment email via configured provider (Webhook or EmailJS)
 * and always log the payload into Firestore `mail` collection (Trigger Email schema).
 */
export const sendBugAssignedNotification = async ({ developer, bug, adminUser, pmNotes = '' }) => {
    const email = buildBugAssignedEmail({ developer, bug, adminUser, pmNotes });
    if (!email.to) {
        return { delivered: false, mode: 'no-email', email, error: 'Developer has no email address.' };
    }

    let delivered = false;
    let mode = 'queued';
    let errorMessage = '';

    // 1. Custom webhook / Apps Script / Resend proxy (works free on Spark plan)
    const webhookUrl = (import.meta.env?.VITE_EMAIL_WEBHOOK_URL || '').trim();
    if (!delivered && webhookUrl) {
        try {
            const res = await fetch(webhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    to: email.to,
                    toName: email.toName,
                    subject: email.subject,
                    html: email.html,
                    text: email.text,
                    fromName: 'Travel CFO Team Admin',
                    type: 'bug_assigned',
                    bugId: bug?.id || '',
                }),
            });
            if (!res.ok) throw new Error(`Webhook responded with ${res.status}`);
            delivered = true;
            mode = 'webhook';
        } catch (err) {
            errorMessage = err.message || 'Webhook delivery failed';
        }
    }

    // 2. Direct EmailJS REST API (free tier, zero backend needed)
    const ejsService = (import.meta.env?.VITE_EMAILJS_SERVICE_ID || '').trim();
    const ejsTemplate = (import.meta.env?.VITE_EMAILJS_TEMPLATE_ID || '').trim();
    const ejsKey = (import.meta.env?.VITE_EMAILJS_PUBLIC_KEY || '').trim();
    if (!delivered && ejsService && ejsTemplate && ejsKey) {
        try {
            const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    service_id: ejsService,
                    template_id: ejsTemplate,
                    user_id: ejsKey,
                    template_params: {
                        to_email: email.to,
                        to_name: email.toName,
                        subject: email.subject,
                        message_html: email.html,
                        message_text: email.text,
                        bug_title: bug?.title || '',
                        bug_severity: bug?.severity || 'medium',
                        pm_notes: pmNotes || 'None',
                        portal_url: `${window.location.origin}/developer`,
                        from_name: 'Travel CFO Team Admin',
                    },
                }),
            });
            if (!res.ok) throw new Error(`EmailJS responded with ${res.status}`);
            delivered = true;
            mode = 'emailjs';
        } catch (err) {
            errorMessage = err.message || 'EmailJS delivery failed';
        }
    }

    // 3. Always queue in Firestore `mail` collection (audit + Trigger Email extension compatible)
    try {
        await addDoc(collection(db, ...MAIL_COLLECTION), {
            to: [email.to],
            message: {
                subject: email.subject,
                text: email.text,
                html: email.html,
            },
            meta: {
                appId,
                type: 'bug_assigned',
                bugId: bug?.id || '',
                bugTitle: bug?.title || '',
                assignedToUid: developer?.uid || '',
                assignedToName: developer?.displayName || '',
                sentByUid: adminUser?.uid || '',
                sentByEmail: adminUser?.email || '',
                deliveryMode: mode,
                delivered,
                error: errorMessage || null,
            },
            createdAt: Date.now(),
        });
    } catch (err) {
        console.warn('Mail queue write failed:', err);
    }

    return { delivered, mode, email, error: errorMessage };
};
