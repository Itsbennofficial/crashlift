# Go-Live Plan (VPS + DuckDNS + Caddy + systemd)

This setup gives you:
- public game at `https://DOMAIN`
- private admin at `https://admin.DOMAIN` (locked to your IP)

Set `ADMIN_IP_ALLOWLIST` to your own public IP or CIDR before going live.

## 1. Recommended hosting/domain
- VPS: Hetzner CX22, DigitalOcean Basic, or Contabo VPS S
- Domain: DuckDNS subdomain (fastest free option)

## 2. On your VPS (Ubuntu 22.04+)

### Install packages
```bash
sudo apt update
sudo apt install -y curl git ufw mysql-server caddy
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

### Clone app
```bash
sudo mkdir -p /opt/crashlift
sudo chown -R $USER:$USER /opt/crashlift
git clone <your-repo-url> /opt/crashlift
cd /opt/crashlift
npm ci --omit=dev
```

## 3. Configure MySQL
```bash
sudo mysql -e "CREATE DATABASE IF NOT EXISTS aviator_db;"
sudo mysql -e "CREATE USER IF NOT EXISTS 'aviator_app'@'localhost' IDENTIFIED BY 'CHANGE_ME_DB_PASSWORD';"
sudo mysql -e "GRANT ALL PRIVILEGES ON aviator_db.* TO 'aviator_app'@'localhost'; FLUSH PRIVILEGES;"
```

## 4. App environment
```bash
sudo cp .env.production.example /etc/crashlift.env
# edit and set strong secrets/passwords
sudo nano /etc/crashlift.env
```

Minimum fields to change:
- `JWT_SECRET`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`
- `DB_PASSWORD`
- `ADMIN_IP_ALLOWLIST` (keep as your IP or CIDR)
- `INTASEND_PUBLISHABLE_KEY`
- `INTASEND_SECRET_KEY`
- `INTASEND_WALLET_ID`

## 5. systemd service
```bash
sudo cp ops/systemd/crashlift.service /etc/systemd/system/crashlift.service
sudo systemctl daemon-reload
sudo systemctl enable --now crashlift
sudo systemctl status crashlift --no-pager
```

## 6. DuckDNS
1. Create a DuckDNS account and subdomain (example: `yourgame.duckdns.org`)
2. Point your domain to VPS public IP in DuckDNS panel
3. Wait for DNS to propagate

## 7. Caddy reverse proxy + HTTPS
```bash
sudo cp ops/caddy/Caddyfile.example /etc/caddy/Caddyfile
sudo nano /etc/caddy/Caddyfile
```

In Caddyfile:
- replace `DOMAIN` with your real domain
- keep your admin IP in `remote_ip`

Then apply:
```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
sudo systemctl status caddy --no-pager
```

## 8. Firewall
```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw deny 8080/tcp
sudo ufw deny 8081/tcp
sudo ufw enable
sudo ufw status
```

## 9. Verify
- Public app: `https://DOMAIN`
- Admin: `https://admin.DOMAIN`
- Admin from non-allowed IP should return `403`
- App service logs:
```bash
sudo journalctl -u crashlift -f
```

## 10. M-Pesa later
Once till/shortcode is ready, we wire:
- STK Push deposit initiation
- callback confirmation
- B2C withdraw queue + callback settlement
- transaction idempotency + reconciliation
