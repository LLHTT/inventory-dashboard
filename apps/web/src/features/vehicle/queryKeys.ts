export const vehicleKeys = {
  detail: (id: string) => ['vehicle', id] as const,
  /** Names the save in progress of one vehicle. */
  logAction: (id: string) => ['vehicle', id, 'log-action'] as const,
};
