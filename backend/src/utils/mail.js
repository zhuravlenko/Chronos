/* eslint-disable max-len, @stylistic/max-len */
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

const NOTIFY_TIMEZONE = process.env.TIMEZONE || 'Europe/Kyiv';

const mailEnabled = Boolean(process.env.MAIL_USER && process.env.MAIL_PASS);

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

async function sendMail({
  to, subject, text, html,
}) {
  if (!mailEnabled) {
    console.log(
      `\n[mail] MAIL_USER is not set, printing the letter:\n  to: ${to}\n  subject: ${subject}\n  ${text}\n`,
    );
    return;
  }
  await transporter.sendMail({
    from: `Chronos <${process.env.MAIL_USER}>`,
    to,
    subject,
    text,
    html,
  });
}

function buildEmail({
  title, message, btnText, btnLink, note,
}) {
  return `
    <div style="font-family: 'Courier New', monospace; max-width: 480px; margin: 0 auto; padding: 24px; background-color: #efebe3;">
        <div style="border: 2px solid #141414; padding: 32px; background-color: #efebe3;">
            <p style="margin: 0; font-size: 24px; font-weight: bold; color: #141414;">Chronos</p>
            <p style="margin: 4px 0 0; font-size: 13px; color: #141414;">Plan your life</p>
            <hr style="border: none; border-top: 2px solid #141414; margin: 16px 0 24px;">
            <h2 style="color: #141414; margin-top: 0;">${title}</h2>
            <p style="color: #333333; font-size: 15px; line-height: 1.5;">${message}</p>
            <div style="text-align: center; margin: 32px 0;">
                <a href="${btnLink}"
                   style="background-color: #141414; color: #efebe3; text-decoration: none;
                          padding: 12px 28px; font-size: 15px; font-weight: bold; display: inline-block;">
                    &gt; ${btnText}
                </a>
            </div>
            <p style="color: #77736b; font-size: 13px;">${note}</p>
            <hr style="border: none; border-top: 1px solid #141414; margin: 24px 0;">
            <p style="color: #77736b; font-size: 12px; text-align: center;">Chronos v0.1.0 · 2026</p>
        </div>
    </div>
    `;
}

async function sendConfirmEmail(user) {
  const confirmToken = jwt.sign({ userId: user.id, type: 'confirm' }, process.env.JWT_SECRET, {
    expiresIn: '24h',
  });
  const confirmLink = `${process.env.FRONTEND_URL}/confirm-email/${confirmToken}`;

  await sendMail({
    to: user.email,
    subject: 'Chronos | Confirm your email',
    text: `Welcome, please click the link to confirm your email: ${confirmLink}\nLink is valid for 24 hours.`,
    html: buildEmail({
      title: `Welcome to Chronos, ${user.name}!`,
      message: 'Please confirm your email address to activate your account and your main calendar.',
      btnText: 'Confirm email',
      btnLink: confirmLink,
      note: 'This link is valid for 24 hours. If you did not create account, ignore this email.',
    }),
  });
}

async function sendResetEmail(user) {
  const resetToken = jwt.sign(
    { userId: user.id, type: 'reset' },
    process.env.JWT_SECRET + user.passwordHash,
    { expiresIn: '15m' },
  );
  const resetLink = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

  await sendMail({
    to: user.email,
    subject: 'Chronos | Password reset',
    text: `Click the link to reset your password: ${resetLink}\nIt will be valid for 15 minutes.`,
    html: buildEmail({
      title: 'Reset your password',
      message: 'We received a request to reset your password.',
      btnText: 'Reset password',
      btnLink: resetLink,
      note: 'This link is valid for 15 minutes. If it was not you, just ignore this email.',
    }),
  });
}

async function sendCalendarInviteEmail({
  toEmail, inviterName, calendar, userId, role,
}) {
  const inviteToken = jwt.sign(
    { calendarId: calendar._id, userId, type: 'calendar_invite' },
    process.env.JWT_SECRET,
    { expiresIn: '7d' },
  );
  const inviteLink = `${process.env.FRONTEND_URL}/calendar-invite/${inviteToken}`;
  await sendMail({
    to: toEmail,
    subject: `Chronos | Invitation to calendar "${calendar.name}"`,
    text: `${inviterName} invited you to join the calendar "${calendar.name}" as ${role}.\nAccept or decline here: ${inviteLink}\nLink is valid for 7 days.`,
    html: buildEmail({
      title: 'Calendar Invitation',
      message: `<strong>${inviterName}</strong> invited you to collaborate on the calendar <strong>"${calendar.name}"</strong> with <strong>${role}</strong> permissions.`,
      btnText: 'Review invitation',
      btnLink: inviteLink,
      note: 'This invitation link is valid for 7 days. If you do not recognize this sender, you can safely ignore this email.',
    }),
  });

  return { inviteToken, inviteLink };
}

async function sendEventInviteEmail({
  toEmail, inviterName, event, userId,
}) {
  const inviteToken = jwt.sign(
    { eventId: event._id, userId, type: 'event_invite' },
    process.env.JWT_SECRET,
    { expiresIn: '7d' },
  );
  const inviteLink = `${process.env.FRONTEND_URL}/event-invite/${inviteToken}`;
  const formattedDate = new Date(event.start).toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  await sendMail({
    to: toEmail,
    subject: `Chronos | Event invite: ${event.title}`,
    text: `${inviterName} invited you to "${event.title}" (${formattedDate}).\nRespond here: ${inviteLink}\nLink is valid for 7 days.`,
    html: buildEmail({
      title: `Event: ${event.title}`,
      message: `<strong>${inviterName}</strong> invited you to an event scheduled for <strong>${formattedDate}</strong>.`,
      btnText: 'Respond to invite',
      btnLink: inviteLink,
      note: 'This invitation link is valid for 7 days.',
    }),
  });

  return { inviteToken, inviteLink };
}

async function sendEventNotificationEmail({
  toEmail, event, kind, minutesLeft,
}) {
  const when = new Date(event.start).toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: NOTIFY_TIMEZONE,
  });
  const description = event.description ? `<br/><br/>${event.description}` : '';
  const isBefore = kind === 'before';

  await sendMail({
    to: toEmail,
    subject: isBefore
      ? `Chronos | "${event.title}" starts in ${minutesLeft} min`
      : `Chronos | Reminder: ${event.title}`,
    text: `${event.title} - ${when}\n${event.description || ''}`,
    html: buildEmail({
      title: isBefore ? `Starts in ${minutesLeft} minutes` : `Reminder: ${event.title}`,
      message: isBefore
        ? `<strong>${event.title}</strong> (${event.category}) `
          + `starts at <strong>${when}</strong>.${description}`
        : `It is time for your reminder scheduled at <strong>${when}</strong>.${description}`,
      btnText: 'Open Chronos',
      btnLink: process.env.FRONTEND_URL || 'http://localhost:5173',
      note: 'You received this email because you have access to this event in Chronos.',
    }),
  });
}

module.exports = {
  transporter,
  sendConfirmEmail,
  sendResetEmail,
  buildEmail,
  sendCalendarInviteEmail,
  sendEventInviteEmail,
  sendEventNotificationEmail,
};
