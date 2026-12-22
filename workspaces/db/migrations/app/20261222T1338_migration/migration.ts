#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/23b56c6d95e32c042015ed906d290effd9d04f66b0721640c854afc915129551/contract';
import startContract from '../../snapshots/23b56c6d95e32c042015ed906d290effd9d04f66b0721640c854afc915129551/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/4d2320e4de2ed6e091d63851df9f29024200e77710cea1aeba15246ba0f7d527/contract';
import endContract from '../../snapshots/4d2320e4de2ed6e091d63851df9f29024200e77710cea1aeba15246ba0f7d527/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      ...this.renameTable({
        schema: 'public',
        table: 'EmailVerificationCode',
        to: 'EmailVerification',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'EmailVerification',
        constraint: 'EmailVerificationCode_userId_key',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'EmailVerification',
        constraint: 'EmailVerificationCode_pkey',
        kind: 'primaryKey',
      }),
      this.dropColumn({ schema: 'public', table: 'EmailVerification', column: 'id' }),
      this.createTable({
        schema: 'public',
        table: 'PasswordReset',
        columns: [
          col('expiresAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('hash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['userId'])],
      }),
      this.setNotNull({ schema: 'public', table: 'EmailVerification', column: 'expiresAt' }),
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'EmailVerification',
        column: 'email',
        type: 'text',
        temporaryDefault: sql`''`,
      }),
      this.addPrimaryKey({
        schema: 'public',
        table: 'EmailVerification',
        constraint: 'EmailVerification_pkey',
        columns: ['userId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'PasswordReset',
        constraint: 'PasswordReset_hash_key',
        columns: ['hash'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PasswordReset',
        foreignKey: {
          name: 'PasswordReset_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
