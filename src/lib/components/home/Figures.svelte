<script lang="ts">
  import { onMount } from 'svelte';
  import { localToday, shortDate } from '#lib/dates.ts';
  import { daysBetween, type Board, type Reset } from '#lib/incidents.ts';

  let {
    board,
    built,
    changes,
    services,
    first
  }: { board: Board; built: string; changes: number; services: number; first: number } = $props();

  const labels: Record<Reset, string> = {
    'price-rise': 'since a price rise',
    ads: 'since new ads',
    loss: 'since something got taken away'
  };

  // the page is built ahead of time, so the counts catch up once it's open
  let opened = $state<string>();
  onMount(() => (opened = localToday()));

  const since = (date: string) => daysBetween(date, opened ?? built);
  const days = (count: number) => (count === 1 ? 'day' : 'days');
  const last = $derived(board.last!);
  const streak = $derived(since(last.date));
  const { best } = $derived(board);
</script>

<section class="figures" aria-label="The count so far">
  <a href={last.path}>
    <b>{streak}</b>
    <span>{days(streak)} since the last enshittification</span>
    <small>{last.serviceName}, {shortDate(last.date)}</small>
  </a>
  <a href="/the-wall">
    <b>{changes}</b>
    <span>enshittifications at {services} services</span>
    <small>Since {first}</small>
  </a>
  {#if streak > best.days}
    <a href="/the-wall">
      <b>{streak}</b>
      <span>days, the longest streak in five years</span>
      <small>This one. Don't get used to it</small>
    </a>
  {:else if best.ended}
    <a href={best.ended.path}>
      <b>{best.days}</b>
      <span>days, the longest streak in five years</span>
      <small>Until {best.ended.serviceName} ruined it</small>
    </a>
  {/if}
  <ul>
    {#each board.counters as { id, change } (id)}
      {@const count = since(change.date)}
      <li><a href={change.path}><b>{count}</b> {days(count)} {labels[id]}</a></li>
    {/each}
  </ul>
</section>

<style>
  .figures {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    border: var(--thick) solid var(--edge);
    border-top: 0;
    background: var(--tape) top / 100% var(--band) no-repeat var(--paper);
    padding-top: var(--band);

    & > a {
      display: grid;
      align-content: start;
      gap: var(--space-1);
      padding: var(--space-4) var(--space-5);
      text-decoration: none;

      & + a {
        border-left: var(--medium) solid var(--edge);
      }

      &:hover span {
        text-decoration: underline 2px;
      }
    }

    & > a b {
      font-family: var(--font-sign);
      font-size: clamp(3rem, 8vw, 5rem);
      line-height: 0.9;
    }

    & > a span {
      font-family: var(--font-sign);
      font-size: var(--text-md);
      font-weight: 700;
      line-height: 1.1;
    }
  }

  small {
    font-size: var(--text-sm);
    color: var(--ink-soft);
  }

  ul {
    grid-column: 1 / -1;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-6);
    padding: var(--space-3) var(--space-5);
    border-top: var(--medium) solid var(--edge);
    list-style: none;
    font-size: var(--text-sm);

    & a {
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }
  }

  @media (max-width: 40rem) {
    .figures {
      grid-template-columns: 1fr;

      & > a + a {
        border-left: 0;
        border-top: var(--medium) solid var(--edge);
      }
    }
  }
</style>
