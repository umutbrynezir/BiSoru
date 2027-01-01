import katex from 'katex';
import Link from 'next/link';
import { Fragment, useMemo } from 'react';

/** Düz metin React tarafından kaçışlanır. HTML yalnızca KaTeX çıktısından gelir. */
export function RichText({ text }: { text: string }) {
  const parts = useMemo(() => text.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$)/), [text]);
  return (
    <div className="break-words whitespace-pre-wrap">
      {parts.map((p, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{p.split(/((?<![\w@])@[a-z0-9_]{3,20}\b)/).map((s, k) => (k % 2 ? <Link key={k} href={`/u/${s.slice(1)}`} className="font-semibold text-link hover:underline">{s}</Link> : s))}</Fragment>;
        const block = p.startsWith('$$');
        const html = katex.renderToString(p.slice(block ? 2 : 1, block ? -2 : -1), { displayMode: block, throwOnError: false, trust: false, maxExpand: 200, maxSize: 20 });
        return <span key={i} className={block ? 'block overflow-x-auto' : undefined} dangerouslySetInnerHTML={{ __html: html }} />;
      })}
    </div>
  );
}
