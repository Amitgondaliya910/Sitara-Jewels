import nodemailer from "nodemailer";

export async function sendOtpEmail({ to, name, otp, expiryMinutes = 5 }) {
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();

    if (!smtpUser || !smtpPass) {
        if (process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL)) {
            throw new Error(
                "Email service is not configured on the server. Please set SMTP_USER and SMTP_PASS."
            );
        }

        // Local development fallback when SMTP credentials are not configured
        console.log(
            `\n[Sitara Jewels OTP] Email: ${to} | OTP: ${otp} (valid for ${expiryMinutes} minutes)\n`
        );
        return { delivered: false, devMode: true };
    }

    const port = Number(process.env.SMTP_PORT || 465);
    const secure = process.env.SMTP_SECURE
        ? process.env.SMTP_SECURE === "true"
        : port === 465;

    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port,
        secure,
        auth: {
            user: smtpUser,
            pass: smtpPass,
        },
    });

    const fromAddress =
        process.env.SMTP_FROM?.trim() || `Sitara Jewels <${smtpUser}>`;
    const recipientName = name ? String(name).trim() : "Customer";

    const text = [
        `Hello ${recipientName},`,
        "",
        `Your Sitara Jewels email verification OTP is: ${otp}`,
        `This code is valid for ${expiryMinutes} minutes.`,
        "",
        "If you did not request this code, please ignore this email.",
        "",
        "— Sitara Jewels Team",
    ].join("\n");

    const html = `
        <div style="background-color:#0a0a0c;padding:32px 16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#f5f5f4;">
            <div style="max-width:480px;margin:0 auto;background-color:#171717;border:1px solid rgba(245,158,11,0.3);border-radius:16px;padding:32px;">
                <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#fbbf24;text-align:center;">
                    Sitara <span style="color:#ffffff;">Jewels</span>
                </h1>
                <p style="margin:0 0 24px;font-size:14px;color:#a3a3a3;text-align:center;">
                    Email Verification Code
                </p>
                <p style="margin:0 0 12px;font-size:15px;color:#e5e5e5;">
                    Hello <strong>${recipientName}</strong>,
                </p>
                <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#d4d4d4;">
                    Use the 6-digit One-Time Password (OTP) below to verify your email address and complete your registration.
                </p>
                <div style="background-color:#0a0a0c;border:1px solid rgba(245,158,11,0.45);border-radius:12px;padding:20px;text-align:center;margin:0 0 24px;">
                    <span style="font-size:32px;font-weight:700;letter-spacing:10px;color:#fbbf24;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">
                        ${otp}
                    </span>
                </div>
                <p style="margin:0 0 8px;font-size:13px;color:#a3a3a3;text-align:center;">
                    This OTP is valid for <strong style="color:#f5f5f4;">${expiryMinutes} minutes</strong>.
                </p>
                <p style="margin:0 0 24px;font-size:12px;color:#737373;text-align:center;">
                    For your security, never share this code with anyone.
                </p>
                <hr style="border:none;border-top:1px solid #262626;margin:0 0 16px;" />
                <p style="margin:0;font-size:12px;color:#737373;text-align:center;">
                    If you did not request this verification, you can safely ignore this email.
                </p>
            </div>
        </div>
    `;

    await transporter.sendMail({
        from: fromAddress,
        to,
        subject: "Verify your Sitara Jewels account - OTP Code",
        text,
        html,
    });

    return { delivered: true, devMode: false };
}
