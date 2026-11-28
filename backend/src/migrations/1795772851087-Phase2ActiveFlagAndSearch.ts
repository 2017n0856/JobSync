import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phase 2:
 * - is_active (archive) flag on client and worker
 * - pg_trgm GIN indexes so "name contains" searches (ILIKE '%x%') stay fast
 *   on task, client and worker names. Declared on the entities with
 *   synchronize: false so migration:generate leaves them alone.
 */
export class Phase2ActiveFlagAndSearch1795772851087 implements MigrationInterface {
  name = 'Phase2ActiveFlagAndSearch1795772851087';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "worker" ADD "is_active" boolean NOT NULL DEFAULT true`);
    await queryRunner.query(`ALTER TABLE "client" ADD "is_active" boolean NOT NULL DEFAULT true`);

    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_task_name_trgm" ON "task" USING GIN ("name" gin_trgm_ops)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_client_name_trgm" ON "client" USING GIN ("name" gin_trgm_ops)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_worker_name_trgm" ON "worker" USING GIN ("name" gin_trgm_ops)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_worker_name_trgm"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_client_name_trgm"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_task_name_trgm"`);
    // pg_trgm extension is left installed (other code may use it).
    await queryRunner.query(`ALTER TABLE "client" DROP COLUMN "is_active"`);
    await queryRunner.query(`ALTER TABLE "worker" DROP COLUMN "is_active"`);
  }
}
