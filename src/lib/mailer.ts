import { request as httpRequest } from "node:http";
import { request as httpsRequest, type RequestOptions } from "node:https";

async function postBrevo(body: string, headers: Record<string, string>) {
  const proxy = process.env.BREVO_IPV6_PROXY;
  if (!proxy) {
    return fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers,
      body,
    });
  }

  const pedidoProxy = proxy.startsWith("unix://")
    ? {
        socketPath: proxy.slice("unix://".length),
        method: "CONNECT" as const,
        path: "api.brevo.com:443",
      }
    : {
        host: new URL(proxy).hostname,
        port: new URL(proxy).port || 80,
        method: "CONNECT" as const,
        path: "api.brevo.com:443",
      };
  return new Promise<Response>((resolve, reject) => {
    const pedido = httpRequest(pedidoProxy);
    pedido.once("error", reject);
    pedido.once("connect", (resposta, socket) => {
      if (resposta.statusCode !== 200) {
        socket.destroy();
        reject(new Error(`saída IPv6 do e-mail recusou a conexão (${resposta.statusCode})`));
        return;
      }
      const envio = httpsRequest(
        {
          host: "api.brevo.com",
          servername: "api.brevo.com",
          path: "/v3/smtp/email",
          method: "POST",
          headers,
          socket,
          agent: false,
        } as RequestOptions,
        (recebido) => {
          const partes: Buffer[] = [];
          recebido.on("data", (parte) => partes.push(parte));
          recebido.on("end", () => {
            resolve(new Response(Buffer.concat(partes), { status: recebido.statusCode || 500 }));
          });
        }
      );
      envio.once("error", reject);
      envio.end(body);
    });
    pedido.end();
  });
}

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

  const response = await postBrevo(
    JSON.stringify({
      sender: { name: fromName, email: fromEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
    {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey,
    }
  );

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Brevo ${response.status}: ${body}`);
  }
}

export function publicEmailUrl(path: string) {
  if (!path.startsWith("/")) return "";
  return `${emailAssetOrigin()}${path}`;
}

function emailText(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function priceDropEmailHtml(params: {
  nome: string;
  titulo: string;
  tractorUrl: string;
  oldPrice: string;
  newPrice: string;
  photoUrl?: string;
}) {
  const logoUrl = publicEmailUrl("/images/uaishop-logo.png");
  const nome = emailText(params.nome);
  const titulo = emailText(params.titulo);
  const foto = params.photoUrl
    ? `<a href="${params.tractorUrl}" style="text-decoration:none;">
         <img src="${emailText(params.photoUrl)}" alt="${titulo}" width="456" style="display:block;width:100%;max-width:456px;height:auto;border:0;border-radius:12px;margin:0 0 20px;" />
       </a>`
    : "";

  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#fafaf9;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#fafaf9;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:520px;background:#ffffff;border-radius:16px;border:1px solid #e7e5e4;overflow:hidden;">
        <tr>
          <td style="background:#15803d;padding:24px 32px;text-align:center;">
            <img src="${logoUrl}" width="56" height="56" alt="UaiShop" style="display:block;margin:0 auto 12px;border:0;outline:none;text-decoration:none;border-radius:14px;background:#fafaf9;" />
            <span style="font-size:26px;font-weight:900;color:#ffffff;letter-spacing:-0.5px;">UaiShop</span>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px;">
            <p style="margin:0 0 12px;color:#1c1917;font-size:16px;">Olá, ${nome}!</p>
            <p style="margin:0 0 16px;color:#57534e;font-size:15px;line-height:1.6;">
              O trator favoritado <strong>${titulo}</strong> teve o preço reduzido.
            </p>
            ${foto}
            <p style="margin:0 0 8px;color:#78716c;font-size:13px;">Antes</p>
            <p style="margin:0 0 12px;color:#78716c;font-size:16px;"><s>${params.oldPrice}</s></p>
            <p style="margin:0 0 8px;color:#78716c;font-size:13px;">Novo valor</p>
            <p style="margin:0 0 24px;color:#15803d;font-size:24px;font-weight:800;">${params.newPrice}</p>
            <p style="margin:0;">
              <a href="${params.tractorUrl}" style="background:#15803d;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;display:inline-block;font-weight:700;">
                Ver anúncio
              </a>
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function emailAssetOrigin() {
  const raw = process.env.NEXT_PUBLIC_APP_URL || "https://uaishop.net.br";
  try {
    const url = new URL(raw);
    const host = url.hostname;
    if (
      host === "localhost" ||
      host.endsWith(".local") ||
      host.startsWith("127.") ||
      host.startsWith("192.168.") ||
      host.startsWith("10.") ||
      host.startsWith("100.")
    ) {
      return "https://uaishop.net.br";
    }
    return url.origin;
  } catch {
    return "https://uaishop.net.br";
  }
}

export function resetPasswordEmailHtml(code: string, userName: string) {
  const logoUrl = `${emailAssetOrigin()}/images/uaishop-logo.png`;
  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#fafaf9;font-family:system-ui,-apple-system,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#fafaf9;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:520px;background:#ffffff;border-radius:16px;border:1px solid #e7e5e4;overflow:hidden;">
        
        <tr>
          <td style="background:#15803d;padding:24px 32px;text-align:center;">
            <img src="${logoUrl}" width="56" height="56" alt="UaiShop" style="display:block;margin:0 auto 12px;border:0;outline:none;text-decoration:none;border-radius:14px;background:#fafaf9;" />
            <span style="font-size:26px;font-weight:900;color:#ffffff;letter-spacing:-0.5px;">UaiShop</span>
          </td>
        </tr>

        <tr>
          <td style="padding:36px 32px;">
            <h1 style="margin:0 0 12px;font-size:22px;font-weight:700;color:#1c1917;">Código de verificação</h1>
            <p style="margin:0 0 8px;color:#57534e;font-size:15px;line-height:1.6;">
              Olá, <strong>${userName}</strong>!
            </p>
            <p style="margin:0 0 24px;color:#57534e;font-size:15px;line-height:1.6;">
              Use o código abaixo no UaiShop para redefinir sua senha. Ele vale por <strong>15 minutos</strong>.
            </p>

            <div style="text-align:center;margin-bottom:24px;padding:20px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;">
              <p style="margin:0 0 8px;color:#166534;font-size:13px;font-weight:700;letter-spacing:0.08em;">SEU CÓDIGO</p>
              <p style="margin:0;font-size:36px;font-weight:800;letter-spacing:0.28em;color:#15803d;font-family:ui-monospace,Consolas,monospace;">
                ${code}
              </p>
            </div>

            <p style="margin:0;color:#78716c;font-size:13px;line-height:1.6;">
              Digite este código na tela de recuperação de senha. Não compartilhe com ninguém.
            </p>
          </td>
        </tr>

        <tr><td style="padding:0 32px;"><hr style="border:none;border-top:1px solid #e7e5e4;margin:0;"></td></tr>

        <tr>
          <td style="padding:24px 32px;text-align:center;">
            <p style="margin:0 0 4px;color:#a8a29e;font-size:12px;">
              Se você não solicitou a redefinição, ignore este e-mail. Sua senha não será alterada.
            </p>
            <p style="margin:0;color:#a8a29e;font-size:12px;">© ${new Date().getFullYear()} UaiShop — Compra e venda de tratores</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
