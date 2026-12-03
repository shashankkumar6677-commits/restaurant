import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { OtpCode } from '../models/OtpCode.js';
import { requireAuth, signAuthToken } from '../middleware/auth.js';
import { validateRealEmail } from '../utils/emailValidator.js';
import { sendOtpEmail } from '../utils/mailer.js';

const router = Router();
const OTP_TTL_MS = 10 * 60 * 1000;
const PASSWORD_POLICY_RE = /(?=.*[A-Za-z])(?=.*\d)/;

function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified !== false,
  };
}

function validatePasswordStrength(password) {
  const raw = String(password || '');
  if (raw.length < 6) {
    return 'Password must be at least 6 characters';
  }
  if (!PASSWORD_POLICY_RE.test(raw)) {
    return 'Password must include at least one letter and one number';
  }
  return '';
}

async function issueOtp(email, name, purpose) {
  const otp = String(crypto.randomInt(100000, 1000000));
  const codeHash = await bcrypt.hash(otp, 8);
  await OtpCode.findOneAndUpdate(
    { email, purpose },
    {
      email,
      purpose,
      codeHash,
      attempts: 0,
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    },
    { upsert: true, new: true }
  );

  const mailResult = await sendOtpEmail({ to: email, name, otp, purpose });
  return { otp, mailResult };
}

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    const trimmedName = String(name || '').trim();
    const fieldErrors = {};

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      fieldErrors.name = 'Name must be between 2 and 80 characters';
    }

    const emailCheck = await validateRealEmail(email);
    if (!emailCheck.valid) {
      fieldErrors.email = emailCheck.reason;
    }

    const passwordErr = validatePasswordStrength(password);
    if (passwordErr) {
      fieldErrors.password = passwordErr;
    }

    if (Object.keys(fieldErrors).length > 0) {
      return res.status(400).json({
        message: 'Validation failed. Please check the highlighted fields.',
        fields: fieldErrors,
      });
    }

    const cleanEmail = emailCheck.email;
    const existing = await User.findOne({ email: cleanEmail });
    if (existing && existing.isVerified !== false) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
        fields: { email: 'Email is already registered' },
      });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    if (existing) {
      existing.name = trimmedName;
      existing.passwordHash = passwordHash;
      existing.isVerified = false;
      await existing.save();
    } else {
      // Registration always creates customer accounts; staff accounts are provisioned via seed/admin.
      await User.create({
        name: trimmedName,
        email: cleanEmail,
        passwordHash,
        role: 'customer',
        isVerified: false,
      });
    }

    const { otp, mailResult } = await issueOtp(cleanEmail, trimmedName, 'register');
    return res.status(201).json({
      requiresVerification: true,
      email: cleanEmail,
      deliveryMode: mailResult.deliveryMode,
      message:
        mailResult.deliveryMode === 'smtp'
          ? `We sent a 6-digit verification code to ${cleanEmail}.`
          : `Verification code generated for ${cleanEmail} (check server console in dev mode).`,
      ...(process.env.EXPOSE_DEV_OTP === 'true' ? { devOtp: otp } : {}),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/verify-otp', async (req, res, next) => {
  try {
    const { email, otp } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanOtp = String(otp || '').trim();

    if (!cleanEmail || !/^\d{6}$/.test(cleanOtp)) {
      return res.status(400).json({
        message: 'Please enter the 6-digit verification code sent to your email.',
        fields: { otp: 'Enter a valid 6-digit numeric code' },
      });
    }

    const record = await OtpCode.findOne({ email: cleanEmail, purpose: 'register' });
    if (!record || record.expiresAt.getTime() < Date.now()) {
      return res.status(400).json({
        message: 'Verification code expired or not found. Request a new code.',
        fields: { otp: 'Code expired or not found' },
      });
    }

    if (record.attempts >= 5) {
      await OtpCode.deleteOne({ _id: record._id });
      return res.status(429).json({
        message: 'Too many invalid attempts. Please request a fresh verification code.',
        fields: { otp: 'Request a new code' },
      });
    }

    const matches = await bcrypt.compare(cleanOtp, record.codeHash);
    if (!matches) {
      record.attempts += 1;
      await record.save();
      return res.status(400).json({
        message: 'Incorrect verification code. Please check your email and try again.',
        fields: { otp: 'Incorrect 6-digit code' },
      });
    }

    const staffEmail = (process.env.STAFF_EMAIL || '').trim().toLowerCase();
    const assignedRole = staffEmail && cleanEmail === staffEmail ? 'staff' : 'customer';

    const user = await User.findOneAndUpdate(
      { email: cleanEmail },
      { isVerified: true, ...(assignedRole === 'staff' ? { role: 'staff' } : {}) },
      { new: true }
    );
    await OtpCode.deleteOne({ _id: record._id });

    if (!user) {
      return res.status(404).json({ message: 'Account not found. Please register again.' });
    }

    const token = signAuthToken(user);
    return res.json({
      token,
      user: serializeUser(user),
      message: 'Email verified! Welcome to Malabar Counter.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/resend-otp', async (req, res, next) => {
  try {
    const { email, purpose = 'register' } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const safePurpose = purpose === 'reset' ? 'reset' : 'register';

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({ message: 'No account found for that email address.' });
    }
    if (safePurpose === 'register' && user.isVerified !== false) {
      return res.status(400).json({ message: 'This email is already verified. Please sign in.' });
    }

    const { otp, mailResult } = await issueOtp(cleanEmail, user.name, safePurpose);
    return res.json({
      email: cleanEmail,
      deliveryMode: mailResult.deliveryMode,
      message: `A new 6-digit code was sent to ${cleanEmail}.`,
      ...(process.env.EXPOSE_DEV_OTP === 'true' ? { devOtp: otp } : {}),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body || {};
    const emailCheck = await validateRealEmail(email);
    if (!emailCheck.valid) {
      return res.status(400).json({
        message: emailCheck.reason,
        fields: { email: emailCheck.reason },
      });
    }

    const user = await User.findOne({ email: emailCheck.email });
    if (!user) {
      return res.json({
        message: `If an account exists for ${emailCheck.email}, a password reset OTP has been sent.`,
      });
    }

    const { otp, mailResult } = await issueOtp(emailCheck.email, user.name, 'reset');
    return res.json({
      email: emailCheck.email,
      deliveryMode: mailResult.deliveryMode,
      message: `We sent a 6-digit password reset code to ${emailCheck.email}.`,
      ...(process.env.EXPOSE_DEV_OTP === 'true' ? { devOtp: otp } : {}),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanOtp = String(otp || '').trim();
    const passwordErr = validatePasswordStrength(newPassword);

    if (!cleanEmail || !/^\d{6}$/.test(cleanOtp)) {
      return res.status(400).json({
        message: 'Enter your email and the 6-digit reset code.',
        fields: { otp: 'Enter a valid 6-digit code' },
      });
    }
    if (passwordErr) {
      return res.status(400).json({
        message: passwordErr,
        fields: { newPassword: passwordErr },
      });
    }

    const record = await OtpCode.findOne({ email: cleanEmail, purpose: 'reset' });
    if (!record || record.expiresAt.getTime() < Date.now()) {
      return res.status(400).json({
        message: 'Reset code expired or invalid. Request a new code.',
        fields: { otp: 'Reset code expired or invalid' },
      });
    }

    if (record.attempts >= 5) {
      await OtpCode.deleteOne({ _id: record._id });
      return res.status(429).json({
        message: 'Too many invalid attempts. Request a new reset code.',
        fields: { otp: 'Too many attempts' },
      });
    }

    const matches = await bcrypt.compare(cleanOtp, record.codeHash);
    if (!matches) {
      record.attempts += 1;
      await record.save();
      return res.status(400).json({
        message: 'Incorrect reset code.',
        fields: { otp: 'Incorrect 6-digit code' },
      });
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    user.passwordHash = await bcrypt.hash(String(newPassword), 10);
    user.isVerified = true;
    await user.save();
    await OtpCode.deleteOne({ _id: record._id });

    return res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are both required.' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }

    const matches = await bcrypt.compare(String(password), user.passwordHash);
    if (!matches) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }

    if (user.isVerified === false) {
      return res.status(403).json({
        message: 'Please verify your email with the 6-digit OTP before signing in.',
        requiresVerification: true,
        email: user.email,
      });
    }

    const token = signAuthToken(user);
    return res.json({
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: serializeUser(req.user) });
});

router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const { name, currentPassword, newPassword } = req.body || {};
    const fieldErrors = {};

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (trimmed.length < 2 || trimmed.length > 80) {
        fieldErrors.name = 'Name must be between 2 and 80 characters';
      } else {
        user.name = trimmed;
      }
    }

    if (newPassword) {
      if (!currentPassword) {
        fieldErrors.currentPassword = 'Enter your current password to set a new password';
      } else {
        const ok = await bcrypt.compare(String(currentPassword), user.passwordHash);
        if (!ok) {
          fieldErrors.currentPassword = 'Current password is incorrect';
        }
      }
      const passErr = validatePasswordStrength(newPassword);
      if (passErr) {
        fieldErrors.newPassword = passErr;
      } else if (!fieldErrors.currentPassword) {
        user.passwordHash = await bcrypt.hash(String(newPassword), 10);
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return res.status(400).json({
        message: 'Please fix the highlighted fields.',
        fields: fieldErrors,
      });
    }

    await user.save();
    return res.json({
      user: serializeUser(user),
      message: 'Account settings updated.',
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/account', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword } = req.body || {};
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    if (!currentPassword) {
      return res.status(400).json({
        message: 'Enter your current password to confirm account deletion.',
        fields: { currentPassword: 'Current password is required' },
      });
    }

    const ok = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!ok) {
      return res.status(401).json({
        message: 'Incorrect password. Account was not deleted.',
        fields: { currentPassword: 'Incorrect password' },
      });
    }

    await OtpCode.deleteMany({ email: user.email });
    await User.findByIdAndDelete(user._id);

    return res.json({ message: 'Your account has been permanently deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
