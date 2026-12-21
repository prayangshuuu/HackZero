import "server-only";
import { createTransport } from "nodemailer";

export async function deliverEmailCode(
  email: string,
  code: string,
): Promise<void> {
  const host = process.env.HACKZERO_SMTP_HOST;
  const from = process.env.HACKZERO_SMTP_FROM;
  const port = Number(process.env.HACKZERO_SMTP_PORT || "587");
  const user = process.env.HACKZERO_SMTP_USER;
  const pass = process.env.HACKZERO_SMTP_PASSWORD;
  if (
    !host ||
    !from ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    Boolean(user) !== Boolean(pass)
  ) {
    throw new Error("Email transport is unavailable.");
  }
  const local = host === "127.0.0.1" || host === "::1" || host === "localhost";
  const transport = createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: !local && port !== 465,
    auth: user && pass ? { user, pass } : undefined,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
  });
  await transport.sendMail({
    from,
    to: [{ name: "", address: email }],
    subject: "Your HackZero sign-in code",
    text: `Your HackZero sign-in code is ${code}. It expires in 10 minutes.`,
  });
}
