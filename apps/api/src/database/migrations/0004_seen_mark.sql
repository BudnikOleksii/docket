CREATE TABLE "seen_mark" (
	"owner" text NOT NULL,
	"name" text NOT NULL,
	"number" integer NOT NULL,
	"item_key" text NOT NULL,
	"marked_at" timestamp with time zone NOT NULL,
	CONSTRAINT "seen_mark_owner_name_number_item_key_pk" PRIMARY KEY("owner","name","number","item_key")
);
