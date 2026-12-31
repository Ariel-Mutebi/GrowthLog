import * as Y from 'yjs';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { generateHTML } from '@tiptap/html/server';
import { TiptapTransformer } from '@hocuspocus/transformer';

import { Unauthorised } from '@growthlog/db';
import {
  atLeast,
  getAccess,
  getDraft,
  loadContent,
  type AccessCheckData,
} from '@growthlog/db/draft';
import { publish, unpublish } from '@growthlog/db/publishing';
import { InvalidContentError } from '../errors.js';
import { createCode, slugify } from '../users/shared/helpers.js';

import type { JSONContent } from '@tiptap/core';
import type { Bytes } from '@growthlog/db/draft';
import type { PrismaClient } from '@growthlog/db';
import type { Cleaner, Embedder } from '@growthlog/jobs';

interface PrePublish {
  slug: string;
  title: string;
  hook: string;
}

type PublishData = PrePublish & AccessCheckData;

/** Convert ydoc bytes into ProseMirror JSON. */
function yDocToJson(content: Bytes): JSONContent {
  const ydoc = new Y.Doc();
  Y.applyUpdate(ydoc, content);
  return TiptapTransformer.fromYdoc(ydoc, 'default');
}

/*
 * Assert that the draft really isn't empty, and that all images are stored on our
 * object storage, which we can access, control, and inspect, and therefore trust.
*/
function assertPublishable(doc: JSONContent, prefix: string) {
  let hasContent = false;

  function safeImage(src: unknown): boolean {
    const base = new URL(`${prefix}/`).href;
    return typeof src === 'string' && src.startsWith(base) && new URL(src).href === src;
  }

  function visit(node: JSONContent) {
    if (node.type === 'image') {
      if (!safeImage(node.attrs?.src)) {
        throw new InvalidContentError();
      }
      hasContent = true;
    } else if (node.type === 'text' && node.text?.trim()) {
      hasContent = true;
    }

    node.content?.forEach(visit);
  }

  visit(doc);
  if (!hasContent) throw new InvalidContentError();
}

/**
 * Extensions define what HTML elements are allowed,
 * minimizing the surface area for XSS attacks.
 */
const extensions = [
  StarterKit.configure({ heading: { levels: [2, 3] } }),
  Image,
];

/** Convert ProseMirror to HTML. */
function jsonToHtml(json: JSONContent) {
  try {
    return generateHTML(json, extensions);
  } catch {
    throw new InvalidContentError();
  }
}

/** Extract text from ProseMirror JSON. */
function textOf(node: JSONContent): string {
  if (node.type === 'text') return node.text ?? '';
  if (node.type === 'hardBreak') return ' ';
  const inline = node.content?.every((c) => c.type === 'text' || c.type === 'hardBreak');
  return node.content?.map(textOf).join(inline ? '' : ' ') ?? '';
}

/** Calculate reading time, assuming a person reads 238 word per minute. */
function readingTimeMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 238));
}

/** Get the first 120 characters of a draft */
export function extractHook(doc: JSONContent, maxLength = 120): string {
  const p = doc.content?.find((node) => node.type === 'paragraph' && textOf(node).trim() !== '');
  if (!p) return '';

  const text = textOf(p).replace(/\s+/g, ' ').trim();
  if (text.length <= maxLength) return text;

  const cut = text.lastIndexOf(' ', maxLength);
  return text.slice(0, cut > 0 ? cut : maxLength).trimEnd() + '…';
}

export class PublishService {
  constructor (
    private readonly db: PrismaClient,
    private readonly storage: string,
    private readonly cleaner: Cleaner,
    private readonly embedder: Embedder,
  ) {}

  /**
   * Generate HTML from the draft's ydoc, publish the draft,
   * queue the relevant background jobs, and return the slug.
  */
  public async publish(data: PublishData): Promise<{ slug: string }> {
    const { userId, draftId } = data;

    const access = await getAccess(this.db, { userId, draftId });
    if (!atLeast(access, 'AUTHOR')) throw new Unauthorised();

    const draftContent = await loadContent(this.db, draftId);
    if (!draftContent) throw new InvalidContentError();
  
    const json = yDocToJson(draftContent);
    assertPublishable(json, this.storage);

    const text = textOf(json);
    const readingTime = readingTimeMinutes(text);

    const html = jsonToHtml(draftContent);
    const post  = await publish(this.db, {
      ...data,
      html,
      text,
      readingTime,
    });

    await this.cleaner.purgeUnusedImages({
      draftId,
      postId: post.id,
    });

    await this.embedder.embed({
      postId: post.id,
      title: data.title,
      hook: data.hook,
      text,
    });

    return { slug: post.slug };
  }

  /** Get sensible defaults for publishing a draft. */
  public async prepublish(data: AccessCheckData): Promise<PrePublish> { 
    const draft = await getDraft(this.db, data);

    const title = draft.title ?? 'Untitled';
    const slug = `${slugify(title)}-${createCode(4)}`;

    const ydoc = await loadContent(this.db, data.draftId);
    const hook = ydoc ? extractHook(yDocToJson(ydoc)) : '';

    return {
      title,
      slug,
      hook,
    };
  }

  /** Unpublish a draft. */
  public async unpublish(data: AccessCheckData): Promise<void> {
    await unpublish(this.db, data);
  }
}
