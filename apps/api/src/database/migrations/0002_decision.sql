CREATE TABLE "decision" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "decision_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"kind" text NOT NULL,
	"owner" text NOT NULL,
	"name" text NOT NULL,
	"number" integer NOT NULL,
	"head_sha" text NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"result" text NOT NULL
);
