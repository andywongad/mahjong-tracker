'use client';

import { useMemo } from 'react';
import {
  faanValues,
  replay,
  stats,
  type PlayerStats,
  type Seat,
  type StatsTotals,
} from '@/lib/scoring';
import { PATTERNS_BY_ID } from '@/lib/patterns/catalog';
import { useGame } from '@/lib/game/GamesProvider';
import { useNavigation } from '@/lib/game/navigation';
import { formatGameDate } from '@/lib/game/format';
import { seatColor } from '@/lib/game/seats';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { formatSigned } from '@/components/ui/Score';
import { formatMoney } from '@/lib/game/settle';
import { Term, TermStack } from '@/components/ui/Term';
import { glossOf } from '@/lib/terms';
import { HighlightsSection } from './HighlightsSection';
import { ScoreChart } from './ScoreChart';
import { SwingSection } from './SwingSection';
import { FeedMatrix } from './FeedMatrix';

export function StatsScreen({ gameId }: { gameId: string }) {
  const { game, loading } = useGame(gameId);
  const { go } = useNavigation();

  const result = useMemo(() => (game ? replay(game) : null), [game]);
  const summary = useMemo(() => (game ? stats(game) : null), [game]);

  if (loading) {
    return (
      <p className="p-6 text-sm" style={{ color: 'var(--muted)' }}>
        Loading…
      </p>
    );
  }

  if (!game || !result || !summary) {
    return (
      <div className="p-6">
        <p className="text-sm">That game is not on this device.</p>
        <button
          type="button"
          onClick={() => go('games', null)}
          className="mt-3 inline-block text-sm underline"
        >
          Back to games
        </button>
      </div>
    );
  }

  return (
    <>
      <ScreenHeader
        title="Stats"
        subtitle={`${formatGameDate(game.date)} · ${result.handCount} hands`}
      />

      <main
        id="main"
        tabIndex={-1}
        className="page-column flex flex-col gap-6 px-4 py-4 pad-safe-bottom"
      >
        {/* Before the tables, because it is the thing somebody opening Stats
          after a game actually came for. */}
        <HighlightsSection
          summary={summary}
          finished={summary.isComplete || Boolean(game.endedAt)}
        />

        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Summary</h2>
          <div className="tile overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">
                Summary of this game by player
              </caption>
              <thead>
                <tr style={{ color: 'var(--muted)' }}>
                  <th
                    scope="col"
                    className="px-3 py-2 text-left text-xs font-semibold"
                  >
                    Player
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2 text-right text-xs font-semibold"
                  >
                    Score
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2 text-right text-xs font-semibold"
                  >
                    Wins
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2 text-right text-xs font-semibold whitespace-nowrap"
                  >
                    <TermStack id="zi_mo" />
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2 text-right text-xs font-semibold whitespace-nowrap"
                  >
                    <TermStack id="cheut_chung" />
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2 text-right text-xs font-semibold whitespace-nowrap"
                  >
                    <TermStack id="zaa_wu" />
                  </th>
                  {/* Beside dealing in rather than inside it: feeding the
                    tile and carrying the whole table are two different
                    things that happen to one player on one hand. */}
                  <th
                    scope="col"
                    className="px-2 py-2 text-right text-xs font-semibold whitespace-nowrap"
                  >
                    <TermStack id="baau" />
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2 text-right text-xs font-semibold"
                  >
                    <Term id="baau_paang">High hand</Term>
                  </th>
                </tr>
              </thead>
              <tbody>
                {summary.players.map((player) => (
                  <tr
                    key={player.seat}
                    style={{ borderTop: '1px solid var(--line)' }}
                  >
                    <th
                      scope="row"
                      className="px-3 py-2 text-left font-normal whitespace-nowrap"
                    >
                      <span className="flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ background: seatColor(player.seat) }}
                        />
                        <span className="font-semibold">{player.name}</span>
                      </span>
                    </th>
                    <td
                      className="tnum px-3 py-2 text-right font-bold"
                      style={{
                        color:
                          player.score >= 0 ? 'var(--gain)' : 'var(--loss)',
                      }}
                    >
                      {formatSigned(player.score)}
                      {game.rules.baseUnit > 0 && (
                        <span
                          className="block text-[0.7rem] font-normal"
                          style={{ color: 'var(--muted)' }}
                        >
                          {formatMoney(
                            Math.round(
                              player.score * game.rules.baseUnit * 100,
                            ),
                            game.rules.currency,
                          )}
                        </span>
                      )}
                    </td>
                    <td className="tnum px-2 py-2 text-right">{player.wins}</td>
                    <td className="tnum px-2 py-2 text-right">{player.ziMo}</td>
                    <td className="tnum px-2 py-2 text-right">
                      {player.ceotCung}
                    </td>
                    <td className="tnum px-2 py-2 text-right">
                      {player.zaaWu}
                    </td>
                    <td className="tnum px-2 py-2 text-right">
                      {player.baau}
                    </td>
                    <td className="tnum px-2 py-2 text-right">
                      {player.biggestHand}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ borderTop: '1px solid var(--line-strong)' }}>
                  <td
                    className="px-3 py-2 text-xs font-semibold"
                    style={{ color: 'var(--muted)' }}
                  >
                    All
                  </td>
                  <td className="tnum px-3 py-2 text-right font-bold">
                    {summary.totals.score}
                  </td>
                  <td className="tnum px-2 py-2 text-right font-semibold">
                    {summary.totals.wins}
                  </td>
                  <td className="tnum px-2 py-2 text-right font-semibold">
                    {summary.totals.ziMo}
                  </td>
                  <td className="tnum px-2 py-2 text-right font-semibold">
                    {summary.totals.ceotCung}
                  </td>
                  <td className="tnum px-2 py-2 text-right font-semibold">
                    {summary.totals.zaaWu}
                  </td>
                  <td className="tnum px-2 py-2 text-right font-semibold">
                    {summary.totals.baau}
                  </td>
                  <td className="px-2 py-2" />
                </tr>
              </tfoot>
            </table>
          </div>
          <Audit totals={summary.totals} handCount={result.handCount} />
        </section>

        <FormSection players={summary.players} />

        <WinningsSection players={summary.players} />

        <PatternSection players={summary.players} />

        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Running score</h2>
          <div className="tile px-3 py-3">
            <ScoreChart
              series={result.series}
              players={game.players}
              rounds={result.rows.map((row) => row.round)}
            />
          </div>
        </section>

        <SwingSection players={summary.players} />

        <FeedMatrix players={summary.players} feed={summary.feed} />

        <ByFaanTable
          title="Wins by faan"
          values={faanValues(game.rules)}
          players={summary.players.map((player) => ({
            seat: player.seat,
            name: player.name,
            tally: player.winsByFaan,
            total: player.wins,
          }))}
        />

        <ByFaanTable
          title={`${glossOf('cheut_chung')} by faan`}
          values={faanValues(game.rules)}
          players={summary.players.map((player) => ({
            seat: player.seat,
            name: player.name,
            tally: player.dealtInByFaan,
            total: player.ceotCung,
          }))}
        />
      </main>
    </>
  );
}

/**
 * The check the group kept at the bottom of their spreadsheet: every hand
 * explained by one outcome, and the four scores cancelling out. It is quietly
 * reassuring when it holds, and worth noticing when it does not.
 */
function Audit({
  totals,
  handCount,
}: {
  totals: StatsTotals;
  handCount: number;
}) {
  const parts = [
    `${totals.ziMo} self drawn`,
    `${totals.ceotCung} on a discard`,
    ...(totals.zaaWu > 0 ? [`${totals.zaaWu} false`] : []),
    ...(totals.draws > 0 ? [`${totals.draws} drawn`] : []),
  ];

  return (
    <p
      className="px-1 text-xs"
      style={{ color: totals.reconciles ? 'var(--muted)' : 'var(--accent)' }}
      role="status"
    >
      {totals.reconciles ? (
        <>
          Audit: {parts.join(', ')}, accounting for all {handCount}{' '}
          {handCount === 1 ? 'hand' : 'hands'}. Scores cancel out.
        </>
      ) : (
        <>
          Audit: {totals.accountedFor} of {handCount} hands accounted for,
          scores sum to {totals.score}. Something is off.
        </>
      )}
    </p>
  );
}

/**
 * What each player took home by drawing their own tile, beside what they
 * took off other people's discards. The count alone hides it: one self
 * picked limit hand outweighs a night of small discard wins.
 */
function WinningsSection({ players }: { players: PlayerStats[] }) {
  const headCell = 'px-2 py-2 text-right text-xs font-semibold whitespace-nowrap';
  const total = (pick: (player: PlayerStats) => number) =>
    players.reduce((sum, player) => sum + pick(player), 0);

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-bold">
        Winnings by <Term id="zi_mo" />
      </h2>
      <div className="tile overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">
            Points won on self picks and off discards, by player
          </caption>
          <thead>
            <tr style={{ color: 'var(--muted)' }}>
              <th scope="col" className="px-3 py-2 text-left text-xs font-semibold">
                Player
              </th>
              <th scope="col" className={headCell}>
                <TermStack id="zi_mo" />
              </th>
              <th scope="col" className={headCell}>
                Points
              </th>
              <th scope="col" className={headCell}>
                Off a discard
              </th>
              <th scope="col" className={`${headCell} pr-3`}>
                Points
              </th>
            </tr>
          </thead>
          <tbody>
            {players.map((player) => (
              <tr key={player.seat} style={{ borderTop: '1px solid var(--line)' }}>
                <th
                  scope="row"
                  className="px-3 py-2 text-left font-normal whitespace-nowrap"
                >
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: seatColor(player.seat) }}
                    />
                    <span className="font-semibold">{player.name}</span>
                  </span>
                </th>
                <td className="tnum px-2 py-2 text-right">{player.ziMo}</td>
                <td className="tnum px-2 py-2 text-right font-bold">
                  {player.ziMo > 0 ? player.ziMoPoints : '·'}
                </td>
                <td className="tnum px-2 py-2 text-right">
                  {player.discardWins}
                </td>
                <td className="tnum px-3 py-2 text-right">
                  {player.discardWins > 0 ? player.discardWinPoints : '·'}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: '1px solid var(--line-strong)' }}>
              <td className="px-3 py-2 text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                All
              </td>
              <td className="tnum px-2 py-2 text-right font-semibold">
                {total((player) => player.ziMo)}
              </td>
              <td className="tnum px-2 py-2 text-right font-bold">
                {total((player) => player.ziMoPoints)}
              </td>
              <td className="tnum px-2 py-2 text-right font-semibold">
                {total((player) => player.discardWins)}
              </td>
              <td className="tnum px-3 py-2 text-right font-semibold">
                {total((player) => player.discardWinPoints)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

/** Percentages read better than long decimals on a phone. */
function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

/**
 * The second block of stats, kept below the summary so the main view stays
 * scannable.
 */
function FormSection({ players }: { players: PlayerStats[] }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-bold">Form</h2>
      <div className="tile overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">
            Win rates, streaks, dealer holds and self picks
          </caption>
          <thead>
            <tr style={{ color: 'var(--muted)' }}>
              <th
                scope="col"
                className="px-3 py-2 text-left text-xs font-semibold"
              >
                Player
              </th>
              <th
                scope="col"
                className="px-2 py-2 text-right text-xs font-semibold"
              >
                Win rate
              </th>
              <th
                scope="col"
                className="px-2 py-2 text-right text-xs font-semibold"
              >
                Best run
              </th>
              <th
                scope="col"
                className="px-2 py-2 text-right text-xs font-semibold whitespace-nowrap"
              >
                <TermStack id="cheut_chung" suffix="rate" />
              </th>
              <th
                scope="col"
                className="px-2 py-2 text-right text-xs font-semibold whitespace-nowrap"
              >
                <TermStack id="zong" suffix="wins" />
              </th>
              {/* The count and the share answer different questions: how many
                they drew themselves, and how much of their winning that was. */}
              <th
                scope="col"
                className="px-2 py-2 text-right text-xs font-semibold whitespace-nowrap"
              >
                <TermStack id="zi_mo" />
              </th>
              <th
                scope="col"
                className="px-3 py-2 text-right text-xs font-semibold whitespace-nowrap"
              >
                <TermStack id="zi_mo" suffix="share" />
              </th>
            </tr>
          </thead>
          <tbody>
            {players.map((player) => (
              <tr
                key={player.seat}
                style={{ borderTop: '1px solid var(--line)' }}
              >
                <th
                  scope="row"
                  className="px-3 py-2 text-left font-normal whitespace-nowrap"
                >
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: seatColor(player.seat) }}
                    />
                    <span className="font-semibold">{player.name}</span>
                  </span>
                </th>
                <td className="tnum px-2 py-2 text-right">
                  {percent(player.winRate)}
                </td>
                <td className="tnum px-2 py-2 text-right">
                  {player.longestWinStreak}
                </td>
                <td className="tnum px-2 py-2 text-right">
                  {percent(player.ceotCungRate)}
                </td>
                <td className="tnum px-2 py-2 text-right">
                  {player.dealerHolds}
                </td>
                <td className="tnum px-2 py-2 text-right">{player.ziMo}</td>
                <td className="tnum px-3 py-2 text-right">
                  {player.wins > 0 ? percent(player.ziMoShare) : '·'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Only worth showing once somebody has used the hand builder. */
function PatternSection({ players }: { players: PlayerStats[] }) {
  const withPatterns = players.filter(
    (player) => Object.keys(player.patternCounts).length > 0,
  );
  if (withPatterns.length === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-bold">Patterns</h2>
      <ul className="flex flex-col gap-2">
        {withPatterns.map((player) => {
          const top = Object.entries(player.patternCounts)
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
            .slice(0, 3);
          return (
            <li key={player.seat} className="tile px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: seatColor(player.seat) }}
                />
                {player.name}
              </p>
              <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                {top.map(([id, count]) => (
                  <span key={id}>
                    <Term id={`pattern:${id}`}>
                      {PATTERNS_BY_ID[id]?.nameEn ?? id}
                    </Term>
                    <span className="tnum" style={{ color: 'var(--muted)' }}>
                      {' '}
                      &times;{count}
                    </span>
                  </span>
                ))}
              </p>
              {player.signatureHand && (
                <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
                  Best built hand: {player.signatureHand.faan} faan
                  {player.signatureHand.isLimit ? ', a limit hand' : ''}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ByFaanTable({
  title,
  values,
  players,
}: {
  title: string;
  values: number[];
  players: {
    seat: Seat;
    name: string;
    tally: Record<number, number>;
    total: number;
  }[];
}) {
  // Only show faan values that actually came up, so the table stays narrow.
  // A value outside the current rules can still appear on an older hand.
  const seen = new Set<number>(values);
  for (const player of players) {
    for (const [faan, count] of Object.entries(player.tally)) {
      if (count > 0) seen.add(Number(faan));
    }
  }
  const columns = [...seen]
    .filter((faan) => players.some((player) => (player.tally[faan] ?? 0) > 0))
    .sort((a, b) => a - b);

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-bold">{title}</h2>
      {columns.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Nothing to show yet.
        </p>
      ) : (
        <div className="tile overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr style={{ color: 'var(--muted)' }}>
                <th
                  scope="col"
                  className="px-3 py-2 text-left text-xs font-semibold"
                >
                  Player
                </th>
                {columns.map((faan) => (
                  <th
                    key={faan}
                    scope="col"
                    className="tnum px-2 py-2 text-right text-xs font-semibold"
                  >
                    {faan}
                  </th>
                ))}
                <th
                  scope="col"
                  className="px-3 py-2 text-right text-xs font-semibold"
                >
                  All
                </th>
              </tr>
            </thead>
            <tbody>
              {players.map((player) => (
                <tr
                  key={player.seat}
                  style={{ borderTop: '1px solid var(--line)' }}
                >
                  <th
                    scope="row"
                    className="px-3 py-2 text-left font-normal whitespace-nowrap"
                  >
                    <span className="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ background: seatColor(player.seat) }}
                      />
                      <span className="font-semibold">{player.name}</span>
                    </span>
                  </th>
                  {columns.map((faan) => (
                    <td
                      key={faan}
                      className="tnum px-2 py-2 text-right"
                      style={
                        (player.tally[faan] ?? 0) === 0
                          ? { color: 'var(--muted)' }
                          : undefined
                      }
                    >
                      {player.tally[faan] || '·'}
                    </td>
                  ))}
                  <td className="tnum px-3 py-2 text-right font-bold">
                    {player.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
