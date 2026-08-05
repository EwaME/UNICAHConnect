INSERT INTO "storage"."buckets" ("id", "name", "public", "file_size_limit", "allowed_mime_types")
VALUES (
  'resource-files',
  'resource-files',
  true,
  20971520,
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png'
  ]
)
ON CONFLICT ("id") DO NOTHING;
--> statement-breakpoint
INSERT INTO "storage"."buckets" ("id", "name", "public", "file_size_limit", "allowed_mime_types")
VALUES (
  'event-images',
  'event-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT ("id") DO NOTHING;
--> statement-breakpoint
CREATE POLICY "resource_files_select_public" ON "storage"."objects" FOR SELECT USING (
  bucket_id = 'resource-files'
);
--> statement-breakpoint
CREATE POLICY "resource_files_insert_own_folder" ON "storage"."objects" FOR INSERT WITH CHECK (
  bucket_id = 'resource-files'
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
--> statement-breakpoint
CREATE POLICY "resource_files_delete_own_folder" ON "storage"."objects" FOR DELETE USING (
  bucket_id = 'resource-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
--> statement-breakpoint
CREATE POLICY "event_images_select_public" ON "storage"."objects" FOR SELECT USING (
  bucket_id = 'event-images'
);
--> statement-breakpoint
CREATE POLICY "event_images_insert_own_folder" ON "storage"."objects" FOR INSERT WITH CHECK (
  bucket_id = 'event-images'
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
--> statement-breakpoint
CREATE POLICY "event_images_delete_own_folder" ON "storage"."objects" FOR DELETE USING (
  bucket_id = 'event-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
