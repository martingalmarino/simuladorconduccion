import type { APIRoute } from 'astro';
import {
  getBank,
  getCompositionSourcesForSlug,
  getJurisdictionBySlug,
  getQuestionsForSlug,
  getSiteConfig,
  getTopicBankBySlug,
  prepareQuestionsForClient,
} from '../../../lib/content';

export function getStaticPaths() {
  const config = getSiteConfig();
  const jurisdictionPaths = config.jurisdictions.map((jurisdiction) => ({
    params: { slug: jurisdiction.slug },
  }));
  const topicPaths = (config.topicBanks ?? []).map((topic) => ({
    params: { slug: topic.slug },
  }));
  return [...jurisdictionPaths, ...topicPaths];
}

export const GET: APIRoute = ({ params }) => {
  const slug = params.slug;
  if (!slug) {
    return new Response('Not found', { status: 404 });
  }

  const topicBank = getTopicBankBySlug(slug);
  if (topicBank) {
    const questions = prepareQuestionsForClient(getBank(topicBank.bankId).questions);
    const body = JSON.stringify({
      questions,
      compositionSources: {},
    });
    return new Response(body, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  if (!getJurisdictionBySlug(slug)) {
    return new Response('Not found', { status: 404 });
  }

  const questions = prepareQuestionsForClient(getQuestionsForSlug(slug));
  const compositionSources = getCompositionSourcesForSlug(slug);
  const body = JSON.stringify({
    questions,
    compositionSources,
  });
  return new Response(body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
