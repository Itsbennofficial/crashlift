#!/usr/bin/env bash
set -euo pipefail

MODE="${1:---dry-run}"
if [[ "$MODE" != "--dry-run" && "$MODE" != "--apply" ]]; then
  echo "Usage: $0 [--dry-run|--apply]"
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${CRASHLIFT_ENV_FILE:-$HOME/.config/crashlift-app.env}"

if [[ -f "$ENV_FILE" ]]; then
  # shellcheck disable=SC1090
  source "$ENV_FILE"
fi

: "${DB_HOST:=127.0.0.1}"
: "${DB_PORT:=3306}"
: "${DB_USER:?DB_USER is required}"
: "${DB_PASSWORD:?DB_PASSWORD is required}"
: "${DB_NAME:?DB_NAME is required}"
: "${PROFIT_PROTECTION_RATIO:=0.24}"

echo "Mode: $MODE"
echo "Database: $DB_NAME @ $DB_HOST:$DB_PORT"

mysql_base=(
  --host="$DB_HOST"
  --port="$DB_PORT"
  --user="$DB_USER"
  --password="$DB_PASSWORD"
  "$DB_NAME"
)

echo "Preview:"
mysql -N "${mysql_base[@]}" <<'SQL'
SELECT
  ROUND(hs.bankroll,2) AS live_bankroll,
  ROUND(hs.total_wagered,2) AS live_total_wagered,
  ROUND(hs.total_payout,2) AS live_total_payout,
  ROUND(hs.total_profit,2) AS live_total_profit,
  ROUND(hs.profit_protection_peak,2) AS live_profit_protection_peak,
  ROUND(COALESCE(SUM(CASE
    WHEN b.status <> 'cancelled'
      THEN COALESCE(b.cash_amount_used, GREATEST(COALESCE(b.amount,0) - COALESCE(b.bonus_amount_used,0),0))
    ELSE 0 END),0),2) AS calc_cash_total_wagered,
  ROUND(COALESCE(SUM(CASE
    WHEN b.status = 'cashed'
      THEN CASE
        WHEN COALESCE(b.bonus_amount_used,0) > 0
          THEN GREATEST(COALESCE(b.payout,0) - COALESCE(b.bonus_amount_used,0),0)
        ELSE COALESCE(b.payout,0)
      END
    ELSE 0 END),0),2) AS calc_cash_total_payout,
  ROUND(
    GREATEST(
      (COALESCE(hs.total_wagered,0) - COALESCE(hs.total_payout,0))
      - (
        COALESCE(SUM(CASE
          WHEN b.status <> 'cancelled'
            THEN COALESCE(b.cash_amount_used, GREATEST(COALESCE(b.amount,0) - COALESCE(b.bonus_amount_used,0),0))
          ELSE 0 END),0)
        - COALESCE(SUM(CASE
          WHEN b.status = 'cashed'
            THEN CASE
              WHEN COALESCE(b.bonus_amount_used,0) > 0
                THEN GREATEST(COALESCE(b.payout,0) - COALESCE(b.bonus_amount_used,0),0)
              ELSE COALESCE(b.payout,0)
            END
          ELSE 0 END),0)
      ),
      0
    ),
    2
  ) AS bonus_profit_excess
FROM house_state hs
LEFT JOIN bets b ON 1=1
WHERE hs.id = 1;
SQL

if [[ "$MODE" == "--dry-run" ]]; then
  exit 0
fi

echo "Applying reconciliation..."
mysql -N "${mysql_base[@]}" <<SQL
START TRANSACTION;

SET @ratio := ${PROFIT_PROTECTION_RATIO};

SELECT
  ROUND(bankroll,2),
  ROUND(total_wagered,2),
  ROUND(total_payout,2),
  ROUND(total_profit,2)
INTO
  @live_bankroll,
  @live_wagered,
  @live_payout,
  @live_profit
FROM house_state
WHERE id = 1
FOR UPDATE;

SELECT
  ROUND(COALESCE(SUM(CASE
    WHEN status <> 'cancelled'
      THEN COALESCE(cash_amount_used, GREATEST(COALESCE(amount,0) - COALESCE(bonus_amount_used,0),0))
    ELSE 0 END),0),2),
  ROUND(COALESCE(SUM(CASE
    WHEN status = 'cashed'
      THEN CASE
        WHEN COALESCE(bonus_amount_used,0) > 0
          THEN GREATEST(COALESCE(payout,0) - COALESCE(bonus_amount_used,0),0)
        ELSE COALESCE(payout,0)
      END
    ELSE 0 END),0),2)
INTO
  @calc_wagered,
  @calc_payout
FROM bets;

SET @live_margin_profit := ROUND(@live_wagered - @live_payout, 2);
SET @calc_margin_profit := ROUND(@calc_wagered - @calc_payout, 2);
SET @bonus_profit_excess := ROUND(GREATEST(@live_margin_profit - @calc_margin_profit, 0), 2);
SET @profit_deduction := ROUND(LEAST(@live_profit, @bonus_profit_excess), 2);
SET @new_profit := ROUND(@live_profit - @profit_deduction, 2);
SET @new_bankroll := ROUND(GREATEST(0, @live_bankroll - @profit_deduction), 2);
SET @new_peak := ROUND(GREATEST(@new_profit, 0) * @ratio, 2);

UPDATE house_state
SET
  bankroll = @new_bankroll,
  total_wagered = @calc_wagered,
  total_payout = @calc_payout,
  total_profit = @new_profit,
  profit_protection_peak = @new_peak
WHERE id = 1;

INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
SELECT
  NULL,
  'house',
  'debit',
  @profit_deduction,
  @new_bankroll,
  'bonus_reconcile',
  CONCAT('bonus-reconcile-', UNIX_TIMESTAMP(NOW(3)) * 1000),
  CONCAT(
    'Bonus accounting reconciliation: deducted ',
    FORMAT(@profit_deduction, 2),
    ' from bankroll/profit; rewired totals to cash-only wagers/payouts'
  )
WHERE @profit_deduction > 0;

SELECT
  @live_bankroll AS previous_bankroll,
  @new_bankroll AS new_bankroll,
  @live_wagered AS previous_total_wagered,
  @calc_wagered AS new_total_wagered,
  @live_payout AS previous_total_payout,
  @calc_payout AS new_total_payout,
  @live_profit AS previous_total_profit,
  @new_profit AS new_total_profit,
  @bonus_profit_excess AS bonus_profit_excess,
  @profit_deduction AS applied_profit_deduction,
  @new_peak AS new_profit_protection_peak;

COMMIT;
SQL

echo "Reconciliation applied."
