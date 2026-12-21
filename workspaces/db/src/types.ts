export interface PrismaError extends Error {
  readonly code: `${string}.${string}`;
  readonly why?: string;
  readonly fix?: string;
  readonly docsUrl?: string;
}
