CREATE TABLE "plan_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"unitid" integer,
	"title" text NOT NULL,
	"due_date" date,
	"status" text DEFAULT 'todo' NOT NULL,
	"source" text NOT NULL,
	"edited_by_user" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "task_status" CHECK ("plan_tasks"."status" in ('todo','doing','done')),
	CONSTRAINT "task_source" CHECK ("plan_tasks"."source" in ('engine_suggested','user_created'))
);
--> statement-breakpoint
CREATE TABLE "saved_schools" (
	"user_id" uuid NOT NULL,
	"unitid" integer NOT NULL,
	"status" text DEFAULT 'considering' NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "saved_schools_user_id_unitid_pk" PRIMARY KEY("user_id","unitid"),
	CONSTRAINT "saved_status" CHECK ("saved_schools"."status" in ('considering','applying','submitted'))
);
--> statement-breakpoint
CREATE TABLE "school_facts" (
	"unitid" integer PRIMARY KEY NOT NULL,
	"total_cost_usd" numeric,
	"international_aid_average_usd" numeric,
	"international_aid_recipient_count" integer,
	"ielts_minimum" numeric,
	"ielts_recommended" numeric,
	"sat_low" integer,
	"sat_high" integer,
	"sat_ebrw_low" integer,
	"sat_ebrw_high" integer,
	"sat_math_low" integer,
	"sat_math_high" integer,
	"act_low" integer,
	"act_high" integer,
	"acceptance_rate" numeric,
	"gpa_average" numeric,
	"gpa_scale" text,
	"application_deadline" date,
	"financial_aid_deadline" date,
	"scholarship_deadline" date,
	"facts_detail" jsonb DEFAULT '{}'::jsonb NOT NULL,
	CONSTRAINT "acceptance_range" CHECK ("school_facts"."acceptance_rate" between 0 and 100),
	CONSTRAINT "ielts_min_range" CHECK ("school_facts"."ielts_minimum" between 0 and 9),
	CONSTRAINT "ielts_rec_range" CHECK ("school_facts"."ielts_recommended" between 0 and 9),
	CONSTRAINT "gpa_scale_values" CHECK ("school_facts"."gpa_scale" in ('4.0','weighted','100-point','not_published'))
);
--> statement-breakpoint
CREATE TABLE "schools" (
	"unitid" integer PRIMARY KEY NOT NULL,
	"school_name" text NOT NULL,
	"institution_type" text,
	"state" text,
	"ranking_rank" integer,
	"ranking_list_position" integer
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"grade" integer,
	"gpa" numeric,
	"ielts" numeric,
	"sat_total" integer,
	"sat_ebrw" integer,
	"sat_math" integer,
	"act" integer,
	"budget_usd_per_year" numeric,
	"needs_aid" boolean,
	"target_term" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "plan_tasks" ADD CONSTRAINT "plan_tasks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_tasks" ADD CONSTRAINT "plan_tasks_unitid_schools_unitid_fk" FOREIGN KEY ("unitid") REFERENCES "public"."schools"("unitid") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_schools" ADD CONSTRAINT "saved_schools_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_schools" ADD CONSTRAINT "saved_schools_unitid_schools_unitid_fk" FOREIGN KEY ("unitid") REFERENCES "public"."schools"("unitid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "school_facts" ADD CONSTRAINT "school_facts_unitid_schools_unitid_fk" FOREIGN KEY ("unitid") REFERENCES "public"."schools"("unitid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "school_facts_cost_idx" ON "school_facts" USING btree ("total_cost_usd");--> statement-breakpoint
CREATE INDEX "school_facts_acceptance_idx" ON "school_facts" USING btree ("acceptance_rate");--> statement-breakpoint
CREATE INDEX "school_facts_deadline_idx" ON "school_facts" USING btree ("application_deadline");