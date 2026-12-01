import { dataQualitySchema, inventoryPageSchema, meSchema } from '@inventory/contracts';
import { fireEvent, screen, within } from '@testing-library/react';
import { apiGet, setCsrfToken } from '../src/shared/api';
import { open, signIn, tableRows, type Manager } from './helpers';

/** The ID of a seeded vehicle of the signed-in store, listed or in the exceptions. */
export async function idOf(stock: string): Promise<string> {
  for (const page of [1, 2]) {
    const { items } = await apiGet(`/inventory?page=${page}`, inventoryPageSchema);
    const found = items.find((vehicle) => vehicle.stockNumber === stock);
    if (found) return found.id;
  }
  const { vehicles } = await apiGet('/data-quality', dataQualitySchema);
  const found = vehicles.find((vehicle) => vehicle.stockNumber === stock);
  if (!found) throw new Error(`No vehicle ${stock}.`);
  return found.id;
}

/** Signs in and opens a vehicle's screen by its address. */
export async function openVehicle(stock: string, manager: Manager = 'manager.a') {
  await signIn(manager);
  setCsrfToken((await apiGet('/auth/me', meSchema)).csrfToken);
  const id = await idOf(stock);
  const view = open(`/vehicles/${id}`);
  await details();
  return { id, view };
}

/** The details table as one value per field. */
export async function details(): Promise<Record<string, string>> {
  const rows = await tableRows('Vehicle details');
  return Object.fromEntries(rows.map((row) => [row['Field'], row['Value']]));
}

export const history = () => tableRows('Action history');

export const saveButton = () => screen.getByRole('button', { name: /^(Save action|Saving…)$/ });

export function choose(label: string) {
  const select = screen.getByLabelText('Action');
  const option = within(select).getByRole<HTMLOptionElement>('option', { name: label });
  fireEvent.change(select, { target: { value: option.value } });
}

export const offered = () =>
  within(screen.getByLabelText('Action'))
    .getAllByRole('option')
    .map((option) => option.textContent);

export const follow = (name: string) => fireEvent.click(screen.getByRole('link', { name }));
