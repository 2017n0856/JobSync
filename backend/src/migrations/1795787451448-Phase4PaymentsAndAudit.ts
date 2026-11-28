import { MigrationInterface, QueryRunner } from "typeorm";

export class Phase4PaymentsAndAudit1795787451448 implements MigrationInterface {
    name = 'Phase4PaymentsAndAudit1795787451448'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "audit_log" ("id" SERIAL NOT NULL, "user_id" integer, "action" character varying(10) NOT NULL, "entity" character varying(30) NOT NULL, "entity_id" character varying(50) NOT NULL, "changes" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_07fefa57f7f5ab8fc3f52b3ed0b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_2ad7930a7c2af80585c8c1b770" ON "audit_log" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_40c0e9a60edcd0f680b0e94b60" ON "audit_log" ("entity", "entity_id") `);
        await queryRunner.query(`CREATE TYPE "public"."payment_direction_enum" AS ENUM('in', 'out')`);
        await queryRunner.query(`CREATE TYPE "public"."payment_currency_enum" AS ENUM('USD', 'PKR', 'INR', 'AUD', 'CAD', 'GBP', 'EUR', 'KWD', 'AED', 'PLN')`);
        await queryRunner.query(`CREATE TABLE "payment" ("id" SERIAL NOT NULL, "task_id" integer NOT NULL, "direction" "public"."payment_direction_enum" NOT NULL, "amount" numeric(12,2) NOT NULL, "currency" "public"."payment_currency_enum" NOT NULL, "amount_pkr" numeric(12,2) NOT NULL, "paid_on" date NOT NULL, "method" character varying(50), "note" text, "created_by" integer, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_fcaec7df5adf9cac408c686b2ab" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_5862bc5872d42fcf4247519b6c" ON "payment" ("task_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_6fb5649a2d8036bd5814e76abc" ON "payment" ("direction") `);
        await queryRunner.query(`CREATE INDEX "IDX_3449c832778bf6960be74075b8" ON "payment" ("paid_on") `);
        await queryRunner.query(`ALTER TABLE "payment" ADD CONSTRAINT "FK_5862bc5872d42fcf4247519b6cd" FOREIGN KEY ("task_id") REFERENCES "task"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "payment" DROP CONSTRAINT "FK_5862bc5872d42fcf4247519b6cd"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_3449c832778bf6960be74075b8"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6fb5649a2d8036bd5814e76abc"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5862bc5872d42fcf4247519b6c"`);
        await queryRunner.query(`DROP TABLE "payment"`);
        await queryRunner.query(`DROP TYPE "public"."payment_currency_enum"`);
        await queryRunner.query(`DROP TYPE "public"."payment_direction_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_40c0e9a60edcd0f680b0e94b60"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2ad7930a7c2af80585c8c1b770"`);
        await queryRunner.query(`DROP TABLE "audit_log"`);
    }

}
