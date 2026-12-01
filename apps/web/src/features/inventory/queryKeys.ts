export const inventoryKeys = {
  all: ['inventory'] as const,
  page: (query: string) => ['inventory', 'page', query] as const,
  facets: ['inventory', 'facets'] as const,
};
