'use client';

import { useEffect, useMemo, useState } from 'react';
import { curvePreview } from '@/lib/rules/curve';
import {
  BUILT_IN_RULE_SETS,
  listRuleSets,
  saveRuleSet,
  deleteRuleSet,
  type RuleSet,
} from '@/lib/rules/ruleSets';
import {
  presetFor,
  withRuleChange,
  type CurveKind,
  type Rules,
} from '@/lib/rules/types';
import { NumberRow } from '@/components/ui/NumberRow';
import {
  DISCARD_SPLITS,
  splitIdFor,
} from '@/lib/rules/discardSplits';
import {
  SELF_DRAW_SPLITS,
  selfDrawIdFor,
} from '@/lib/rules/selfDrawSplits';
import { withTrackedPenalty } from '@/lib/rules/penalty';
import {
  LIABILITY_REASONS,
  liabilityReasonsFor,
  liabilityWithDiscarderFor,
} from '@/lib/rules/types';
import { zaaWuCost } from '@/lib/scoring';
import { RulesWalkthroughSheet } from './RulesWalkthroughSheet';
import { Sheet } from './Sheet';
import { romanOf } from '@/lib/terms';
import { definitionOf, glossOf } from '@/lib/terms';

export function RulesSheet({
  open,
  rules: initialRules,
  ruleSetName,
  handCount,
  onClose,
  onApply,
}: {
  open: boolean;
  rules: Rules;
  ruleSetName?: string;
  /** Hands already played, so a change can warn about recalculating. */
  handCount: number;
  onClose: () => void;
  onApply: (
    rules: Rules,
    ruleSet?: { id?: string; name?: string },
  ) => void | Promise<void>;
}) {
  const [rules, setRules] = useState<Rules>(initialRules);
  const [appliedName, setAppliedName] = useState<string | undefined>(
    ruleSetName,
  );
  const [sets, setSets] = useState<RuleSet[]>(BUILT_IN_RULE_SETS);
  const [saveName, setSaveName] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    void listRuleSets().then(setSets);
  }, [open]);

  const preview = useMemo(() => curvePreview(rules), [rules]);
  const changed = useMemo(
    () => JSON.stringify(rules) !== JSON.stringify(initialRules),
    [rules, initialRules],
  );

  function edit(change: Partial<Rules>) {
    // A false win is meant to cost a limit hand, so when the curve or the cap
    // moves the penalty follows rather than being left in the old currency.
    setRules((current) =>
      withTrackedPenalty(current, withRuleChange(current, change)),
    );
    setAppliedName(undefined);
    setConfirming(false);
  }

  function applySet(set: RuleSet) {
    setRules(set.rules);
    setAppliedName(set.name);
    setConfirming(false);
  }

  async function apply() {
    // Changing rules recalculates every hand already played, so say so first.
    if (handCount > 0 && changed && !confirming) {
      setConfirming(true);
      return;
    }
    await onApply(rules, { name: appliedName });
    onClose();
  }

  const activeSetId = sets.find(
    (set) => JSON.stringify(set.rules) === JSON.stringify(rules),
  )?.id;

  return (
    <>
    <Sheet
      open={open && !guideOpen}
      title="House rules"
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-2">
          {confirming && (
            <p
              className="rounded-lg px-3 py-2 text-xs"
              style={{
                background: 'var(--tile-face)',
                border: '1px solid var(--accent)',
                color: 'var(--ink)',
              }}
              role="alert"
            >
              Changing rules will recalculate all {handCount}{' '}
              {handCount === 1 ? 'hand' : 'hands'}. The faan you recorded stays
              as it is, only the points change. Tap Apply again to go ahead.
            </p>
          )}
          <button
            type="button"
            onClick={apply}
            className="touch w-full rounded-xl px-4 text-base font-semibold"
            style={{
              background: confirming ? 'var(--accent)' : 'var(--tile-back)',
              color: '#fff',
            }}
          >
            {confirming ? `Recalculate ${handCount} hands` : 'Apply rules'}
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        <Section title="Rule set">
          {/* The guide lives here, behind Change, rather than at the front
            door. It used to be one of two things home asked before anything
            else, which meant a beginner's first question was "on a discard
            win, who pays?" — which is what they came here not knowing. */}
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="tile-sm touch flex flex-col gap-0.5 px-3 py-2.5 text-left"
          >
            <span className="text-sm font-semibold">
              Help me choose
            </span>
            <span className="text-xs" style={{ color: 'var(--muted)' }}>
              Four questions about how your table plays, each one in real
              numbers
            </span>
          </button>

          <div className="flex flex-col gap-2">
            {sets.map((set) => (
              <div key={set.id} className="flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => applySet(set)}
                  aria-pressed={activeSetId === set.id}
                  className="tile-sm touch flex-1 px-3 py-2 text-left"
                  style={
                    activeSetId === set.id
                      ? {
                          background: 'var(--tile-back)',
                          color: '#fff',
                          borderColor: 'transparent',
                        }
                      : undefined
                  }
                >
                  <span className="block text-sm font-semibold">
                    {set.name}
                  </span>
                  <span
                    className="block text-xs"
                    style={{
                      color: activeSetId === set.id ? '#fff' : 'var(--muted)',
                    }}
                  >
                    {describeSet(set.rules)}
                  </span>
                </button>
                {!set.builtIn && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteRuleSet(set.id);
                      setSets(await listRuleSets());
                    }}
                    className="touch rounded-lg px-3 text-xs"
                    style={{ color: 'var(--accent)' }}
                    aria-label={`Delete ${set.name}`}
                  >
                    Delete
                  </button>
                )}
              </div>
            ))}
          </div>
          {presetFor(rules) === 'custom' && !activeSetId && (
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              These are custom rules. Save them below to reuse them in another
              game.
            </p>
          )}
        </Section>

        <Section title="Adjust">
          <NumberRow
            size="md"
            label="Minimum faan to win"
            hint="Hands below this cannot be saved as a win"
            value={rules.minFaan}
            min={0}
            max={rules.faanCap}
            onChange={(minFaan) => edit({ minFaan })}
          />
          <NumberRow
            size="md"
            label="Faan cap"
            hint="Faan above this is paid at this level"
            value={rules.faanCap}
            min={Math.max(1, rules.minFaan)}
            max={30}
            onChange={(faanCap) => edit({ faanCap })}
          />

          <Field label="Payout curve">
            <div className="grid grid-cols-3 gap-2">
              {(['linear', 'doubling', 'custom'] as CurveKind[]).map(
                (curve) => (
                  <button
                    key={curve}
                    type="button"
                    onClick={() => edit({ curve })}
                    aria-pressed={rules.curve === curve}
                    className="tile-sm touch px-2 text-sm font-semibold capitalize"
                    style={
                      rules.curve === curve
                        ? {
                            background: 'var(--tile-back)',
                            color: '#fff',
                            borderColor: 'transparent',
                          }
                        : undefined
                    }
                  >
                    {curve}
                  </button>
                ),
              )}
            </div>
          </Field>

          <Field label="On a discard win, who pays?">
            <div className="flex flex-col gap-2">
              {DISCARD_SPLITS.map((split) => (
                <button
                  key={split.id}
                  type="button"
                  onClick={() =>
                    edit({
                      discardShooterMult: split.shooter,
                      discardOthersMult: split.others,
                    })
                  }
                  aria-pressed={splitIdFor(rules) === split.id}
                  className="tile-sm touch px-3 py-2 text-left"
                  style={
                    splitIdFor(rules) === split.id
                      ? {
                          background: 'var(--tile-back)',
                          color: '#fff',
                          borderColor: 'transparent',
                        }
                      : undefined
                  }
                >
                  <span className="block text-sm font-semibold">
                    {split.label}
                  </span>
                  <span
                    className="block text-xs"
                    style={{
                      color:
                        splitIdFor(rules) === split.id
                          ? '#fff'
                          : 'var(--muted)',
                    }}
                  >
                    {split.detail}
                  </span>
                </button>
              ))}
            </div>
          </Field>

          {/* The other half of the same question. A table that has just
            said who pays on a discard is still thinking about who pays,
            and a self draw is the case with nobody to blame. */}
          <Field label="On a self drawn win, what does each pay?">
            <div className="flex flex-col gap-2">
              {SELF_DRAW_SPLITS.map((split) => {
                const chosen = selfDrawIdFor(rules) === split.id;
                return (
                  <button
                    key={split.id}
                    type="button"
                    onClick={() => edit({ selfDrawEachMult: split.each })}
                    aria-pressed={chosen}
                    className="tile-sm touch px-3 py-2 text-left"
                    style={
                      chosen
                        ? {
                            background: 'var(--tile-back)',
                            color: '#fff',
                            borderColor: 'transparent',
                          }
                        : undefined
                    }
                  >
                    <span className="block text-sm font-semibold">
                      {split.label}
                    </span>
                    <span
                      className="block text-xs"
                      style={{ color: chosen ? '#fff' : 'var(--muted)' }}
                    >
                      {split.detail}
                    </span>
                  </button>
                );
              })}
            </div>
          </Field>

          {/* Which of the 包 rules this table plays. Empty is a real
            answer and the record sheet honours it by never asking. */}
          <Field label="Does anyone ever pay for the whole table? 包">
            <div className="flex flex-col gap-2">
              {LIABILITY_REASONS.map((reason) => {
                const on = liabilityReasonsFor(rules).includes(reason);
                return (
                  <button
                    key={reason}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      const held = liabilityReasonsFor(rules);
                      edit({
                        liabilityReasons: on
                          ? held.filter((id) => id !== reason)
                          : // Kept in the catalogue's order rather than the
                            // order they were tapped, so the record sheet
                            // offers them the same way every night.
                            LIABILITY_REASONS.filter(
                              (id) => id === reason || held.includes(id),
                            ),
                      });
                    }}
                    className="tile-sm touch px-3 py-2 text-left"
                    style={
                      on
                        ? {
                            background: 'var(--tile-back)',
                            color: '#fff',
                            borderColor: 'transparent',
                          }
                        : undefined
                    }
                  >
                    <span className="block text-sm font-semibold">
                      {glossOf(reason)}
                    </span>
                    <span
                      className="block text-xs"
                      style={{ color: on ? '#fff' : 'var(--muted)' }}
                    >
                      {definitionOf(reason)}
                    </span>
                  </button>
                );
              })}
            </div>
          </Field>

          {liabilityReasonsFor(rules).length > 0 && (
            <Field label="When the liable player did not feed the tile">
              <div className="flex flex-col gap-2">
                {(
                  [
                    ['split', 'Split with whoever fed it'],
                    ['liable_pays_all', 'The liable player pays it all'],
                  ] as const
                ).map(([id, label]) => {
                  const on = liabilityWithDiscarderFor(rules) === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => edit({ liabilityWithDiscarder: id })}
                      className="tile-sm touch px-3 py-2 text-left text-sm font-semibold"
                      style={
                        on
                          ? {
                              background: 'var(--tile-back)',
                              color: '#fff',
                              borderColor: 'transparent',
                            }
                          : undefined
                      }
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </Field>
          )}

          <ToggleRow
            label="Limit hands pay the full cap"
            hint={limitHint(rules)}
            checked={rules.limitPaysCap}
            onChange={(limitPaysCap) => edit({ limitPaysCap })}
          />

          <ToggleRow
            label="Extra faan past the cap"
            hint={`On: a ${rules.faanCap} faan hand can add faan on top, like flowers, and is paid at the total`}
            checked={Boolean(rules.extraPastCap)}
            onChange={(on) => edit({ extraPastCap: on || undefined })}
          />

          <NumberRow
            size="md"
            label="Dealer bonus"
            hint="Any payment to or from the dealer is multiplied by this. 1 turns it off"
            value={rules.dealerMult}
            min={1}
            max={3}
            step={0.5}
            onChange={(dealerMult) => edit({ dealerMult })}
          />

          <NumberRow
            size="md"
            label={`${romanOf('zaa_wu')} penalty`}
            hint={zaaWuHint(rules)}
            // Under a linear curve this is a two digit number and stepping it
            // is fine. Under the doubling curve a limit hand is 384, and a
            // custom curve can put it anywhere, so the box takes a number.
            typeable={rules.curve !== 'linear' || rules.zaaWuPenalty > 13}
            value={rules.zaaWuPenalty}
            min={0}
            max={9999}
            onChange={(zaaWuPenalty) => edit({ zaaWuPenalty })}
          />

          <NumberRow
            size="md"
            label="Money per point"
            hint={
              rules.baseUnit
                ? `A 24 point hand is worth ${rules.currency}${(24 * rules.baseUnit).toFixed(2)}, at ${rules.currency}${rules.baseUnit.toFixed(2)} a point`
                : 'Set to 0 to keep money out of it'
            }
            value={rules.baseUnit}
            min={0}
            max={100}
            step={0.05}
            onChange={(baseUnit) => edit({ baseUnit })}
          />
        </Section>

        <Section title="What that pays">
          <div className="tile-sm overflow-x-auto">
            <table className="w-full text-xs">
              <caption className="sr-only">
                Payouts by faan under the current rules
              </caption>
              <thead>
                <tr style={{ color: 'var(--muted)' }}>
                  <th
                    scope="col"
                    className="px-2 py-1.5 text-left font-semibold"
                  >
                    Faan
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-1.5 text-right font-semibold"
                  >
                    {glossOf('cheut_chung')}
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-1.5 text-right font-semibold"
                  >
                    Others
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-1.5 text-right font-semibold"
                  >
                    Self draw
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-1.5 text-right font-semibold"
                  >
                    Winner
                  </th>
                </tr>
              </thead>
              <tbody>
                {preview.map((row) => (
                  <tr
                    key={row.faan}
                    style={{ borderTop: '1px solid var(--line)' }}
                  >
                    <th
                      scope="row"
                      className="tnum px-2 py-1.5 text-left font-semibold"
                    >
                      {row.faan}
                    </th>
                    <td className="tnum px-2 py-1.5 text-right">
                      {row.shooter}
                    </td>
                    <td className="tnum px-2 py-1.5 text-right">
                      {row.others}
                    </td>
                    <td className="tnum px-2 py-1.5 text-right">
                      {row.selfDrawEach}
                    </td>
                    <td className="tnum px-2 py-1.5 text-right font-semibold">
                      {row.discardWin} / {row.selfDrawWin}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Winner shows what a discard win pays, then a self drawn win.
          </p>
        </Section>

        <Section title="Save these rules">
          <div className="flex gap-2">
            <input
              type="text"
              value={saveName}
              placeholder="Name, such as Friday night"
              onChange={(event) => setSaveName(event.target.value)}
              aria-label="Name for this rule set"
              className="touch min-w-0 flex-1 rounded-xl px-3 text-sm"
              style={{
                background: 'var(--tile-face)',
                border: '1px solid var(--line-strong)',
                color: 'var(--ink)',
              }}
            />
            <button
              type="button"
              disabled={saveName.trim() === ''}
              onClick={async () => {
                const set = await saveRuleSet(saveName, rules);
                setSets(await listRuleSets());
                setAppliedName(set.name);
                setSaveName('');
              }}
              className="touch rounded-xl px-4 text-sm font-semibold"
              style={
                saveName.trim()
                  ? { background: 'var(--tile-back)', color: '#fff' }
                  : { background: 'var(--line)', color: 'var(--muted)' }
              }
            >
              Save
            </button>
          </div>
        </Section>
      </div>
    </Sheet>

    {guideOpen && (
      <RulesWalkthroughSheet
        open
        rules={rules}
        onClose={() => setGuideOpen(false)}
        onApply={(next, set) => {
          setRules(next);
          setAppliedName(set?.name);
          setConfirming(false);
        }}
      />
    )}
    </>
  );
}

/**
 * What a false win really costs the player who called it.
 *
 * Three times the penalty is only right with no dealer bonus running. Every
 * payment goes through that bonus, so one of the three being paid is the
 * dealer, and the offender pays more again when the dealer is the one who
 * called it. The numbers come from the engine rather than from a sum written
 * out again here, which is how the old hint came to disagree with it.
 */
function zaaWuHint(rules: Rules): string {
  const { asPlayer, asDealer } = zaaWuCost(rules);
  if (asPlayer === asDealer) {
    return `Paid to each other player, so ${asPlayer} in total`;
  }
  return `Paid to each other player, so ${asPlayer} in total, or ${asDealer} when the dealer calls it`;
}

function limitHint(rules: Rules): string {
  const cap = rules.faanCap;
  return rules.limitPaysCap
    ? `On: a limit hand worth 8 faan still pays at ${cap} faan`
    : `Off: a limit hand worth 8 faan pays at 8 faan`;
}

function describeSet(rules: Rules): string {
  const curve =
    rules.curve === 'linear'
      ? 'Linear'
      : rules.curve === 'doubling'
        ? 'Doubling'
        : 'Custom';
  const split =
    rules.discardOthersMult === 0
      ? 'only the shooter pays'
      : rules.discardShooterMult > rules.discardOthersMult
        ? 'everyone pays, shooter more'
        : 'everyone pays the same';
  return `${curve}, ${rules.minFaan} to ${rules.faanCap} faan · On a discard, ${split}`;
}

/**
 * One band of the sheet, under a heading that actually reads as one.
 *
 * The four levels here were all within two points of each other and all
 * semibold, so a section heading, the question under it and the options
 * under that were telling a reader nothing about which contained which.
 * They are now 20 / 16 / 14 / 12, and a rule across the top says where one band
 * ends and the next begins - worth more than any amount of extra space in a
 * sheet this long, where the heading is usually the only thing on screen
 * that says where you are.
 *
 * Larger than the sheet's own title, deliberately. That title sits in a
 * fixed bar above the scroll with the close button, so it is a label for the
 * window rather than the first line of the document; matching its size left
 * a section heading reading as its equal instead of as the thing that owns
 * the band underneath it.
 */
function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 border-t pt-6 [border-top-color:var(--line)] first:border-t-0 first:pt-0">
      <h3 className="text-xl font-bold">{title}</h3>
      {children}
    </section>
  );
}

/**
 * A question with its answers laid out underneath.
 *
 * Heavier than the rows around it, because it is a different kind of thing.
 * A stepper or a switch settles one number; these settle how money moves
 * across the table all night, and they were reading as peers of the dealer
 * bonus. The legend now outranks a plain setting label, and the answers are
 * the same cards as the saved rule sets at the top of the sheet, which is
 * what they are.
 */
function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="mt-1 flex flex-col gap-2">
      <legend className="mb-1.5 text-base font-bold">{label}</legend>
      {children}
    </fieldset>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="touch flex items-center justify-between gap-3 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{label}</span>
        {hint && (
          <span className="block text-xs" style={{ color: 'var(--muted)' }}>
            {hint}
          </span>
        )}
      </span>
      <span
        className="relative inline-block h-6 w-11 shrink-0 rounded-full transition-colors"
        style={{
          background: checked ? 'var(--tile-back)' : 'var(--line-strong)',
        }}
      >
        <span
          className="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all"
          style={{ left: checked ? 22 : 2 }}
        />
      </span>
    </button>
  );
}
