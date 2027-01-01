/** Arama motorları için yapılandırılmış veri. Kullanıcı metni betiği kapatamasın diye `<` kaçırılır. */
export const JsonLd = ({ data }: { data: object }) => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c') }} />
);
