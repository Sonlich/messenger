import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddLastRead1797730000000 implements MigrationInterface {
  name = 'AddLastRead1797730000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "conversations" ADD "user_a_last_read_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "conversations" ADD "user_b_last_read_at" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "conversations" DROP COLUMN "user_b_last_read_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "conversations" DROP COLUMN "user_a_last_read_at"`,
    );
  }
}
