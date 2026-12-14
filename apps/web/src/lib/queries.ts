import {
  getPostBySlug,
  getPublishedPosts,
  getPublishedSiteProfile,
  type PostWithCategory,
  type SiteProfile,
} from '@psicoiris/database/server';
import { DEFAULT_SITE_PROFILE } from './default-profile';

// Fallbacks only at build time (no cached page exists yet). At runtime we rethrow so
// ISR keeps serving the last good page instead of caching placeholder data for a whole
// revalidate window (this happened when the Supabase project was paused).
function fallbackOrThrow<T>(label: string, error: unknown, fallback: T): T {
  console.error(`[queries] ${label} failed`, error);
  if (process.env.NEXT_PHASE === 'phase-production-build') return fallback;
  throw error;
}

export async function fetchSiteProfileSafe(): Promise<SiteProfile> {
  try {
    const profile = await getPublishedSiteProfile();
    return profile ?? DEFAULT_SITE_PROFILE;
  } catch (error) {
    return fallbackOrThrow('site_profile', error, DEFAULT_SITE_PROFILE);
  }
}

export async function fetchPublishedPostsSafe(
  limit?: number
): Promise<PostWithCategory[]> {
  try {
    return await getPublishedPosts(limit);
  } catch (error) {
    return fallbackOrThrow('published_posts', error, []);
  }
}

export async function fetchPostBySlugSafe(
  slug: string
): Promise<PostWithCategory | null> {
  try {
    return await getPostBySlug(slug);
  } catch (error) {
    return fallbackOrThrow(`post:${slug}`, error, null);
  }
}
