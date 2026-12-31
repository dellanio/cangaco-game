import { describe, it, expect } from 'vitest';
import { SIM_SKELETON } from '../src/sim/version';

describe('F01 — esqueleto', () => {
  it('a sim expoe o marcador de esqueleto', () => {
    expect(SIM_SKELETON).toBe('F01');
  });
});
