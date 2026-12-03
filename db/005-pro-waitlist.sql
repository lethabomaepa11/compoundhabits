CREATE TABLE IF NOT EXISTS pro_waitlist (
 user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
 monthly_price_cents integer NOT NULL DEFAULT 4900 CHECK (monthly_price_cents=4900),
 joined_at timestamptz NOT NULL DEFAULT now()
);
