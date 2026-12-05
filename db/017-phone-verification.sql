ALTER TABLE "user"
	ADD COLUMN IF NOT EXISTS "phoneNumber" text UNIQUE,
	ADD COLUMN IF NOT EXISTS "phoneNumberVerified" boolean DEFAULT false;
