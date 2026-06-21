# CrashLift

CrashLift is a provably fair crash gaming platform with a production backend, admin control desk, investor portal, wallet ledger, deposit and withdrawal queues, referral rewards, and Android/mobile deployment support.

## What is included

- Live crash game with dual bet entries and auto cashout
- User wallet, bonuses, referral flows, and transaction history
- Admin desk for risk, deposits, withdrawals, broadcasts, and operational controls
- Investor portal for ownership, shares, payouts, and account management
- Mobile web bundle and Android packaging support
- Server-side security controls, rate limits, and reconciliation scripts

## Repository layout

- `index.html`, `styles.css`, `script.js`: public game experience
- `admin.html`, `admin.js`, `admin-users.html`, `admin-users.js`, `admin-queue.html`, `admin-queue.js`: admin tools
- `investors.html`, `investors.css`, `investors.js`: investor portal
- `server.js`: backend API and server-side business logic
- `mobile-web/`: generated mobile bundle
- `android/`: Capacitor Android project
- `assets/`: static assets and icons
- `ops/`: deployment and systemd support files
- `scripts/`: maintenance and reconciliation helpers

## Local setup

1. Install dependencies:

```bash
npm ci
```

2. Create a local environment file:

```bash
cp .env.production.example .env
```

3. Fill in the required values in `.env`.

4. Start the app:

```bash
npm start
```

## Security notes

- Do not commit `.env` or any secret material.
- Use strong values for `JWT_SECRET`, admin credentials, payment keys, and SMS credentials.
- Keep admin paths and queue tools restricted to trusted operators.
- Review `ops/` and `scripts/` before running maintenance commands on production data.

## Deployment

See `DEPLOY_LIVE.md` for the VPS, HTTPS, and service setup guide.

## License

Internal project. No public license is declared.
