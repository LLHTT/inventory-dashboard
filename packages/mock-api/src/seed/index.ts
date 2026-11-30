import type { Seed } from '../context';
import { actions } from './actions';
import { rows } from './rows';
import { managerA, managerB, SEED_VERSION, storeA, storeB, syncRuns } from './stores';

export const seed: Seed = {
  version: SEED_VERSION,
  synthetic: true,
  stores: [storeA, storeB],
  users: [managerA, managerB],
  syncRuns,
  rows,
  actions,
};
