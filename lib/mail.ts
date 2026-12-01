import nodemailer from "nodemailer";

const port = Number(process.env.SMTP_PORT || 465);
const secure =
  process.env.SMTP_SECURE === undefined
    ? port === 465
    : process.env.SMTP_SECURE.toLowerCase() === "true";

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "mail.elayen.eu",
  port,
  secure,
  auth: {
    user: process.env.SMTP_USER || process.env.EMAIL_USER,
    pass: process.env.SMTP_PASS || process.env.EMAIL_PASS,
  },
});

export const ORDER_FROM_EMAIL =
  process.env.ORDER_FROM_EMAIL || "orders@elayen.eu";
export const ORDER_NOTIFICATION_EMAIL =
  process.env.ORDER_NOTIFICATION_EMAIL || "orders@elayen.eu";
export const SUPPORT_EMAIL =
  process.env.SUPPORT_EMAIL || "office@elayen.eu";
