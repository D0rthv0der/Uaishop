#!/bin/sh
# Limita quem alcança as portas publicadas do site (80/443).
# O Docker ignora o ufw nessas portas. A corrente DOCKER-USER é o filtro que vale.
set -eu

if [ "$(id -u)" -ne 0 ]; then
  echo "[uaishop] Execute este script como root, no servidor Linux." >&2
  exit 1
fi

v4=$(curl -fsS --max-time 20 https://www.cloudflare.com/ips-v4)
v6=$(curl -fsS --max-time 20 https://www.cloudflare.com/ips-v6)
if [ -z "$v4" ] || [ -z "$v6" ]; then
  echo "[uaishop] Não consegui a lista de endereços do Cloudflare." >&2
  exit 1
fi

home6=$(ip -6 -o addr show scope global | awk '
  $0 !~ /tailscale/ {
    split($4, a, "/")
    n = split(a[1], h, ":")
    if (n >= 4 && h[1] ~ /^[0-9a-fA-F]+$/ && h[1] != "fd7a") {
      print h[1] ":" h[2] ":" h[3] ":" h[4] "::/64"
      exit
    }
  }
')

i=0
while ! iptables -L DOCKER-USER >/dev/null 2>&1; do
  i=$((i + 1))
  if [ "$i" -gt 30 ]; then
    echo "[uaishop] A corrente DOCKER-USER não apareceu." >&2
    exit 1
  fi
  sleep 1
done

apply() {
  bin=$1
  iface=$2
  shift 2
  "$bin" -N UAISHOP-WEB 2>/dev/null || true
  "$bin" -F UAISHOP-WEB
  if ! "$bin" -C DOCKER-USER -j UAISHOP-WEB 2>/dev/null; then
    "$bin" -I DOCKER-USER 1 -j UAISHOP-WEB
  fi
  "$bin" -A UAISHOP-WEB -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN
  for cidr in "$@"; do
    [ -n "$cidr" ] || continue
    "$bin" -A UAISHOP-WEB -i "$iface" -p tcp -s "$cidr" -m conntrack --ctorigdstport 80 -j RETURN
    "$bin" -A UAISHOP-WEB -i "$iface" -p tcp -s "$cidr" -m conntrack --ctorigdstport 443 -j RETURN
    "$bin" -A UAISHOP-WEB -i "$iface" -p udp -s "$cidr" -m conntrack --ctorigdstport 443 -j RETURN
  done
  "$bin" -A UAISHOP-WEB -i "$iface" -p tcp -m conntrack --ctorigdstport 80 -j DROP
  "$bin" -A UAISHOP-WEB -i "$iface" -p tcp -m conntrack --ctorigdstport 443 -j DROP
  "$bin" -A UAISHOP-WEB -i "$iface" -p udp -m conntrack --ctorigdstport 443 -j DROP
  "$bin" -A UAISHOP-WEB -j RETURN
}

# shellcheck disable=SC2086
apply iptables eno1 192.168.100.0/24 $v4

v6_sources=$v6
if [ -n "$home6" ]; then
  v6_sources="$home6
$v6"
fi
# shellcheck disable=SC2086
apply ip6tables eno1 $v6_sources

echo "[uaishop] Portas 80 e 443 limitadas ao Cloudflare e à rede de casa."
