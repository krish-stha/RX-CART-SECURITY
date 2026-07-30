import nodemailer from "nodemailer";

import {
  env,
  isProd,
} from "../config/env";

const hasSmtpConfiguration =
  Boolean(
    env.SMTP_HOST &&
    env.SMTP_USER &&
    env.SMTP_PASS
  );

const transporter =
  hasSmtpConfiguration
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      })
    : null;

export interface PasswordResetEmailInput {
  to: string;
  name: string;
  resetUrl: string;
}

export const sendPasswordResetEmail =
  async (
    input: PasswordResetEmailInput
  ): Promise<void> => {
    if (!transporter) {
      if (isProd) {
        throw new Error(
          "SMTP is not configured"
        );
      }

      console.log("");
      console.log(
        "============================================================"
      );
      console.log(
        "DEVELOPMENT PASSWORD RESET EMAIL"
      );
      console.log(
        `To: ${input.to}`
      );
      console.log(
        `Reset URL: ${input.resetUrl}`
      );
      console.log(
        "============================================================"
      );
      console.log("");

      return;
    }

    await transporter.sendMail({
      from:
        env.SMTP_FROM ||
        env.SMTP_USER,

      to: input.to,

      subject:
        "Reset your RxCart password",

      text: [
        `Hello ${input.name},`,
        "",
        "A password reset was requested for your RxCart account.",
        "",
        `Open this link to reset your password: ${input.resetUrl}`,
        "",
        "This link expires in 15 minutes and can be used only once.",
        "",
        "If you did not request this reset, you can ignore this email.",
      ].join("\n"),

      html: `
        <div style="font-family:Arial,sans-serif;line-height:1.6;color:#171717;max-width:560px;margin:0 auto;padding:24px">
          <h1 style="font-size:22px;margin:0 0 16px">Reset your RxCart password</h1>
          <p>Hello ${input.name},</p>
          <p>A password reset was requested for your RxCart account.</p>
          <p style="margin:24px 0">
            <a
              href="${input.resetUrl}"
              style="display:inline-block;background:#10b981;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:6px;font-weight:600"
            >
              Reset password
            </a>
          </p>
          <p>This link expires in 15 minutes and can be used only once.</p>
          <p>If you did not request this reset, you can ignore this email.</p>
        </div>
      `,
    });
  };
