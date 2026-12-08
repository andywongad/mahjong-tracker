import { describe, expect, it } from 'vitest';
import { deltas } from '../deltas';
import type { Hand } from '../types';
import { HK_STANDARD, OUR_TABLE, presetFor, withRuleChange } from '@/lib/rules/types';
import { describeHand } from '@/lib/game/describe';

/**
 * A max hand that self picks with flowers on top: 13 + 2 for a full set of
 * one colour's flowers + 1 for the player's own flower of the other colour.
 */
const maxPlusFlowers: Hand = {
  type: 'zi_mo',
  winnerSeat: 0,
  faan: 13,
  extraFaan: 4,
};

const on = withRuleChange(OUR_TABLE, { extraPastCap: true });

describe('extra faan past the cap', () => {
  it('pays a 13 faan self pick with 4 extra at 17', () => {
    // Our table: each loser pays 2 units on a self pick, linear curve.
    expect(deltas(maxPlusFlowers, on)).toEqual([102, -34, -34, -34]);
  });

  it('ignores the extras when the table does not play them', () => {
    expect(deltas(maxPlusFlowers, OUR_TABLE)).toEqual([78, -26, -26, -26]);
  });

  it('ignores extras on a hand below the cap', () => {
    const small: Hand = { ...maxPlusFlowers, faan: 10 };
    expect(deltas(small, on)).toEqual([60, -20, -20, -20]);
  });

  it('counts extras on a limit hand that pays the cap', () => {
    const limit: Hand = { ...maxPlusFlowers, faan: 8, isLimit: true };
    expect(deltas(limit, on)).toEqual([102, -34, -34, -34]);
  });

  it('keeps doubling past the table on the doubling curve', () => {
    const hk = withRuleChange(HK_STANDARD, { extraPastCap: true });
    const hand: Hand = { type: 'ceot_cung', winnerSeat: 0, discarderSeat: 1, faan: 13, extraFaan: 1 };
    // 384 at 13, so 768 at 14; the shooter pays twice that.
    expect(deltas(hand, hk)).toEqual([1536, -1536, 0, 0]);
  });

  it('keeps a false win at the limit, not the total', () => {
    expect(on.zaaWuPenalty).toBe(13);
  });

  it('marks the rules Custom when on, and back to the preset when off', () => {
    expect(presetFor(on)).toBe('custom');
    expect(presetFor(withRuleChange(on, { extraPastCap: undefined }))).toBe('our_table');
    expect(presetFor({ ...OUR_TABLE, extraPastCap: false })).toBe('our_table');
  });

  it('says the extras in the hand log', () => {
    expect(describeHand(maxPlusFlowers, ['A', 'B', 'C', 'D'])).toMatch(/13 \+ 4 faan/);
  });
});
