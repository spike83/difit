import { createHash } from 'crypto';
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

export const COMMENT_IMAGE_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

const NAME_PATTERN = /^[0-9a-f]{16}\.(png|jpg|gif|webp)$/;

/**
 * Images pasted into comments, kept next to the comment files under <git dir>/difit/images.
 * Names are content hashes, so pasting the same image twice stores it once.
 */
export class CommentImageStore {
  constructor(private readonly dir: string) {}

  /** Stores the image and returns its file name, or null for an unsupported type. */
  save(data: Buffer, contentType: string): string | null {
    const ext = COMMENT_IMAGE_TYPES[contentType];
    if (!ext || data.length === 0) return null;
    const name = `${createHash('sha256').update(data).digest('hex').slice(0, 16)}.${ext}`;
    mkdirSync(this.dir, { recursive: true });
    writeFileSync(join(this.dir, name), data);
    return name;
  }

  /** Absolute path of a stored image, or null when the name isn't one this store hands out. */
  pathFor(name: string): string | null {
    return NAME_PATTERN.test(name) ? join(this.dir, name) : null;
  }
}
