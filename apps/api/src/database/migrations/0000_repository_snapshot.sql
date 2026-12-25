CREATE TABLE "item_snapshot" (
	"repository_id" integer NOT NULL,
	"number" integer NOT NULL,
	"head_sha" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"merged_at" timestamp with time zone NOT NULL,
	"read_at" timestamp with time zone NOT NULL,
	"answers" jsonb NOT NULL,
	CONSTRAINT "item_snapshot_repository_id_number_pk" PRIMARY KEY("repository_id","number")
);
--> statement-breakpoint
CREATE TABLE "repository" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "repository_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"owner" text NOT NULL,
	"name" text NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	"answers" jsonb,
	"read_at" timestamp with time zone,
	"failure_code" text,
	"failed_since" timestamp with time zone,
	"limit_ends_at" timestamp with time zone,
	CONSTRAINT "repository_owner_name_unique" UNIQUE("owner","name")
);
--> statement-breakpoint
ALTER TABLE "item_snapshot" ADD CONSTRAINT "item_snapshot_repository_id_repository_id_fk" FOREIGN KEY ("repository_id") REFERENCES "public"."repository"("id") ON DELETE cascade ON UPDATE no action;