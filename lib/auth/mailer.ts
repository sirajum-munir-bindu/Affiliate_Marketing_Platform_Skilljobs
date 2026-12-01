import nodemailer from "nodemailer";

export interface SendMailOptions {
  to: string;
  toName?: string;
  subject: string;
  html: string;
  text: string;
}

function getFromAddress(): string {
  return (
    process.env.EMAIL_FROM ||
    process.env.EMAIL_SERVER_USER ||
    process.env.SMTP_USER ||
    process.env.GMAIL_USER ||
    "Skilljobs Support <noreply@skilljobs.com>"
  );
}

export function hasConfiguredMailProvider(): boolean {
  const smtpHost = process.env.SMTP_HOST || process.env.EMAIL_SERVER_HOST;
  const smtpUser =
    process.env.SMTP_USER || process.env.EMAIL_SERVER_USER || process.env.GMAIL_USER;
  const smtpPass =
    process.env.SMTP_PASS ||
    process.env.EMAIL_SERVER_PASSWORD ||
    process.env.GMAIL_APP_PASSWORD;
  const resendKey = process.env.RESEND_API_KEY;
  const brevoKey = process.env.BREVO_API_KEY;

  if (smtpHost && smtpUser && smtpPass) return true;
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) return true;
  if (resendKey && resendKey.startsWith("re_") && !resendKey.includes("123456789")) return true;
  if (brevoKey && !brevoKey.includes("your-brevo-key")) return true;

  return false;
}

export async function sendMail(
  options: SendMailOptions
): Promise<{ sentViaEmail: boolean }> {
  const from = getFromAddress();

  // 1. Gmail SMTP
  const gmailUser =
    process.env.GMAIL_USER ||
    (process.env.SMTP_HOST?.includes("gmail") ? process.env.SMTP_USER : null);
  const gmailPass = process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS;

  if (gmailUser && gmailPass) {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: gmailUser, pass: gmailPass },
    });
    await transporter.sendMail({
      from,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
    return { sentViaEmail: true };
  }

  // 2. Custom SMTP
  const smtpHost = process.env.SMTP_HOST || process.env.EMAIL_SERVER_HOST;
  const smtpPort = Number(process.env.SMTP_PORT || process.env.EMAIL_SERVER_PORT || 587);
  const smtpUser = process.env.SMTP_USER || process.env.EMAIL_SERVER_USER;
  const smtpPass = process.env.SMTP_PASS || process.env.EMAIL_SERVER_PASSWORD;

  if (smtpHost && smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: process.env.SMTP_SECURE === "true" || smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });
    await transporter.sendMail({
      from,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
    return { sentViaEmail: true };
  }

  // 3. Resend API
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey && resendKey.startsWith("re_") && !resendKey.includes("123456789")) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [options.to],
        subject: options.subject,
        html: options.html,
        text: options.text,
      }),
    });
    if (!res.ok) {
      throw new Error("Resend ইমেইল পাঠাতে ব্যর্থ হয়েছে।");
    }
    return { sentViaEmail: true };
  }

  // 4. Brevo API
  const brevoKey = process.env.BREVO_API_KEY;
  if (brevoKey && !brevoKey.includes("your-brevo-key")) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": brevoKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender: { email: from.match(/<(.+?)>/)?.[1] || from, name: "Skilljobs Support" },
        to: [{ email: options.to, name: options.toName || options.to }],
        subject: options.subject,
        htmlContent: options.html,
      }),
    });
    if (!res.ok) {
      throw new Error("Brevo ইমেইল পাঠাতে ব্যর্থ হয়েছে।");
    }
    return { sentViaEmail: true };
  }

  return { sentViaEmail: false };
}
