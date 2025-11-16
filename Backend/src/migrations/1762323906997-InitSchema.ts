import { MigrationInterface, QueryRunner } from "typeorm";

export class InitSchema1762323906997 implements MigrationInterface {
    name = 'InitSchema1762323906997'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "refund" ("id" SERIAL NOT NULL, "amount" character varying NOT NULL, "txHash" character varying, "logIndex" integer, "refundedAt" TIMESTAMP NOT NULL DEFAULT now(), "userId" integer, "poolId" integer, "walletId" integer, CONSTRAINT "PK_f1cefa2e60d99b206c46c1116e5" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "wallet" ("id" SERIAL NOT NULL, "address" character varying NOT NULL, "nickname" character varying, "isPrimary" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "userId" integer, CONSTRAINT "UQ_1dcc9f5fd49e3dc52c6d2393c53" UNIQUE ("address"), CONSTRAINT "PK_bec464dd8d54c39c54fd32e2334" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_1dcc9f5fd49e3dc52c6d2393c5" ON "wallet" ("address") `);
        await queryRunner.query(`CREATE TABLE "investment" ("id" SERIAL NOT NULL, "amount" character varying NOT NULL, "investorAddress" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "logIndex" integer, "txHash" character varying, "refundedAt" TIMESTAMP, "poolId" integer, "investorWalletId" integer, "investorId" integer, CONSTRAINT "PK_ad085a94bd56e031136925f681b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "pool" ("id" SERIAL NOT NULL, "goal" character varying NOT NULL, "deadline" TIMESTAMP NOT NULL, "contractPoolId" integer NOT NULL, "isClosed" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "creatorId" integer, "creatorWalletId" integer, CONSTRAINT "UQ_9321a48c18394aadf22daf731ff" UNIQUE ("contractPoolId"), CONSTRAINT "PK_db1bfe411e1516c01120b85f8fe" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "user" ("id" SERIAL NOT NULL, "cognitoId" character varying, "email" character varying, "isAdmin" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_01b0f80432b0f90776a2fcc2142" UNIQUE ("cognitoId"), CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "chain_cursor" ("id" SERIAL NOT NULL, "key" character varying NOT NULL, "block" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_2015c05069efa2b628c75736d1e" UNIQUE ("key"), CONSTRAINT "PK_c0913a9c70b0e2e68533392915b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "refund" ADD CONSTRAINT "FK_052bf83187cb80bdb003f2650ee" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "refund" ADD CONSTRAINT "FK_3b39709f2ced1c775fdf120bfd9" FOREIGN KEY ("poolId") REFERENCES "pool"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "refund" ADD CONSTRAINT "FK_df9b1a14439f52bc642c86f058a" FOREIGN KEY ("walletId") REFERENCES "wallet"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wallet" ADD CONSTRAINT "FK_35472b1fe48b6330cd349709564" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "investment" ADD CONSTRAINT "FK_b6cb8ec4692f3c855968f423d19" FOREIGN KEY ("poolId") REFERENCES "pool"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "investment" ADD CONSTRAINT "FK_c6f544bc0e32020aa10c6fe08a6" FOREIGN KEY ("investorWalletId") REFERENCES "wallet"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "investment" ADD CONSTRAINT "FK_5ba755def7b1652c6033f309834" FOREIGN KEY ("investorId") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "pool" ADD CONSTRAINT "FK_fc305339289660189cbf6a514d5" FOREIGN KEY ("creatorId") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "pool" ADD CONSTRAINT "FK_fd56ba35744b75723caa9ce0576" FOREIGN KEY ("creatorWalletId") REFERENCES "wallet"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pool" DROP CONSTRAINT "FK_fd56ba35744b75723caa9ce0576"`);
        await queryRunner.query(`ALTER TABLE "pool" DROP CONSTRAINT "FK_fc305339289660189cbf6a514d5"`);
        await queryRunner.query(`ALTER TABLE "investment" DROP CONSTRAINT "FK_5ba755def7b1652c6033f309834"`);
        await queryRunner.query(`ALTER TABLE "investment" DROP CONSTRAINT "FK_c6f544bc0e32020aa10c6fe08a6"`);
        await queryRunner.query(`ALTER TABLE "investment" DROP CONSTRAINT "FK_b6cb8ec4692f3c855968f423d19"`);
        await queryRunner.query(`ALTER TABLE "wallet" DROP CONSTRAINT "FK_35472b1fe48b6330cd349709564"`);
        await queryRunner.query(`ALTER TABLE "refund" DROP CONSTRAINT "FK_df9b1a14439f52bc642c86f058a"`);
        await queryRunner.query(`ALTER TABLE "refund" DROP CONSTRAINT "FK_3b39709f2ced1c775fdf120bfd9"`);
        await queryRunner.query(`ALTER TABLE "refund" DROP CONSTRAINT "FK_052bf83187cb80bdb003f2650ee"`);
        await queryRunner.query(`DROP TABLE "chain_cursor"`);
        await queryRunner.query(`DROP TABLE "user"`);
        await queryRunner.query(`DROP TABLE "pool"`);
        await queryRunner.query(`DROP TABLE "investment"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1dcc9f5fd49e3dc52c6d2393c5"`);
        await queryRunner.query(`DROP TABLE "wallet"`);
        await queryRunner.query(`DROP TABLE "refund"`);
    }

}
