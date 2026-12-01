import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';

/** If its content is removed while holding the focus, the focus moves to `fallback`. */
export function KeepFocus({
  fallback,
  children,
}: {
  fallback: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  const content = useRef<HTMLDivElement>(null);

  // A layout effect is undone while the content is still on the page.
  useLayoutEffect(() => {
    const element = content.current;
    const target = fallback.current;
    return () => {
      if (element?.contains(document.activeElement)) target?.focus();
    };
  }, [fallback]);

  return <div ref={content}>{children}</div>;
}
