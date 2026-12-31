import type { PrismaClient } from '@growthlog/db';
import { latest, read } from '@growthlog/db/post';

export class PostService {
  constructor (
    private readonly db: PrismaClient,
  ) { }

  public async getFeed() {
    return latest(this.db, 100);
  }

  public async readPost(slug: string) {
    return read(this.db, slug);
  }
}
