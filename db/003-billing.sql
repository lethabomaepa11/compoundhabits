CREATE TABLE IF NOT EXISTS billing_accounts (
 user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
 customer_code text UNIQUE,
 subscription_code text UNIQUE,
 status text NOT NULL DEFAULT 'free',
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS billing_checkouts (
 reference text PRIMARY KEY,
 user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
 email text NOT NULL,
 plan_code text NOT NULL,
 checkout_url text,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS billing_checkouts_user ON billing_checkouts(user_id,created_at DESC);
CREATE TABLE IF NOT EXISTS billing_payments (
 reference text PRIMARY KEY,
 user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
 paid_at timestamptz NOT NULL,
 period_end timestamptz NOT NULL,
 voided boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS billing_payments_user ON billing_payments(user_id,period_end);
CREATE TABLE IF NOT EXISTS capture_usage (
 user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
 request_id uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,request_id)
);
