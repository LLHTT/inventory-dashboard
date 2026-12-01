import { Link } from 'react-router';

export interface TextLinkProps {
  /** An address inside the app. */
  to: string;
  /** Kept with the history entry, not shown in the address. */
  state?: unknown;
  /** Names the destination. */
  children: string;
}

export function TextLink({ to, state, children }: TextLinkProps) {
  return (
    <Link to={to} state={state} className="rounded-control font-medium text-link underline">
      {children}
    </Link>
  );
}
