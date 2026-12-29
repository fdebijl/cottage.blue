CREATE TABLE "cottages" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_key_hash" text NOT NULL,
	"room" jsonb NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"writer" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
