/**
 * Prefix for files in `public/`. Next.js applies the configured basePath to
 * routes and `_next` assets, but not to URLs written by hand.
 */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function assetPath(path: string): string {
  return `${basePath}${path}`;
}
