CREATE TABLE "package_feature" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"feature_name" text NOT NULL,
	"feature_desciption" jsonb NOT NULL,
	"package_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "packages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"package_key" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "whitelisted_packages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"category_id" numeric NOT NULL,
	"whitelist_inactive" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "package_feature" ADD CONSTRAINT "package_feature_package_id_packages_id_fkey" FOREIGN KEY ("package_id") REFERENCES "packages"("id");