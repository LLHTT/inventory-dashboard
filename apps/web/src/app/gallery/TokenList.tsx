import type { ReactNode } from 'react';
import { parseTokens, type Token } from '../../shared/design-system/parseTokens';
import css from '../../shared/design-system/tokens.css?raw';

const { primitives, theme } = parseTokens(css);

const text = (className: string) => <span className={className}>Sample text 0123</span>;
const box = (className: string) => (
  <div className={`h-10 w-24 border border-border-strong bg-surface ${className}`} />
);

// One fixed class for each token that is not a colour. A token without one is not shown,
// and the gallery test names it.
const SAMPLES: Record<string, ReactNode> = {
  '--primitive-accent-gradient': <div className="h-8 w-24 bg-brand" />,
  '--background-image-brand': <div className="h-8 w-24 bg-brand" />,
  '--font-sans': text('font-sans'),
  '--font-heading': text('font-heading'),
  '--font-weight-normal': text('font-normal'),
  '--font-weight-medium': text('font-medium'),
  '--font-weight-semibold': text('font-semibold'),
  '--font-weight-bold': text('font-bold'),
  '--text-xs': text('text-xs'),
  '--text-sm': text('text-sm'),
  '--text-base': text('text-base'),
  '--text-lg': text('text-lg'),
  '--text-xl': text('text-xl'),
  '--text-2xl': text('text-2xl'),
  '--text-3xl': text('text-3xl'),
  '--text-4xl': text('text-4xl'),
  '--spacing': <div className="h-4 w-16 bg-primary" />,
  '--radius-control': box('rounded-control'),
  '--radius-card': box('rounded-card'),
  '--radius-pill': box('rounded-pill'),
  '--breakpoint-md': text('md:font-bold'),
  '--breakpoint-lg': text('lg:font-bold'),
  '--breakpoint-xl': text('xl:font-bold'),
  '--breakpoint-2xl': text('2xl:font-bold'),
  '--shadow-card': box('shadow-card'),
  '--shadow-raised': box('shadow-raised'),
  '--transition-duration-fast': box('transition-shadow duration-fast hover:shadow-raised'),
  '--transition-duration-slow': box('transition-shadow duration-slow hover:shadow-raised'),
  '--default-transition-duration': box('transition-shadow hover:shadow-raised'),
  '--container-form': box('max-w-form'),
  '--container-page': box('max-w-page'),
};

// An SVG fill shows a parsed value without a style prop or a copied value.
const swatch = (token: Token) => (
  <svg viewBox="0 0 3 2" className="h-8 w-12 rounded-control border border-border-strong">
    <rect width="3" height="2" fill={token.resolved} />
  </svg>
);

function sample(token: Token): ReactNode {
  return token.resolved.startsWith('#') ? swatch(token) : SAMPLES[token.name];
}

function Tokens({ title, tokens }: { title: string; tokens: Token[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl font-semibold">{title}</h2>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {tokens.map((token) => {
          const shown = sample(token);
          if (shown === undefined) return null;
          return (
            <li
              key={token.name}
              data-token={token.name}
              className="flex min-w-0 flex-col items-start gap-2 rounded-card border border-border bg-surface p-3"
            >
              {shown}
              <code className="text-xs wrap-anywhere">{token.name}</code>
              <span className="text-xs wrap-anywhere text-muted-foreground">{token.value}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function TokenList() {
  return (
    <>
      <Tokens title="Primitive tokens" tokens={primitives} />
      <Tokens title="Theme tokens" tokens={theme} />
    </>
  );
}
