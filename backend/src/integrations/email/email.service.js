import nodemailer from 'nodemailer';
import { envConfig, logger } from '../../config/index.js';

const capturedTestEmails = [];
let transporter = null;

function getTransporter() {
  if (!envConfig.hasSmtpConfig) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: envConfig.smtpHost,
      port: envConfig.smtpPort,
      secure: envConfig.smtpPort === 465,
      auth: {
        user: envConfig.smtpUser,
        pass: envConfig.smtpPassword,
      },
    });
  }
  return transporter;
}

export async function sendTransactionalEmail({ to, subject, text, html, meta = {} }) {
  const tx = getTransporter();
  if (!tx) {
    if (envConfig.nodeEnv === 'production') {
      logger.warn('SMTP is not configured; email could not be delivered', {
        purpose: meta.purpose || 'unknown',
      });
      return { delivered: false, mode: 'unconfigured' };
    }

    // Local development / automated test capture (never exposed via public API)
    capturedTestEmails.push({
      to,
      subject,
      text,
      html,
      meta,
      capturedAt: new Date().toISOString(),
    });
    if (capturedTestEmails.length > 100) {
      capturedTestEmails.shift();
    }
    return { delivered: false, mode: 'test_capture' };
  }

  await tx.sendMail({
    from: envConfig.emailFrom,
    to,
    subject,
    text,
    html,
  });
  return { delivered: true, mode: 'smtp' };
}

export function getCapturedTestEmails() {
  return [...capturedTestEmails];
}

export function clearCapturedTestEmails() {
  capturedTestEmails.length = 0;
}

export function buildVerifyEmailTemplate({ displayName, verifyUrl }) {
  const safeName = displayName || 'Farmer';
  return {
    subject: 'Verify your SoilSync email address',
    text: `Hello ${safeName},\n\nPlease verify your SoilSync email address by opening:\n${verifyUrl}\n\nThis link expires in 24 hours. If you did not create an account, you can ignore this message.`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px;background:#F8FAF5;border:1px solid #E2E8E0;border-radius:12px;">
      <h2 style="color:#166534;margin-top:0;">Verify your SoilSync email</h2>
      <p style="color:#17251B;">Hello ${safeName},</p>
      <p style="color:#17251B;">Confirm your email address to enable cross-device access to your saved SoilSync soil reports.</p>
      <p style="margin:24px 0;"><a href="${verifyUrl}" style="background:#166534;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">Verify Email Address</a></p>
      <p style="color:#64748B;font-size:12px;">This link expires in 24 hours. SoilSync will never ask for your password by email.</p>
    </div>`,
  };
}

export function buildResetPasswordEmailTemplate({ displayName, resetUrl }) {
  const safeName = displayName || 'Farmer';
  return {
    subject: 'Reset your SoilSync password',
    text: `Hello ${safeName},\n\nUse the following link to set a new SoilSync password:\n${resetUrl}\n\nThis link expires in 1 hour. If you did not request a reset, ignore this email.`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px;background:#F8FAF5;border:1px solid #E2E8E0;border-radius:12px;">
      <h2 style="color:#166534;margin-top:0;">Reset your SoilSync password</h2>
      <p style="color:#17251B;">Hello ${safeName},</p>
      <p style="color:#17251B;">Click below to choose a new password for your SoilSync account:</p>
      <p style="margin:24px 0;"><a href="${resetUrl}" style="background:#166534;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">Reset Password</a></p>
      <p style="color:#64748B;font-size:12px;">This link expires in 1 hour. All other active sessions will be signed out after reset.</p>
    </div>`,
  };
}
