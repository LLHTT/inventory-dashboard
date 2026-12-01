import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** If its content is removed while holding the focus, the focus moves to `fallback`. */
export function FocusFallback({
  fallback,
  children,
}: {
  /** `null` until it is on the page; held in state so that its arrival is seen. */
  fallback: HTMLElement | null;
  children: ReactNode;
}) {
  const content = useRef<HTMLDivElement>(null);

  // A layout effect is undone while the content is still on the page.
  useLayoutEffect(() => {
    const element = content.current;
    return () => {
      if (element?.contains(document.activeElement)) fallback?.focus();
    };
  }, [fallback]);

  return <div ref={content}>{children}</div>;
}
