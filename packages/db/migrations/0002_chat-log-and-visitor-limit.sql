CREATE TABLE "chat_messages" (
	"id" uuid PRIMARY KEY NOT NULL,
	"cottage_id" text NOT NULL,
	"visitor" text NOT NULL,
	"role" text NOT NULL,
	"name" text NOT NULL,
	"text" text NOT NULL,
	"said_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cottages" ADD COLUMN "visitor_limit" integer DEFAULT 10 NOT NULL;--> statement-breakpoint
CREATE INDEX "chat_messages_cottage_id_said_at_index" ON "chat_messages" USING btree ("cottage_id","said_at");--> statement-breakpoint
CREATE INDEX "chat_messages_said_at_index" ON "chat_messages" USING btree ("said_at");