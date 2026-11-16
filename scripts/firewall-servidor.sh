#!/bin/sh
set -eu

if [ "$(id -u)" -ne 0 ]; then
  echo "[uaishop] Execute este script como root, no servidor Linux." >&2
  exit 1
fi

if ! command -v ufw >/dev/null 2>&1; then
  echo "[uaishop] O ufw não está instalado." >&2
  exit 1
fi

if [ -f /etc/default/ufw ]; then
  sed -i 's/^DEFAULT_FORWARD_POLICY=.*/DEFAULT_FORWARD_POLICY="ACCEPT"/' /etc/default/ufw
fi

ufw default deny incoming
ufw default allow outgoing
ufw allow from 192.168.100.0/24 to any port 22 proto tcp
if ip link show tailscale0 >/dev/null 2>&1; then
  ufw allow in on tailscale0 to any port 22 proto tcp
fi
ufw --force delete allow 22/tcp || true
ufw --force delete allow 22/tcp || true

v4=$(curl -fsS --max-time 20 https://www.cloudflare.com/ips-v4)
v6=$(curl -fsS --max-time 20 https://www.cloudflare.com/ips-v6)
if [ -z "$v4" ] || [ -z "$v6" ]; then
  echo "[uaishop] Não consegui a lista de endereços do Cloudflare. Nada foi fechado." >&2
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

allow_web() {
  ufw allow from "$1" to any port 80 proto tcp
  ufw allow from "$1" to any port 443 proto tcp
}

allow_web 192.168.100.0/24
for cidr in $v4 $v6; do
  allow_web "$cidr"
done
if [ -n "$home6" ]; then
  allow_web "$home6"
fi

n=0
while ufw status | awk '$1 ~ /^80\/tcp/ && $0 ~ /Anywhere/ {found=1} END {exit !found}'; do
  ufw --force delete allow 80/tcp || break
  n=$((n + 1))
  [ "$n" -ge 4 ] && break
done
n=0
while ufw status | awk '$1 ~ /^443\/tcp/ && $0 ~ /Anywhere/ {found=1} END {exit !found}'; do
  ufw --force delete allow 443/tcp || break
  n=$((n + 1))
  [ "$n" -ge 4 ] && break
done

ufw deny 3000/tcp
ufw deny 5432/tcp
ufw --force enable

sh /home/pedro/Uaishop/scripts/firewall-docker.sh
cp /home/pedro/Uaishop/scripts/uaishop-docker-firewall.service /etc/systemd/system/uaishop-docker-firewall.service
systemctl daemon-reload
systemctl enable uaishop-docker-firewall.service
ufw status verbose
