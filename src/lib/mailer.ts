import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendMail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  const from = `UaiShop <${process.env.SMTP_USER}>`;
  await transporter.sendMail({ from, to, subject, html });
}

export function resetPasswordEmailHtml(resetLink: string, userName: string) {
  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#fafaf9;font-family:system-ui,-apple-system,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#fafaf9;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:520px;background:#ffffff;border-radius:16px;border:1px solid #e7e5e4;overflow:hidden;">
        
        <!-- Header -->
        <tr>
          <td style="background:#15803d;padding:28px 32px;text-align:center;">
            <span style="font-size:28px;font-weight:900;color:#ffffff;letter-spacing:-0.5px;">UaiShop</span>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:36px 32px;">
            <h1 style="margin:0 0 12px;font-size:22px;font-weight:700;color:#1c1917;">Redefinição de senha</h1>
            <p style="margin:0 0 8px;color:#57534e;font-size:15px;line-height:1.6;">
              Olá, <strong>${userName}</strong>!
            </p>
            <p style="margin:0 0 28px;color:#57534e;font-size:15px;line-height:1.6;">
              Recebemos uma solicitação para redefinir a senha da sua conta. Clique no botão abaixo para criar uma nova senha. O link é válido por <strong>15 minutos</strong>.
            </p>

            <div style="text-align:center;margin-bottom:28px;">
              <a href="${resetLink}" 
                 style="display:inline-block;background:#15803d;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 32px;border-radius:10px;">
                Redefinir minha senha
              </a>
            </div>

            <p style="margin:0 0 8px;color:#78716c;font-size:13px;line-height:1.6;">
              Se o botão não funcionar, copie e cole este link no navegador:
            </p>
            <p style="margin:0;word-break:break-all;">
              <a href="${resetLink}" style="color:#15803d;font-size:13px;">${resetLink}</a>
            </p>
          </td>
        </tr>

        <!-- Divider -->
        <tr><td style="padding:0 32px;"><hr style="border:none;border-top:1px solid #e7e5e4;margin:0;"></td></tr>

        <!-- Footer -->
        <tr>
          <td style="padding:24px 32px;text-align:center;">
            <p style="margin:0 0 4px;color:#a8a29e;font-size:12px;">
              Se você não solicitou a redefinição, ignore este e-mail. Sua senha não será alterada.
            </p>
            <p style="margin:0;color:#a8a29e;font-size:12px;">© ${new Date().getFullYear()} UaiShop — Plataforma de Máquinas Agrícolas</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
