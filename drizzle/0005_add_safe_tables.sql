CREATE TABLE "safe_tables" (
	"id" text PRIMARY KEY NOT NULL,
	"host_id" text NOT NULL,
	"restaurant_id" text NOT NULL,
	"order_id" text,
	"ordered_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "table_guests" (
	"id" text PRIMARY KEY NOT NULL,
	"table_id" text NOT NULL,
	"user_id" text,
	"name" text NOT NULL,
	"diet" "diet" NOT NULL,
	"allergens" text[] NOT NULL,
	"secret_hash" text,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "table_guests_secret_hash_unique" UNIQUE("secret_hash")
);
--> statement-breakpoint
CREATE TABLE "table_items" (
	"id" text PRIMARY KEY NOT NULL,
	"table_id" text NOT NULL,
	"dish_id" text NOT NULL,
	"added_by" text NOT NULL,
	"shared" boolean NOT NULL,
	"quantity" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "safe_tables" ADD CONSTRAINT "safe_tables_host_id_user_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "safe_tables" ADD CONSTRAINT "safe_tables_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "safe_tables" ADD CONSTRAINT "safe_tables_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "table_guests" ADD CONSTRAINT "table_guests_table_id_safe_tables_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."safe_tables"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "table_guests" ADD CONSTRAINT "table_guests_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "table_items" ADD CONSTRAINT "table_items_table_id_safe_tables_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."safe_tables"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "table_items" ADD CONSTRAINT "table_items_dish_id_dishes_id_fk" FOREIGN KEY ("dish_id") REFERENCES "public"."dishes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "table_items" ADD CONSTRAINT "table_items_added_by_table_guests_id_fk" FOREIGN KEY ("added_by") REFERENCES "public"."table_guests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "table_guests_table_id_idx" ON "table_guests" USING btree ("table_id");--> statement-breakpoint
CREATE INDEX "table_items_table_id_idx" ON "table_items" USING btree ("table_id");