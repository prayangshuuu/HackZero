import "server-only";
import nodemailer from "nodemailer";

function configuration() {
  const host = process.env.HACKZERO_SMTP_HOST;
  const user = process.env.HACKZERO_SMTP_USER;
  const pass = process.env.HACKZERO_SMTP_PASSWORD;
  const from = process.env.HACKZERO_SMTP_FROM;
  const to = process.env.HACKZERO_SMTP_TO;
  const address = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
  if (
    !host ||
    !user ||
    !pass ||
    !from ||
    !address.test(from) ||
    !to ||
    !address.test(to)
  )
    return null;
  return { host, user, pass, from, to };
}

export function emailDeliveryEnabled() {
  return configuration() !== null;
}

export async function deliverEmail(text: string) {
  const config = configuration();
  if (!config) return false;
  const transport = nodemailer.createTransport({
    host: config.host,
    port: 465,
    secure: true,
    auth: { user: config.user, pass: config.pass },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 8000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });

  try {
    const result = await transport.sendMail({
      subject: "HackZero workspace test",
      from: config.from,
      to: config.to,
      text,
    });
    return result.accepted.length === 1;
  } catch {
    return false;
  } finally {
    transport.close();
  }
}
