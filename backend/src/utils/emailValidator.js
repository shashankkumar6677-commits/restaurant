import dns from 'node:dns/promises';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const BLOCKED_DISPOSABLE_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'fake.com',
  'invalid.com',
  'localhost',
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'trashmail.com',
  'fakeinbox.com',
  'dispostable.com',
  'getnada.com',
  'sharklasers.com',
  'throwawaymail.com',
]);

/**
 * Validates that an email address is syntactically valid, not a known
 * disposable/placeholder domain, and has live DNS MX records.
 */
export async function validateRealEmail(rawEmail) {
  const email = String(rawEmail || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) {
    return { valid: false, reason: 'Please enter a valid email address.' };
  }

  const domain = email.split('@')[1];
  if (!domain || BLOCKED_DISPOSABLE_DOMAINS.has(domain)) {
    return {
      valid: false,
      reason: 'Please use a real personal or work email address (disposable domains are not allowed).',
    };
  }

  if (process.env.SKIP_DNS_MX === 'true') {
    return { valid: true, email };
  }

  try {
    const records = await dns.resolveMx(domain);
    if (!records || records.length === 0) {
      return {
        valid: false,
        reason: 'This email domain does not accept mail (no MX records found).',
      };
    }
    return { valid: true, email };
  } catch (err) {
    if (err.code === 'ENOTFOUND' || err.code === 'ENODATA' || err.code === 'ESERVFAIL') {
      return {
        valid: false,
        reason: 'Could not verify an active mail server for this email domain.',
      };
    }
    // Transient DNS timeout — do not falsely block legitimate users if DNS resolver is offline
    return { valid: true, email };
  }
}

