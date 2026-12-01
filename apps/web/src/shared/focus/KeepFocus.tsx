import { Component, createRef, type ReactNode } from 'react';

interface KeepFocusProps {
  /** The content under the focus is being hidden, so the focus moves here. */
  hiding?: boolean;
  /** Stacks several children with the gap of a page. */
  stacked?: boolean;
  children: ReactNode;
}

/**
 * Holds the focus in a region whose content is replaced, as when "Try again" gives way to
 * the loading view. It acts when it is drawn again, so put it in the component whose
 * state changes the content. A class, because only a class can look before the change.
 */
export class KeepFocus extends Component<KeepFocusProps> {
  private readonly region = createRef<HTMLDivElement>();

  override getSnapshotBeforeUpdate(): Element | null {
    const focused = document.activeElement;
    return this.region.current?.contains(focused) ? focused : null;
  }

  override componentDidUpdate(before: KeepFocusProps, _: unknown, held: Element | null) {
    const region = this.region.current;
    if (!region || !held) return;
    const hidden = this.props.hiding && !before.hiding;
    // Focus that something inside already placed is left where it is.
    const lost = !region.contains(document.activeElement);
    if (!hidden && !lost) return;
    // Focusable only while it holds the focus: a click must not focus a whole region.
    region.tabIndex = -1;
    // A refresh the user did not ask for must not move the page.
    region.focus({ preventScroll: true });
  }

  override render() {
    return (
      <div
        ref={this.region}
        onBlur={({ target, currentTarget }) => {
          if (target === currentTarget) currentTarget.removeAttribute('tabindex');
        }}
        className={this.props.stacked ? 'flex min-w-0 flex-col gap-4' : 'min-w-0'}
      >
        {this.props.children}
      </div>
    );
  }
}
