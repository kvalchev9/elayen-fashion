import nodemailer from "nodemailer";

const port = Number(process.env.SMTP_PORT || 465);
const secure =
  process.env.SMTP_SECURE === undefined
    ? port === 465
    : process.env.SMTP_SECURE.toLowerCase() === "true";

const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER;
const smtpPass = process.env.SMTP_PASS || process.env.EMAIL_PASS;

export const mailConfigStatus = {
  host: process.env.SMTP_HOST || "mail.elayen.eu",
  port,
  secure,
  smtpUserPresent: Boolean(process.env.SMTP_USER),
  smtpPassPresent: Boolean(process.env.SMTP_PASS),
  emailUserFallbackPresent: Boolean(process.env.EMAIL_USER),
  emailPassFallbackPresent: Boolean(process.env.EMAIL_PASS),
  effectiveUserPresent: Boolean(smtpUser),
  effectivePassPresent: Boolean(smtpPass),
};

export const transporter = nodemailer.createTransport({
  host: mailConfigStatus.host,
  port,
  secure,
  auth: {
    user: smtpUser,
    pass: smtpPass,
  },
});

export const ORDER_FROM_EMAIL =
  process.env.ORDER_FROM_EMAIL || "orders@elayen.eu";
export const ORDER_NOTIFICATION_EMAIL =
  process.env.ORDER_NOTIFICATION_EMAIL || "orders@elayen.eu";
export const SUPPORT_EMAIL =
  process.env.SUPPORT_EMAIL || "office@elayen.eu";
