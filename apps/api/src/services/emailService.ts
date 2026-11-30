import { getServerEnv } from '@trendline/config/server';

export interface EmailMessage {
  to: string;
  name?: string;
  subject: string;
  html: string;
  text: string;
  type: 'verification' | 'password_reset' | 'notification';
  token?: string; // Kept in memory for testing/verification, never written to app logs
  sentAt: Date;
}

// Development in-memory outbox for testing
const sentEmailsOutbox: EmailMessage[] = [];

export interface SendEmailOptions {
  to: string;
  name?: string;
  verificationUrl?: string;
  resetUrl?: string;
  token?: string;
}

export const emailService = {
  /**
   * Send email verification link
   */
  async sendVerificationEmail(options: SendEmailOptions): Promise<void> {
    const env = getServerEnv();
    const verificationUrl =
      options.verificationUrl || `${env.BETTER_AUTH_URL}/verify-email?token=${options.token}`;

    const message: EmailMessage = {
      to: options.to,
      name: options.name,
      subject: 'Verify your Trendline account',
      html: `
        <div style="font-family: serif; max-width: 600px; margin: 0 auto; padding: 24px;">
          <h1 style="color: #0A0A0C; font-size: 24px;">Welcome to Trendline</h1>
          <p style="color: #4B515D; font-size: 16px; line-height: 1.5;">
            Please verify your email address to complete your registration.
          </p>
          <a href="${verificationUrl}" style="display: inline-block; background-color: #E11D48; color: #ffffff; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 4px; margin: 16px 0;">
            Verify Email Address
          </a>
          <p style="color: #8A909D; font-size: 12px; margin-top: 24px;">
            If you did not create a Trendline account, you can safely disregard this email.
          </p>
        </div>
      `,
      text: `Welcome to Trendline! Please verify your email by opening: ${verificationUrl}`,
      type: 'verification',
      token: options.token,
      sentAt: new Date(),
    };

    if (env.EMAIL_PROVIDER_MODE === 'mock' || env.APP_ENV !== 'production') {
      sentEmailsOutbox.push(message);
      return;
    }

    throw new Error('[Email Service] Production email provider is not yet configured.');
  },

  /**
   * Send password reset link
   */
  async sendPasswordResetEmail(options: SendEmailOptions): Promise<void> {
    const env = getServerEnv();
    const resetUrl =
      options.resetUrl || `${env.BETTER_AUTH_URL}/reset-password?token=${options.token}`;

    const message: EmailMessage = {
      to: options.to,
      name: options.name,
      subject: 'Reset your Trendline password',
      html: `
        <div style="font-family: serif; max-width: 600px; margin: 0 auto; padding: 24px;">
          <h1 style="color: #0A0A0C; font-size: 24px;">Trendline Security Notice</h1>
          <p style="color: #4B515D; font-size: 16px; line-height: 1.5;">
            We received a request to reset your password. Click the button below to choose a new password. This link expires in 1 hour.
          </p>
          <a href="${resetUrl}" style="display: inline-block; background-color: #E11D48; color: #ffffff; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 4px; margin: 16px 0;">
            Reset Password
          </a>
          <p style="color: #8A909D; font-size: 12px; margin-top: 24px;">
            If you did not request a password reset, no action is required and your account remains secure.
          </p>
        </div>
      `,
      text: `Reset your Trendline password by opening: ${resetUrl}`,
      type: 'password_reset',
      token: options.token,
      sentAt: new Date(),
    };

    if (env.EMAIL_PROVIDER_MODE === 'mock' || env.APP_ENV !== 'production') {
      sentEmailsOutbox.push(message);
      return;
    }

    throw new Error('[Email Service] Production email provider is not yet configured.');
  },

  // Test inspection utilities for development and automated test assertions
  getSentEmails(): readonly EmailMessage[] {
    return [...sentEmailsOutbox];
  },

  getLastSentEmail(): EmailMessage | undefined {
    return sentEmailsOutbox[sentEmailsOutbox.length - 1];
  },

  clearOutbox(): void {
    sentEmailsOutbox.length = 0;
  },
};
