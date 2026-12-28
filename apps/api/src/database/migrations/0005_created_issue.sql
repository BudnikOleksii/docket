CREATE TABLE "created_issue" (
	"owner" text NOT NULL,
	"name" text NOT NULL,
	"number" integer NOT NULL,
	"item_key" text NOT NULL,
	"issue_number" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "created_issue_owner_name_number_item_key_pk" PRIMARY KEY("owner","name","number","item_key")
);
