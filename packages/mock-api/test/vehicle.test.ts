import { vehicleDetailSchema } from '@inventory/contracts';
import { describe, expect, it } from 'vitest';
import { loadPolicy } from '../src/config';
import { A, errorCode, useMock } from './helpers';

describe('vehicle detail (simulated by the mock)', () => {
  const mock = useMock();
  const idOf = (stock: string) =>
    mock.context().loaded().vehicles.find((vehicle) => vehicle.stockNumber === stock)?.id ?? '';
  const detail = async (stock: string) => {
    await mock.signIn(A);
    const response = await mock.call('vehicle', { params: { id: idOf(stock) } });
    return vehicleDetailSchema.parse(response.body);
  };

  it('returns derived aging, history and that an action can be logged', async () => {
    expect(await detail('N-DAY91')).toMatchObject({
      sourceStatus: 'available',
      canLogAction: true,
      history: [],
      vehicle: {
        daysInStock: 91,
        isAging: true,
        inStockSince: '2026-08-28',
        agingStartDate: '2026-11-27',
        currentAction: null,
      },
    });
  });

  it('AR-05: lists history newest first with user, label, note and time', async () => {
    const { history, vehicle } = await detail('N-SHARED');

    expect(history.map((event) => event.actionCode)).toEqual([
      'PRICE_REDUCTION_PLANNED',
      'UNDER_REVIEW',
    ]);
    expect(history[0]).toMatchObject({
      label: 'Price Reduction Planned',
      note: 'Compare with similar listings first.',
      userName: 'Alex Morgan',
      createdAt: '2026-11-22T15:00:00.000Z',
      previousStay: false,
    });
    expect(history[1]?.note).toBeNull();
    expect(vehicle.currentAction?.code).toBe('PRICE_REDUCTION_PLANNED');
  });

  it('AR-04, AR-05: marks a previous stay, which is never the current action', async () => {
    const { history, vehicle } = await detail('N-PREVIOUS');

    expect(history.map((event) => event.previousStay)).toEqual([true]);
    expect(vehicle.currentAction).toBeNull();
  });

  it.each([
    ['N-SOLD', 'sold', 1],
    ['N-DAY90', 'in_stock', 0],
    ['N-TRANSIT', 'in_transit', 0],
    ['N-FRESH', 'in_stock', 1],
  ])('returns %s, which takes no action', async (stock, status, events) => {
    const result = await detail(stock);

    expect(result).toMatchObject({ canLogAction: false, vehicle: { status } });
    expect(result.history).toHaveLength(events);
  });

  it('AR-08: keeps the label of a retired code', async () => {
    const policy = loadPolicy();
    mock.setPolicy({
      ...policy,
      actions: policy.actions.map((action) => ({ ...action, active: false })),
    });

    expect((await detail('N-SHARED')).history[0]?.label).toBe('Price Reduction Planned');
  });

  it('answers an unknown vehicle with not found', async () => {
    await mock.signIn(A);
    const response = await mock.call('vehicle', { params: { id: 'unknown' } });

    expect([response.status, errorCode(response.body)]).toEqual([404, 'NOT_FOUND']);
  });
});
