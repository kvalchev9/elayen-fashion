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
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});
