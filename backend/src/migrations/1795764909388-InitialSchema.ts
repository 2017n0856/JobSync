import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1795764909388 implements MigrationInterface {
    name = 'InitialSchema1795764909388'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."worker_country_enum" AS ENUM('United States', 'Pakistan', 'India', 'Australia', 'Canada', 'United Kingdom', 'Poland', 'Kuwait', 'Saudi Arabia', 'United Arab Emirates', 'Kenya', 'Qatar')`);
        await queryRunner.query(`CREATE TYPE "public"."worker_currency_enum" AS ENUM('USD', 'PKR', 'INR', 'AUD', 'CAD', 'GBP', 'EUR', 'KWD', 'AED', 'PLN')`);
        await queryRunner.query(`CREATE TABLE "worker" ("id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "country" "public"."worker_country_enum", "phone_number" character varying(20), "email" character varying(100), "currency" "public"."worker_currency_enum" DEFAULT 'PKR', "qualification" character varying(255), "domains" text array NOT NULL DEFAULT '{}', "specialties" text array NOT NULL DEFAULT '{}', "bank_details" text, "is_self" boolean NOT NULL DEFAULT false, "metadata" json, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_dc8175fa0e34ce7a39e4ec73b94" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_cf6ff49f77c39621f0cb441720" ON "worker" ("name") `);
        await queryRunner.query(`CREATE TABLE "user" ("id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "email" character varying(255), "phone_number" character varying(20), "username" character varying(50) NOT NULL, "password" character varying(255) NOT NULL, "role" character varying(20) NOT NULL DEFAULT 'viewer', "metadata" json, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_78a916df40e02a9deb1c4b75edb" UNIQUE ("username"), CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "institute" ("id" SERIAL NOT NULL, "name" character varying(255) NOT NULL, "country" character varying(30), "metadata" json, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_94af9a297299368d9fdbf6fcc76" UNIQUE ("name"), CONSTRAINT "PK_0805fd7b49c18ad55f0646dcbbb" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_94af9a297299368d9fdbf6fcc7" ON "institute" ("name") `);
        await queryRunner.query(`CREATE TYPE "public"."client_country_enum" AS ENUM('United States', 'Pakistan', 'India', 'Australia', 'Canada', 'United Kingdom', 'Poland', 'Kuwait', 'Saudi Arabia', 'United Arab Emirates', 'Kenya', 'Qatar')`);
        await queryRunner.query(`CREATE TYPE "public"."client_currency_enum" AS ENUM('USD', 'PKR', 'INR', 'AUD', 'CAD', 'GBP', 'EUR', 'KWD', 'AED', 'PLN')`);
        await queryRunner.query(`CREATE TABLE "client" ("id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "country" "public"."client_country_enum", "phone_number" character varying(20), "email" character varying(100), "currency" "public"."client_currency_enum" DEFAULT 'AUD', "institute_id" integer, "portal_username" text, "portal_password" text, "portal_url" character varying(255), "metadata" json, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_96da49381769303a6515a8785c7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_480f88a019346eae487a0cd7f0" ON "client" ("name") `);
        await queryRunner.query(`CREATE INDEX "IDX_27161fde522c7c507e1a26f9fb" ON "client" ("institute_id") `);
        await queryRunner.query(`CREATE TYPE "public"."task_task_type_enum" AS ENUM('Online Test', 'Quiz', 'Midterm Exam', 'Final Exam', 'Assignment', 'Individual Assignment', 'Group Assignment', 'Project', 'Slides', 'Assessment', 'Final Assignment', 'Tutorial', 'Practice', 'Homework', 'Test', 'Presentation', 'Script', 'Tutorial Assignment', 'Summary', 'Drawing', 'Coding', 'Design', 'Exam', 'Other')`);
        await queryRunner.query(`CREATE TYPE "public"."task_status_enum" AS ENUM('pending', 'assigned', 'in_progress', 'submitted', 'cancelled')`);
        await queryRunner.query(`CREATE TYPE "public"."task_currency_enum" AS ENUM('USD', 'PKR', 'INR', 'AUD', 'CAD', 'GBP', 'EUR', 'KWD', 'AED', 'PLN')`);
        await queryRunner.query(`CREATE TABLE "task" ("id" SERIAL NOT NULL, "name" character varying(255) NOT NULL, "description" text, "task_type" "public"."task_task_type_enum" NOT NULL DEFAULT 'Assignment', "status" "public"."task_status_enum" NOT NULL DEFAULT 'pending', "deadline_date" date, "deadline_time" TIME DEFAULT '23:59:00', "submitted_on_date" date, "amount" numeric(12,2) NOT NULL DEFAULT '0', "currency" "public"."task_currency_enum", "amount_pkr" numeric(12,2) NOT NULL DEFAULT '0', "worker_budget" numeric(12,2) NOT NULL DEFAULT '0', "client_paid" boolean NOT NULL DEFAULT false, "worker_paid" boolean NOT NULL DEFAULT false, "client_id" integer, "worker_id" integer, "metadata" json, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_fb213f79ee45060ba925ecd576e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_2fe7a278e6f08d2be55740a939" ON "task" ("status") `);
        await queryRunner.query(`CREATE INDEX "IDX_a722c782611bb44d3c44639f4c" ON "task" ("deadline_date") `);
        await queryRunner.query(`CREATE INDEX "IDX_0c0fe100387631a5695728e22b" ON "task" ("client_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_fa5a11eab0343317fc13a18fda" ON "task" ("worker_id") `);
        await queryRunner.query(`ALTER TABLE "client" ADD CONSTRAINT "FK_27161fde522c7c507e1a26f9fb0" FOREIGN KEY ("institute_id") REFERENCES "institute"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task" ADD CONSTRAINT "FK_0c0fe100387631a5695728e22ba" FOREIGN KEY ("client_id") REFERENCES "client"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task" ADD CONSTRAINT "FK_fa5a11eab0343317fc13a18fdaf" FOREIGN KEY ("worker_id") REFERENCES "worker"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "task" DROP CONSTRAINT "FK_fa5a11eab0343317fc13a18fdaf"`);
        await queryRunner.query(`ALTER TABLE "task" DROP CONSTRAINT "FK_0c0fe100387631a5695728e22ba"`);
        await queryRunner.query(`ALTER TABLE "client" DROP CONSTRAINT "FK_27161fde522c7c507e1a26f9fb0"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_fa5a11eab0343317fc13a18fda"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_0c0fe100387631a5695728e22b"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a722c782611bb44d3c44639f4c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2fe7a278e6f08d2be55740a939"`);
        await queryRunner.query(`DROP TABLE "task"`);
        await queryRunner.query(`DROP TYPE "public"."task_currency_enum"`);
        await queryRunner.query(`DROP TYPE "public"."task_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."task_task_type_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_27161fde522c7c507e1a26f9fb"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_480f88a019346eae487a0cd7f0"`);
        await queryRunner.query(`DROP TABLE "client"`);
        await queryRunner.query(`DROP TYPE "public"."client_currency_enum"`);
        await queryRunner.query(`DROP TYPE "public"."client_country_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_94af9a297299368d9fdbf6fcc7"`);
        await queryRunner.query(`DROP TABLE "institute"`);
        await queryRunner.query(`DROP TABLE "user"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_cf6ff49f77c39621f0cb441720"`);
        await queryRunner.query(`DROP TABLE "worker"`);
        await queryRunner.query(`DROP TYPE "public"."worker_currency_enum"`);
        await queryRunner.query(`DROP TYPE "public"."worker_country_enum"`);
    }

}
