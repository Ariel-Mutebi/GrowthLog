import { env, pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers';
import { loadEnv } from '@growthlog/env';

// Where the model's files are saved.
const { MODEL_CACHE_DIR } = loadEnv(['MODEL_CACHE_DIR']);
env.cacheDir = MODEL_CACHE_DIR;

export const MODEL_VERSION = 'Xenova/bge-small-en-v1.5';
const DIMENSIONS = 384;

let extractor: Promise<FeatureExtractionPipeline> | undefined;

/** Loads the model once per process. Call at startup to avoid a slow first request. */
export function loadModel() {
  extractor ??= pipeline('feature-extraction', MODEL_VERSION, { dtype: 'q8' }).catch((error) => {
    extractor = undefined; // allow a retry
    throw error;
  });

  return extractor;
}

/** Embeds each text into a normalized vector. */
export async function embed(texts: string[]): Promise<number[][]> {
  const model = await loadModel();
  const output = await model(texts, { pooling: 'cls', normalize: true });
  return output.tolist();
}

/** Combines chunk vectors into one normalized post vector, weighting each chunk equally. */
export function averageEmbeddings(vectors: number[][]): number[] {
  if (vectors.length === 0) {
    throw new Error('No embeddings provided for averaging.');
  }

  const sum = new Array<number>(DIMENSIONS).fill(0);

  for (const vector of vectors) {
    for (let i = 0; i < DIMENSIONS; i++) {
      sum[i]! += vector[i]!;
    }
  }

  const magnitude = Math.hypot(...sum);
  return sum.map((value) => value / magnitude);
}

const QUERY_PREFIX = 'Represent this sentence for searching relevant passages: ';

/** Embeds a search query. */
export async function embedQuery(query: string): Promise<number[]> {
  const [vector] = await embed([QUERY_PREFIX + query]);
  return vector!;
}
