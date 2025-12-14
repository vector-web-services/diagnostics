import nodemailer from "nodemailer";
import { storage } from "./storage";

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  fromEmail: string;
  secure: boolean;
}

export interface SendEmailOptions {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export async function getSmtpConfig(): Promise<SmtpConfig | null> {
  const [host, port, user, password, fromEmail, secure] = await Promise.all([
    storage.getSetting("smtp_host"),
    storage.getSetting("smtp_port"),
    storage.getSetting("smtp_user"),
    storage.getSetting("smtp_password"),
    storage.getSetting("smtp_from_email"),
    storage.getSetting("smtp_secure"),
  ]);

  if (!host?.value || !port?.value || !user?.value || !password?.value || !fromEmail?.value) {
    return null;
  }

  return {
    host: host.value,
    port: parseInt(port.value, 10) || 587,
    user: user.value,
    password: password.value,
    fromEmail: fromEmail.value,
    secure: secure?.value === "true",
  };
}

export async function sendEmail(options: SendEmailOptions): Promise<SendEmailResult> {
  try {
    const config = await getSmtpConfig();

    if (!config) {
      return {
        success: false,
        error: "SMTP nie jest skonfigurowany. Uzupełnij ustawienia SMTP w panelu administratora.",
      };
    }

    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.password,
      },
    });

    const info = await transporter.sendMail({
      from: config.fromEmail,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error) {
    console.error("Email sending error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Nieznany błąd podczas wysyłania emaila",
    };
  }
}

export async function testSmtpConnection(): Promise<{ success: boolean; error?: string }> {
  try {
    const config = await getSmtpConfig();

    if (!config) {
      return {
        success: false,
        error: "SMTP nie jest skonfigurowany",
      };
    }

    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.password,
      },
    });

    await transporter.verify();

    return { success: true };
  } catch (error) {
    console.error("SMTP connection test error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Nieznany błąd połączenia SMTP",
    };
  }
}
