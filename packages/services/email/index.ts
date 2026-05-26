import nodemailer from "nodemailer";
import { logger } from "@repo/logger";
import { env } from "../env";

class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    const host = env.SMTP_HOST;
    const port = env.SMTP_PORT;
    const user = env.SMTP_USER;
    const pass = env.SMTP_PASS;

    if (host && port && user && pass) {
      logger.info(`SMTP configuration found. Initializing real email transporter...`);
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(port),
        secure: port === "465",
        auth: {
          user,
          pass,
        },
      });
    } else {
      logger.info(`No SMTP configuration found. Fallback to console-based email dispatch simulation.`);
    }
  }

  public async sendEmail({
    to,
    subject,
    html,
  }: {
    to: string;
    subject: string;
    html: string;
  }) {
    if (this.transporter) {
      try {
        const info = await this.transporter.sendMail({
          from: `"FormBuilder SaaS" <${env.SMTP_USER || "noreply@example.com"}>`,
          to,
          subject,
          html,
        });
        logger.info(`Email sent successfully: ${info.messageId}`);
        return info;
      } catch (error) {
        logger.error(`Failed to send email via SMTP`, { error });
        throw error;
      }
    } else {
      // Simulation fallback log
      logger.info(`
============================================================
📧 SIMULATED EMAIL DISPATCH
To: ${to}
Subject: ${subject}
------------------------------------------------------------
${html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()}
============================================================
      `);
      return { messageId: "simulated-id-" + Math.random().toString(36).substring(2, 9) };
    }
  }
}

export default EmailService;
