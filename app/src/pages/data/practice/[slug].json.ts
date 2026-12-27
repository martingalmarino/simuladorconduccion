import type { APIRoute } from 'astro';
import {
  getQuestionsForSlug,
  getSiteConfig,
  prepareQuestionsForClient,
} from '../../../lib/content';

export function getStaticPaths() {
  return getSiteConfig().jurisdictions.map((jurisdiction) => ({
    params: { slug: jurisdiction.slug },
  }));
}

export const GET: APIRoute = ({ params }) => {
  const slug = params.slug;
  if (!slug) {
    return new Response('Not found', { status: 404 });
  }

  const body = JSON.stringify(prepareQuestionsForClient(getQuestionsForSlug(slug)));
  return new Response(body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
