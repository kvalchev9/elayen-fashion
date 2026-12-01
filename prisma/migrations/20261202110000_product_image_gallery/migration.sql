ALTER TABLE "Product" ADD COLUMN "images" TEXT NOT NULL DEFAULT '[]';
UPDATE "Product" SET "images" = json_build_array("image")::text;
