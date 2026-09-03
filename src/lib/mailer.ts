export async function sendMail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  const apiKey = process.env.BREVO_API_KEY;
  const fromEmail = process.env.BREVO_FROM_EMAIL;
  const fromName = process.env.BREVO_FROM_NAME || "UaiShop";

  if (!apiKey) {
    throw new Error("BREVO_API_KEY ausente");
  }
  if (!fromEmail) {
    throw new Error("BREVO_FROM_EMAIL ausente");
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      sender: { name: fromName, email: fromEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Brevo ${response.status}: ${body}`);
  }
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
        
        <tr>
          <td style="background:#15803d;padding:28px 32px;text-align:center;">
            <span style="font-size:28px;font-weight:900;color:#ffffff;letter-spacing:-0.5px;">UaiShop</span>
          </td>
        </tr>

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

        <tr><td style="padding:0 32px;"><hr style="border:none;border-top:1px solid #e7e5e4;margin:0;"></td></tr>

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
