--> Move stored Innopolis coordinates to the new city center (55.752637, 48.74415).
UPDATE "users" SET "location_lat" = 55.752637, "location_lng" = 48.74415
WHERE "location_lat" = 55.753686 AND "location_lng" = 48.743306;--> statement-breakpoint
UPDATE "users" SET "temporary_location_lat" = 55.752637, "temporary_location_lng" = 48.74415
WHERE "temporary_location_lat" = 55.753686 AND "temporary_location_lng" = 48.743306;--> statement-breakpoint
UPDATE "events" SET "location_lat" = 55.752637, "location_lng" = 48.74415
WHERE "location_lat" = 55.753686 AND "location_lng" = 48.743306;--> statement-breakpoint
UPDATE "followed_cities" SET "lat" = 55.752637, "lng" = 48.74415
WHERE "lat" = 55.753686 AND "lng" = 48.743306;--> statement-breakpoint
UPDATE "notifications" SET "city_lat" = 55.752637, "city_lng" = 48.74415
WHERE "city_lat" = 55.753686 AND "city_lng" = 48.743306;
