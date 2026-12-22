#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/0981e7a7593e8930df7a726cb1ca5bdef8e9329b27a527ca57e32182e9e39ea4/contract';
import endContract from '../../snapshots/0981e7a7593e8930df7a726cb1ca5bdef8e9329b27a527ca57e32182e9e39ea4/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/23b56c6d95e32c042015ed906d290effd9d04f66b0721640c854afc915129551/contract';
import startContract from '../../snapshots/23b56c6d95e32c042015ed906d290effd9d04f66b0721640c854afc915129551/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'EmailVerificationCode',
        constraint: 'EmailVerificationCode_userId_key',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'EmailVerificationCode',
        constraint: 'EmailVerificationCode_pkey',
        kind: 'primaryKey',
      }),
      this.dropColumn({ schema: 'public', table: 'EmailVerificationCode', column: 'id' }),
      this.setNotNull({ schema: 'public', table: 'EmailVerificationCode', column: 'expiresAt' }),
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'EmailVerificationCode',
        column: 'email',
        type: 'text',
        temporaryDefault: sql`''`,
      }),
      this.addPrimaryKey({
        schema: 'public',
        table: 'EmailVerificationCode',
        constraint: 'EmailVerificationCode_pkey',
        columns: ['userId'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
