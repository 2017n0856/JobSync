import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phase 3:
 * - `setting` key/value table, seeded from the Excel VALIDATIONS sheet
 *   (task types + College/University rate card). Exchange rates start empty
 *   (except PKR = 1) and are filled in on the Settings page.
 * - task.task_type: fixed enum -> varchar, converted in place (keeps existing values),
 *   so task types can be edited in Settings.
 */
const TASK_TYPES = [
  'Online Test', 'Quiz', 'Midterm Exam', 'Final Exam', 'Assignment', 'Individual Assignment',
  'Group Assignment', 'Project', 'Slides', 'Assessment', 'Final Assignment', 'Tutorial',
  'Practice', 'Homework', 'Test', 'Presentation', 'Script', 'Tutorial Assignment', 'Summary',
  'Drawing', 'Coding', 'Design', 'Exam', 'Other',
];

// VALIDATIONS sheet, columns C (currency), F (College), G (University). "KD" = KWD.
const RATE_CARD = {
  PKR: { college: 2500, university: 3500 },
  AUD: { college: 30, university: 50 },
  USD: { college: 20, university: 30 },
  KWD: { college: 6, university: 8 },
  GBP: { college: 15, university: 20 },
};

export class Phase3SettingsAndTaskTypes1795785792694 implements MigrationInterface {
  name = 'Phase3SettingsAndTaskTypes1795785792694';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "setting" ("key" character varying(50) NOT NULL, "value" jsonb NOT NULL, "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_1c4c95d773004250c157a744d6e" PRIMARY KEY ("key"))`,
    );
    await queryRunner.query(
      `INSERT INTO "setting" ("key", "value") VALUES ($1, $2), ($3, $4), ($5, $6) ON CONFLICT ("key") DO NOTHING`,
      [
        'taskTypes', JSON.stringify(TASK_TYPES),
        'rateCard', JSON.stringify(RATE_CARD),
        'exchangeRates', JSON.stringify({ PKR: 1 }),
      ],
    );

    // enum -> varchar without losing data
    await queryRunner.query(`ALTER TABLE "task" ALTER COLUMN "task_type" DROP DEFAULT`);
    await queryRunner.query(
      `ALTER TABLE "task" ALTER COLUMN "task_type" TYPE character varying(50) USING "task_type"::text`,
    );
    await queryRunner.query(`ALTER TABLE "task" ALTER COLUMN "task_type" SET DEFAULT 'Assignment'`);
    await queryRunner.query(`DROP TYPE "public"."task_task_type_enum"`);
    await queryRunner.query(`CREATE INDEX "IDX_4bec8d4c2bb9e78f4eadc80830" ON "task" ("task_type") `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_4bec8d4c2bb9e78f4eadc80830"`);
    await queryRunner.query(
      `CREATE TYPE "public"."task_task_type_enum" AS ENUM(${TASK_TYPES.map((t) => `'${t}'`).join(', ')})`,
    );
    // Types added later in Settings don't exist in the enum: map them to 'Other'.
    await queryRunner.query(`ALTER TABLE "task" ALTER COLUMN "task_type" DROP DEFAULT`);
    await queryRunner.query(
      `UPDATE "task" SET "task_type" = 'Other' WHERE "task_type" NOT IN (${TASK_TYPES.map((_, i) => `$${i + 1}`).join(', ')})`,
      TASK_TYPES,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ALTER COLUMN "task_type" TYPE "public"."task_task_type_enum" USING "task_type"::"public"."task_task_type_enum"`,
    );
    await queryRunner.query(`ALTER TABLE "task" ALTER COLUMN "task_type" SET DEFAULT 'Assignment'`);
    await queryRunner.query(`DROP TABLE "setting"`);
  }
}
