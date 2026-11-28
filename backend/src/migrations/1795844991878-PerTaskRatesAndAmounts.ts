import { MigrationInterface, QueryRunner } from "typeorm";

export class PerTaskRatesAndAmounts1795844991878 implements MigrationInterface {
    name = 'PerTaskRatesAndAmounts1795844991878'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "task" ADD "exchange_rate" numeric(14,6)`);
        await queryRunner.query(`ALTER TABLE "task" ADD "received_amount" numeric(12,2) NOT NULL DEFAULT '0'`);
        await queryRunner.query(`CREATE TYPE "public"."task_worker_currency_enum" AS ENUM('USD', 'PKR', 'INR', 'AUD', 'CAD', 'GBP', 'EUR', 'KWD', 'AED', 'PLN')`);
        await queryRunner.query(`ALTER TABLE "task" ADD "worker_currency" "public"."task_worker_currency_enum"`);
        await queryRunner.query(`ALTER TABLE "task" ADD "worker_exchange_rate" numeric(14,6)`);
        await queryRunner.query(`ALTER TABLE "task" ADD "worker_budget_pkr" numeric(12,2) NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "task" ADD "worker_paid_amount" numeric(12,2) NOT NULL DEFAULT '0'`);

        // Backfill existing rows so nothing changes for them:
        // - client rate = stored PKR / amount (1 for PKR tasks)
        // - received = full amount if it was marked received
        // - worker budgets were already in PKR -> worker currency PKR, rate 1
        // - worker paid = full budget if it was marked paid
        await queryRunner.query(`
            UPDATE "task" SET
              "exchange_rate" = CASE
                  WHEN "currency" = 'PKR' THEN 1
                  WHEN "amount" > 0 AND "amount_pkr" > 0 THEN ROUND("amount_pkr" / "amount", 6)
                  ELSE NULL END,
              "received_amount" = CASE WHEN "client_paid" THEN "amount" ELSE 0 END,
              "worker_currency" = CASE WHEN "worker_id" IS NOT NULL THEN 'PKR'::"public"."task_worker_currency_enum" ELSE NULL END,
              "worker_exchange_rate" = CASE WHEN "worker_id" IS NOT NULL THEN 1 ELSE NULL END,
              "worker_budget_pkr" = "worker_budget",
              "worker_paid_amount" = CASE WHEN "worker_paid" THEN "worker_budget" ELSE 0 END
        `);
        // The rate card is no longer used.
        await queryRunner.query(`DELETE FROM "setting" WHERE "key" = 'rateCard'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Before this migration worker budgets were stored in PKR.
        await queryRunner.query(`UPDATE "task" SET "worker_budget" = "worker_budget_pkr" WHERE "worker_currency" IS DISTINCT FROM 'PKR'`);
        await queryRunner.query(`ALTER TABLE "task" DROP COLUMN "worker_paid_amount"`);
        await queryRunner.query(`ALTER TABLE "task" DROP COLUMN "worker_budget_pkr"`);
        await queryRunner.query(`ALTER TABLE "task" DROP COLUMN "worker_exchange_rate"`);
        await queryRunner.query(`ALTER TABLE "task" DROP COLUMN "worker_currency"`);
        await queryRunner.query(`DROP TYPE "public"."task_worker_currency_enum"`);
        await queryRunner.query(`ALTER TABLE "task" DROP COLUMN "received_amount"`);
        await queryRunner.query(`ALTER TABLE "task" DROP COLUMN "exchange_rate"`);
    }

}
