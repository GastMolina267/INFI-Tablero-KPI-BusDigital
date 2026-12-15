export const isPages = document.querySelector('meta[name="busdigital-mode"]')?.content === 'pages';

export function dataUrl(resource, params = {}) {
  const query = new URLSearchParams(params);
  if (!isPages) return `./api/${resource}${query.size ? `?${query}` : ''}`;

  if (resource === 'meta') return './data/meta.json';
  const period = `${encodeURIComponent(query.get('start'))}_${encodeURIComponent(query.get('end'))}`;
  if (resource === 'onboard') return `./data/${period}/onboard.json`;

  const ad = encodeURIComponent(query.get('ad') || 'all');
  const extension = resource === 'export.csv' ? 'csv' : 'json';
  return `./data/${period}/${ad}.${extension}`;
}
