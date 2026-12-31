import type { PrismaClient } from '@growthlog/db';
import { latest, preview, read } from '@growthlog/db/post';
import { likePost, unlikePost, type LikeData } from '@growthlog/db/social';

export class PostService {
  constructor (
    private readonly db: PrismaClient,
  ) { }

  public async getFeed() {
    return latest(this.db);
  }

  public async getCard(postId: string) {
    return preview(this.db, postId);
  }

  public async readPost(slug: string) {
    return read(this.db, slug);
  }

  public async like(data: LikeData) {
    await likePost(this.db, data);
  }

  public async unlike(data: LikeData) {
    await unlikePost(this.db, data);
  }
}
