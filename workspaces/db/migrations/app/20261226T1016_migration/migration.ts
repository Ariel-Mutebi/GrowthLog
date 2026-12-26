#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/23b56c6d95e32c042015ed906d290effd9d04f66b0721640c854afc915129551/contract';
import startContract from '../../snapshots/23b56c6d95e32c042015ed906d290effd9d04f66b0721640c854afc915129551/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/47b15150c5349b9852b681845c3a0480ffa79776fe1aeab5f4dba86b8463a87c/contract';
import endContract from '../../snapshots/47b15150c5349b9852b681845c3a0480ffa79776fe1aeab5f4dba86b8463a87c/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createExtension({ schema: 'public', extension: 'pg_trgm' }),
      this.dropTable({ schema: 'public', table: 'EmailVerificationCode' }),
      this.dropCheckConstraint({
        schema: 'public',
        table: 'PostEmbedding',
        constraint: 'PostEmbedding_status_check_ddb768a9',
      }),
      this.dropColumn({ schema: 'public', table: 'PostEmbedding', column: 'status' }),
      this.createTable({
        schema: 'public',
        table: 'EmailVerification',
        columns: [
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('expiresAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('hash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['userId'])],
      }),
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
      this.createTable({
        schema: 'public',
        table: 'PostImage',
        columns: [
          col('imageId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('postId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['imageId'])],
      }),
      this.dropNotNull({ schema: 'public', table: 'Draft', column: 'title' }),
      this.setNotNull({ schema: 'public', table: 'PostEmbedding', column: 'embedding' }),
      this.setNotNull({ schema: 'public', table: 'PostEmbedding', column: 'indexedAt' }),
      this.setNotNull({ schema: 'public', table: 'PostEmbedding', column: 'modelVersion' }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'Post',
        column: 'authorId',
        type: 'text',
      }),
      this.addUnique({
        schema: 'public',
        table: 'Image',
        constraint: 'Image_key_key',
        columns: ['key'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Post',
        index: 'Post_authorId_idx_e47547ed',
        columns: ['authorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PostImage',
        index: 'PostImage_postId_idx_a7a72715',
        columns: ['postId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'User',
        index: 'user_bio_trgm_88f7443b',
        expression: sql`"bio" gin_trgm_ops`,
        extras: { type: 'gin' },
      }),
      this.createIndex({
        schema: 'public',
        table: 'User',
        index: 'user_forename_trgm_b45e35a5',
        expression: sql`"forename" gin_trgm_ops`,
        extras: { type: 'gin' },
      }),
      this.createIndex({
        schema: 'public',
        table: 'User',
        index: 'user_surname_trgm_8d8d1804',
        expression: sql`"surname" gin_trgm_ops`,
        extras: { type: 'gin' },
      }),
      this.createIndex({
        schema: 'public',
        table: 'User',
        index: 'user_username_trgm_6216685c',
        expression: sql`"username" gin_trgm_ops`,
        extras: { type: 'gin' },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'EmailVerification',
        foreignKey: {
          name: 'EmailVerification_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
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
      this.addForeignKey({
        schema: 'public',
        table: 'Post',
        foreignKey: {
          name: 'Post_authorId_fkey',
          columns: ['authorId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PostImage',
        foreignKey: {
          name: 'PostImage_postId_fkey',
          columns: ['postId'],
          references: { schema: 'public', table: 'Post', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PostImage',
        foreignKey: {
          name: 'PostImage_imageId_fkey',
          columns: ['imageId'],
          references: { schema: 'public', table: 'Image', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
