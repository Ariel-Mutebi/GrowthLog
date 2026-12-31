import type { PrismaClient } from '@growthlog/db';
import { follow, unfollow, getProfile, type FollowData } from '@growthlog/db/social';

export class UserService {
  constructor (
    private readonly db: PrismaClient,
  ) { }

  public async follow(data: FollowData) {
    return follow(this.db, data);
  }

  public async unfollow(data: FollowData) {
    return unfollow(this.db, data);
  }

  public async getProfile(username: string) {
    return getProfile(this.db, username);
  }
}
