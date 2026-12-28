CREATE TABLE "repository_import" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"imported_at" timestamp with time zone NOT NULL,
	CONSTRAINT "repository_import_one_row" CHECK ("repository_import"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "repository" ADD COLUMN "listed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "repository" ADD COLUMN "github_id" bigint;--> statement-breakpoint
CREATE UNIQUE INDEX "repository_listed_name_index" ON "repository" USING btree (lower("owner"),lower("name")) WHERE "repository"."listed_at" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "repository_listed_github_id_index" ON "repository" USING btree ("github_id") WHERE "repository"."listed_at" is not null;