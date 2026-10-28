import React from 'react';

function renderInline(text, keyPrefix) {
  const tokenPattern = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*|_[^_]+_)/g;
  return text.split(tokenPattern).filter(Boolean).map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if ((part.startsWith('**') && part.endsWith('**')) || (part.startsWith('__') && part.endsWith('__'))) {
      return <strong key={key} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={key} className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[0.9em]">{part.slice(1, -1)}</code>;
    }
    if ((part.startsWith('*') && part.endsWith('*')) || (part.startsWith('_') && part.endsWith('_'))) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function isBlockStart(line) {
  return /^(#{1,4}\s|\s*[-*+]\s+|\s*\d+[.)]\s+|\s*>\s?|\s*([-*_]\s*){3,}$)/.test(line);
}

export default function MarkdownMessage({ content }) {
  const lines = String(content || '').replace(/\r/g, '').split('\n');
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) { index += 1; continue; }

    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      const Tag = `h${Math.min(heading[1].length + 1, 4)}`;
      blocks.push(<Tag key={`heading-${index}`} className="mb-1 mt-3 first:mt-0 font-semibold text-slate-900">{renderInline(heading[2], `heading-${index}`)}</Tag>);
      index += 1;
      continue;
    }

    if (/^\s*([-*_]\s*){3,}$/.test(line)) {
      blocks.push(<hr key={`rule-${index}`} className="my-3 border-slate-300/70"/>);
      index += 1;
      continue;
    }

    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      const isOrdered = Boolean(ordered);
      const List = isOrdered ? 'ol' : 'ul';
      const items = [];
      while (index < lines.length) {
        const itemMatch = lines[index].match(isOrdered ? /^\s*\d+[.)]\s+(.+)$/ : /^\s*[-*+]\s+(.+)$/);
        if (!itemMatch) break;
        items.push(<li key={`item-${index}`}>{renderInline(itemMatch[1], `item-${index}`)}</li>);
        index += 1;
      }
      blocks.push(<List key={`list-${index}`} className={`my-2 space-y-1 pl-5 ${isOrdered ? 'list-decimal' : 'list-disc'}`}>{items}</List>);
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const quoteLines = [];
      while (index < lines.length && /^\s*>\s?/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^\s*>\s?/, ''));
        index += 1;
      }
      blocks.push(<blockquote key={`quote-${index}`} className="my-2 border-l-2 border-emerald-400 pl-3 text-slate-600">{quoteLines.map((quote, quoteIndex) => <React.Fragment key={quoteIndex}>{quoteIndex > 0 && <br/>}{renderInline(quote, `quote-${index}-${quoteIndex}`)}</React.Fragment>)}</blockquote>);
      continue;
    }

    const paragraph = [];
    while (index < lines.length && lines[index].trim() && !isBlockStart(lines[index])) {
      paragraph.push(lines[index]);
      index += 1;
    }
    if (paragraph.length) {
      blocks.push(<p key={`paragraph-${index}`} className="my-2 first:mt-0 last:mb-0">{paragraph.map((part, partIndex) => <React.Fragment key={partIndex}>{partIndex > 0 && <br/>}{renderInline(part, `paragraph-${index}-${partIndex}`)}</React.Fragment>)}</p>);
    } else {
      blocks.push(<p key={`line-${index}`} className="my-2">{renderInline(line, `line-${index}`)}</p>);
      index += 1;
    }
  }

  return <div className="assistant-markdown">{blocks}</div>;
}
