import { GrowthLogWorker } from './GrowthLogWorker.js';
import nodemailer, { type Transporter } from 'nodemailer';
import { getEmailMessageData, getChangeEmail } from '@growthlog/db/account';
import {
  verifyEmailMessage,
  changeEmailMessage,
  resetPasswordMessage,
} from '@growthlog/email';

import type { Logger } from 'pino';
import type { RedisClientType } from 'redis';
import type { PrismaClient } from '@growthlog/db';
import type { SMTPCredentials, EmailJobData } from '../types.js';

export class EmailWorker extends GrowthLogWorker {
  private readonly from: string;
  private readonly transporter: Transporter;
  private readonly WEB_ENDPOINT: string;

  constructor(
    log: Logger,
    db: PrismaClient,
    redis: RedisClientType,
    credentials: SMTPCredentials,
    WEB_ENDPOINT: string,
  ) {
    super('email', log, db, redis);
    this.from = credentials.from;
    this.WEB_ENDPOINT = WEB_ENDPOINT;

    this.transporter = nodemailer.createTransport({
      secure: credentials.secure,
      host: credentials.host,
      port: credentials.port,
      auth: {
        user: credentials.user,
        pass: credentials.pass,
      },
    });

    this.registry.set('send-verification-email', (data) => this.sendVerificationEmail(data as EmailJobData));
    this.registry.set('send-change-email', (data) => this.sendChangeEmail(data as EmailJobData));
    this.registry.set('send-reset-password', (data) => this.sendResetPassword(data as EmailJobData));
  }

  public async check() {
    try {
      await this.transporter.verify();
      this.log.info('SMTP server ready');
    } catch (error) {
      this.log.error(error, 'transporter verification failed');
    }
  }

  override async close(force?: boolean) {
    await super.close(force);
    this.transporter.close();
  }

  private async sendVerificationEmail({ userId, code }: EmailJobData) {
    const user = await getEmailMessageData(this.db, userId);

    const message = await verifyEmailMessage({
      name: user.forename,
      code,
      expiresIn: '10 minutes',
      url: `${this.WEB_ENDPOINT}/verify-email?code=${code}`,
    });

    await this.transporter.sendMail({
      from: this.from,
      to: user.email,
      ...message,
    });
  }

  private async sendChangeEmail({ userId, code }: EmailJobData) {
    const user = await getChangeEmail(this.db, userId);

    const message = await changeEmailMessage({
      oldEmail: user.oldEmail,
      newEmail: user.newEmail,
      expiresIn: '10 minutes',
      url: `${this.WEB_ENDPOINT}/change-email?code=${code}`,
    });

    await this.transporter.sendMail({
      from: this.from,
      to: user.newEmail,
      ...message,
    });
  }

  private async sendResetPassword({ userId, code }: EmailJobData) {
    const user = await getEmailMessageData(this.db, userId);

    const message = await resetPasswordMessage({
      name: user.forename,
      expiresIn: '10 minutes',
      url: `${this.WEB_ENDPOINT}/reset-password?code=${code}`,
    });

    await this.transporter.sendMail({
      from: this.from,
      to: user.email,
      ...message,
    });
  }
}
