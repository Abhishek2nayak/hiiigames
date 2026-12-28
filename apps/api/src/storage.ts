import { type Release, type StoredFile, hashFiles } from "@hiii/game-edge/files";

/** ZIPs nobody has checked. They live in the quarantine bucket, which nothing public can read. */
export const zipKey = (versionId: string) => `${versionId}.zip`;

/** The bucket with checked files. Its layout is in @hiii/game-edge/files. */
export function createStorage(bucket: R2Bucket) {
  async function list(folder: string): Promise<StoredFile[]> {
    const files: StoredFile[] = [];
    for (let cursor: string | undefined; ;) {
      const page = await bucket.list({ prefix: `${folder}/`, ...(cursor ? { cursor } : {}) });
      files.push(...page.objects.map((o) => ({ name: o.key.slice(folder.length + 1), etag: o.etag, size: o.size })));
      if (!page.truncated) return files;
      cursor = page.cursor;
    }
  }
  return {
    bucket,
    list,
    /** Asks R2 for the checksums instead of reading the files, so a large game costs one or two requests. */
    hashFolder: async (folder: string) => hashFiles(await list(folder)),
    async removeFolder(folder: string) {
      const keys = (await list(folder)).map((f) => `${folder}/${f.name}`);
      for (let i = 0; i < keys.length; i += 1000) await bucket.delete(keys.slice(i, i + 1000));
    },
    setRelease: (subdomain: string, release: Release) => bucket.put(`live/${subdomain}.json`, JSON.stringify(release)),
    removeRelease: (subdomain: string) => bucket.delete(`live/${subdomain}.json`),
  };
}
export type Storage = ReturnType<typeof createStorage>;
