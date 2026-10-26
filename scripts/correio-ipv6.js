const fs = require("fs");
const net = require("net");

const host = process.env.CORREIO_PROXY_HOST || "172.18.0.1";
const port = Number(process.env.CORREIO_PROXY_PORT || 8765);
const sock = process.env.CORREIO_PROXY_SOCK || "";
const destino = "api.brevo.com";

function formatIpv6(hex) {
  return hex
    .toLowerCase()
    .match(/.{4}/g)
    .map((group) => group.replace(/^0+/, "") || "0")
    .join(":");
}

function ipv6DeSaida() {
  const lines = fs.readFileSync("/proc/net/if_inet6", "utf8").trim().split("\n");
  const enderecos = [];
  for (const line of lines) {
    const [hex, , prefixo, escopo, , nome] = line.trim().split(/\s+/);
    if (escopo !== "00" || !nome || nome === "lo") continue;
    if (nome.startsWith("tailscale") || nome.startsWith("docker") || nome.startsWith("br-") || nome.startsWith("veth")) {
      continue;
    }
    enderecos.push({ prefixo: Number.parseInt(prefixo, 16), hex });
  }
  const escolhido = enderecos.find((item) => item.prefixo === 128) || enderecos[0];
  if (!escolhido) throw new Error("sem IPv6 global para o e-mail");
  return formatIpv6(escolhido.hex);
}

function daRedeDoSite(endereco) {
  const ip = String(endereco || "").replace(/^::ffff:/, "");
  const partes = ip.split(".").map(Number);
  if (partes.length !== 4 || partes.some((n) => Number.isNaN(n))) return false;
  return partes[0] === 172 && partes[1] >= 16 && partes[1] <= 31;
}

function abrirSaida(socket, resto) {
  let upstream;
  try {
    upstream = net.connect({
      host: destino,
      port: 443,
      family: 6,
      localAddress: ipv6DeSaida(),
    });
  } catch (error) {
    socket.end("HTTP/1.1 502 Bad Gateway\r\n\r\n");
    console.error("[uaishop] ipv6 do e-mail:", error.message);
    return;
  }
  upstream.once("connect", () => {
    socket.write("HTTP/1.1 200 Connection Established\r\n\r\n");
    if (resto) upstream.write(resto);
    socket.pipe(upstream);
    upstream.pipe(socket);
  });
  upstream.once("error", (error) => {
    console.error("[uaishop] ipv6 do e-mail:", error.message);
    socket.end("HTTP/1.1 502 Bad Gateway\r\n\r\n");
  });
}

const server = net.createServer((socket) => {
  if (!sock && !daRedeDoSite(socket.remoteAddress)) {
    socket.end("HTTP/1.1 403 Forbidden\r\n\r\n");
    return;
  }
  let buf = Buffer.alloc(0);
  const onData = (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    const corte = buf.indexOf("\r\n\r\n");
    if (corte < 0) {
      if (buf.length > 4096) socket.end("HTTP/1.1 400 Bad Request\r\n\r\n");
      return;
    }
    socket.off("data", onData);
    const cabecalho = buf.subarray(0, corte).toString("utf8");
    const pedido = cabecalho.split("\r\n")[0] || "";
    const ok = pedido === `CONNECT ${destino}:443 HTTP/1.1` || pedido === `CONNECT ${destino}:443 HTTP/1.0`;
    if (!ok) {
      socket.end("HTTP/1.1 403 Forbidden\r\n\r\n");
      return;
    }
    abrirSaida(socket, buf.subarray(corte + 4));
  };
  socket.on("data", onData);
  socket.on("error", () => socket.destroy());
});

function provarSaida() {
  const local = ipv6DeSaida();
  const prova = net.connect({ host: destino, port: 443, family: 6, localAddress: local });
  prova.once("connect", () => {
    console.log(`[uaishop] e-mail sai por ${local}`);
    prova.end();
  });
  prova.once("error", (error) => {
    console.error("[uaishop] ipv6 do e-mail:", error.message);
  });
}

if (sock) {
  try {
    fs.unlinkSync(sock);
  } catch {
    // o canal ainda nao existia
  }
  server.listen(sock, () => {
    fs.chmodSync(sock, 0o666);
    provarSaida();
  });
} else {
  server.listen(port, host, provarSaida);
}
