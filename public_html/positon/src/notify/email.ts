import nodemailer from "nodemailer";
import type { AppConfig } from "../config/types.js";
import { isSmtpConfigured } from "../config/load-config.js";
import type { AlertEvent } from "../alerts/rules-engine.js";

export interface EmailSendResult {
  sent: boolean;
  skipped?: string;
  error?: string;
}

function groupByCategory(events: AlertEvent[]): {
  top20: AlertEvent[];
  landing: AlertEvent[];
} {
  return {
    top20: events.filter((e) => e.category === "top20"),
    landing: events.filter((e) => e.category === "landing"),
  };
}

function renderSection(title: string, events: AlertEvent[]): string {
  if (events.length === 0) {
    return "";
  }
  const lines = events.map(
    (e) =>
      `- [${e.projectName}] ${e.phrase} / ${e.searcher}: ${e.message}`,
  );
  return `${title}\n${lines.join("\n")}\n\n`;
}

export function renderAlertEmailBody(events: AlertEvent[]): string {
  const { top20, landing } = groupByCategory(events);
  return (
    "Positon automation alerts\n\n" +
    renderSection("TOP20", top20) +
    renderSection("Landing", landing)
  );
}

export async function sendAlertEmail(
  config: AppConfig,
  events: AlertEvent[],
): Promise<EmailSendResult> {
  if (events.length === 0) {
    return { sent: false, skipped: "no events" };
  }
  if (!isSmtpConfigured(config)) {
    return { sent: false, skipped: "SMTP not configured" };
  }

  try {
    const transport = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: config.smtp.user
        ? { user: config.smtp.user, pass: config.smtp.pass }
        : undefined,
    });

    await transport.sendMail({
      from: config.smtp.from,
      to: config.smtp.to,
      subject: `[Positon] ${events.length} alert(s)`,
      text: renderAlertEmailBody(events),
    });

    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[email] SMTP error: ${message}`);
    return { sent: false, error: message };
  }
}
