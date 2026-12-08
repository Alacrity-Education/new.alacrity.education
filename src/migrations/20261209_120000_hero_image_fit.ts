import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * High impact and slide heroes get an "Image Fit" select (`hero.imageFit`).
 *
 * No default: an empty value keeps each shape's existing fit (contain for a
 * circle, cover for a rectangle), so no hero changes until an editor picks a
 * value. That is also why it is a new column rather than a reuse of
 * `hero_media_fit`, which defaults to 'cover' and holds it on every row.
 *
 * The same three table families as 20260929_161156 (`hero_media_fit`): the live
 * pages, their versions, and the collection-templates copies. IF EXISTS on the
 * last so a database without the templates plugin's tables still migrates.
 */
const COLUMNS = [
  { table: 'pages', column: 'hero_image_fit', type: 'enum_pages_hero_image_fit' },
  {
    table: '_pages_v',
    column: 'version_hero_image_fit',
    type: 'enum__pages_v_version_hero_image_fit',
  },
  { table: 'pages_t', column: 'hero_image_fit', type: 'enum_pages_t_hero_image_fit' },
] as const

export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const { table, column, type } of COLUMNS) {
    await db.execute(
      sql.raw(`
        DO $$ BEGIN
          CREATE TYPE "public"."${type}" AS ENUM('cover', 'contain');
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
        ALTER TABLE IF EXISTS "${table}" ADD COLUMN IF NOT EXISTS "${column}" "public"."${type}";
      `),
    )
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const { table, column, type } of COLUMNS) {
    await db.execute(
      sql.raw(`
        ALTER TABLE IF EXISTS "${table}" DROP COLUMN IF EXISTS "${column}";
        DROP TYPE IF EXISTS "public"."${type}";
      `),
    )
  }
}
