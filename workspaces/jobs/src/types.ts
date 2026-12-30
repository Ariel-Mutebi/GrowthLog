export interface EmailJobData {
  userId: string;
  code: string;
}

export interface Emailer {
  sendVerificationEmail(data: EmailJobData): Promise<void>;
  sendChangeEmail(data: EmailJobData): Promise<void>;
  sendResetPassword(data: EmailJobData): Promise<void>;
}

export interface Config {
  NODE_ENV: 'development' | 'test' | 'production';
  REDIS_URL: string;
  DATABASE_URL: string;
  WEB_ENDPOINT: string;
  SMTP_HOST: string;
  SMTP_PORT: number;
  SMTP_USER: string;
  SMTP_PASS: string;
  FROM_EMAIL: string;
  STORAGE_ENDPOINT: string;
  STORAGE_REGION: string;
  STORAGE_ACCESS_KEY_ID: string;
  STORAGE_SECRET_ACCESS_KEY: string;
  PUBLIC_IMAGE_BUCKET: string;
}

export interface SMTPCredentials {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  secure: boolean;
};

export interface PurgeUnusedImagesJobData {
  postId: string;
  draftId: string;
}

export interface Cleaner {
  purgeUnusedImages(data: PurgeUnusedImagesJobData): Promise<void>;
}

export interface EmbeddingJobData {
  postId: string;
  title: string;
  hook: string;
  text: string;
}

export interface Embedder {
  embed(data: EmbeddingJobData): Promise<void>;
}
