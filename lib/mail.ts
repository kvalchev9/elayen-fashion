import nodemailer from "nodemailer";

const port = Number(process.env.SMTP_PORT || 465);

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "mail.elayen.eu",
  port,
  secure: process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE === "true"
    : port === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const orderNotificationAddress =
  process.env.ORDERS_EMAIL || "orders@elayen.eu";

export const mailFrom = process.env.SMTP_USER
  ? `ELAYEN <${process.env.SMTP_USER}>`
  : "ELAYEN <orders@elayen.eu>";
