/** Slug estable para URLs de práctica por tema (ASCII, kebab-case). */
export function topicSlug(topic: string): string {
  return topic
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function findTopicBySlug(topics: readonly string[], slug: string): string | undefined {
  return topics.find((topic) => topicSlug(topic) === slug);
}
