const nodemailer = require('nodemailer');
const logger = require('./logger');

const sendEmail = async (options) => {
  try {
    // Create transporter
    const transporter = nodemailer.createTransporter({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    // Define email options
    const mailOptions = {
      from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL}>`,
      to: options.email,
      subject: options.subject,
      text: options.message,
      html: options.html || `<p>${options.message}</p>`
    };

    // Send email
    const info = await transporter.sendMail(mailOptions);
    
    logger.info(`Email sent successfully to ${options.email}`, {
      messageId: info.messageId,
      subject: options.subject
    });

    return {
      success: true,
      messageId: info.messageId
    };

  } catch (error) {
    logger.error('Email sending failed:', {
      error: error.message,
      recipient: options.email,
      subject: options.subject
    });

    throw new Error(`Email could not be sent: ${error.message}`);
  }
};

// Send HTML email template
const sendHTMLEmail = async (options) => {
  const htmlTemplate = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${options.subject}</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f9f9f9; }
        .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
        .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 5px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>CivicVoice</h1>
        </div>
        <div class="content">
          ${options.html || `<p>${options.message}</p>`}
        </div>
        <div class="footer">
          <p>© 2024 CivicVoice. All rights reserved.</p>
          <p>This is an automated email. Please do not reply.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    ...options,
    html: htmlTemplate
  });
};

// Send welcome email
const sendWelcomeEmail = async (user, verificationUrl) => {
  const html = `
    <h2>Welcome to CivicVoice, ${user.fullName}!</h2>
    <p>Thank you for joining our community of engaged citizens working to improve our cities.</p>
    <p>To get started, please verify your email address by clicking the button below:</p>
    <p style="text-align: center;">
      <a href="${verificationUrl}" class="button">Verify Email Address</a>
    </p>
    <p>If the button doesn't work, copy and paste this link into your browser:</p>
    <p>${verificationUrl}</p>
    <p>This verification link will expire in 24 hours.</p>
    <h3>What you can do with CivicVoice:</h3>
    <ul>
      <li>Report civic issues in your area</li>
      <li>Track the status of your reports</li>
      <li>Connect with your local community</li>
      <li>Get AI-powered assistance for civic queries</li>
    </ul>
  `;

  return sendHTMLEmail({
    email: user.email,
    subject: 'Welcome to CivicVoice - Verify Your Account',
    html: html
  });
};

// Send password reset email
const sendPasswordResetEmail = async (user, resetUrl) => {
  const html = `
    <h2>Password Reset Request</h2>
    <p>Hi ${user.fullName},</p>
    <p>You requested a password reset for your CivicVoice account.</p>
    <p>Click the button below to reset your password:</p>
    <p style="text-align: center;">
      <a href="${resetUrl}" class="button">Reset Password</a>
    </p>
    <p>If the button doesn't work, copy and paste this link into your browser:</p>
    <p>${resetUrl}</p>
    <p><strong>This link will expire in 10 minutes for security reasons.</strong></p>
    <p>If you didn't request this password reset, please ignore this email. Your password will remain unchanged.</p>
  `;

  return sendHTMLEmail({
    email: user.email,
    subject: 'CivicVoice - Password Reset Request',
    html: html
  });
};

// Send report status update email
const sendReportStatusEmail = async (user, report, newStatus) => {
  const statusMessages = {
    'under_review': 'Your report is now under review by the relevant authorities.',
    'in_progress': 'Work has begun on resolving your reported issue.',
    'resolved': 'Your reported issue has been resolved!',
    'rejected': 'Your report has been reviewed but cannot be processed at this time.'
  };

  const html = `
    <h2>Report Status Update</h2>
    <p>Hi ${user.fullName},</p>
    <p>There's an update on your civic report:</p>
    <div style="background: #f0f9ff; padding: 15px; border-left: 4px solid #2563eb; margin: 20px 0;">
      <h3>${report.title}</h3>
      <p><strong>Status:</strong> ${newStatus.replace('_', ' ').toUpperCase()}</p>
      <p><strong>Location:</strong> ${report.location.address}</p>
    </div>
    <p>${statusMessages[newStatus] || 'Your report status has been updated.'}</p>
    <p>You can view the full details and timeline of your report in the CivicVoice app.</p>
  `;

  return sendHTMLEmail({
    email: user.email,
    subject: `CivicVoice - Report Update: ${report.title}`,
    html: html
  });
};

module.exports = {
  sendEmail,
  sendHTMLEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendReportStatusEmail
};
