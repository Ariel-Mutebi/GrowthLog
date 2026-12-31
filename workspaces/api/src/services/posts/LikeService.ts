import type { PrismaClient } from '@growthlog/db';
import { likePost, unlikePost, type LikeData } from '@growthlog/db/social';

export class LikeService {
  constructor (
    private readonly db: PrismaClient,
  ) { }

  public async like(data: LikeData) {
    await likePost(this.db, data);
  }

  public async unlike(data: LikeData) {
    await unlikePost(this.db, data);
  }
}
