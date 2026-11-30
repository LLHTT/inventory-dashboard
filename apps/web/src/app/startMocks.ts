/** The only app file that imports the mock (docs/frontend-plan.md §5). */
export async function startMocks(): Promise<void> {
  if (import.meta.env.VITE_API_MODE !== 'mock') return;
  const { startWorker } = await import('@inventory/mock-api/browser');
  await startWorker();
}
