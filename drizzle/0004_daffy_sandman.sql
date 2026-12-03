ALTER TABLE "cases" ADD COLUMN "product_specs" text;--> statement-breakpoint
ALTER TABLE "cases" ADD COLUMN "end_use" text;--> statement-breakpoint
ALTER TABLE "cases" ADD COLUMN "transaction_route" text;--> statement-breakpoint
ALTER TABLE "risk_assessments" ADD COLUMN "compliance_assessment" jsonb;