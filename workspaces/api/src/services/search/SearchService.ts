import type { PrismaClient } from '@growthlog/db';
import {
  authorSearch,
  findSimilarPosts,
  searchPosts,
} from '@growthlog/db/search';
import { getCard } from '@growthlog/db/post';
import { embedQuery, MODEL_VERSION } from '@growthlog/model';

export class SearchService {
  constructor (
    private readonly db: PrismaClient,
  ) { }

  public async authorSearch (term: string) {
    return authorSearch(this.db, { term, limit: 4 });
  }

  public async similarPosts (postId: string)  {
    const posts = await findSimilarPosts(this.db, { postId, limit: 2 });
    const cards = await Promise.all(posts.map((post) => getCard(this.db, post.id)));
    return cards;
  }

  public async postSearch (term: string) {
    const queryEmbedding = await embedQuery(term);
    const results = await searchPosts(this.db, {
      embedding: queryEmbedding,
      modelVersion: MODEL_VERSION,
      limit: 10,
    });
    const cards = await Promise.all(results.map((result) => getCard(this.db, result.id)));
    return cards.map((card, i) => ({ ...card, hook: results[i]!.passage }));
  }
}
