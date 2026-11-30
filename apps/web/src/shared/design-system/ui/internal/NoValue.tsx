/** A missing value stays missing: never zero, blank or a default. */
export function NoValue() {
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">No value</span>
    </>
  );
}
