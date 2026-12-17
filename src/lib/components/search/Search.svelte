<script lang="ts">
  import { goto } from '$app/navigation';
  import Pictogram from '#lib/components/Pictogram.svelte';
  import Combobox from './Combobox.svelte';
  import { createSearchIndexLoader, find, wallSearch, type Index } from '#lib/search.ts';

  let query = $state('');
  let index = $state.raw<Index>();
  const groups = $derived(index ? find(index, query) : []);

  const load = createSearchIndexLoader((found) => void (index = found));

  function go(href: string) {
    query = '';
    (document.activeElement as HTMLElement | null)?.blur();
    goto(href);
  }
</script>

<search class="search">
  <Combobox
    id="find"
    label="Find"
    placeholder="Netflix, paywall, Google…"
    bind:query
    {groups}
    onfocus={load}
    onpick={({ href }) => go(href)}
    onsubmit={(text) => text.trim() && go(wallSearch(text))}
  >
    {#snippet row(hit)}
      <span class="hit" class:change={hit.severity}>
        {#if hit.kind}
          <Pictogram kind={hit.kind} severity={hit.severity} status={hit.status} />
        {/if}
        <span class="label">{hit.label}</span>
        {#if hit.meta}<span class="meta">{hit.meta}</span>{/if}
      </span>
    {/snippet}
  </Combobox>
</search>

<style>
  .search {
    flex: 1 1 16rem;
    max-width: 26rem;
  }

  .hit {
    --sign-size: 1.25rem;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    font-size: var(--text-sm);
  }

  .label {
    flex: 1;
    min-width: 0;
    font-weight: 600;
  }

  .change .label {
    font-weight: 400;
  }

  .meta {
    flex: none;
    color: var(--ink-soft);
  }

  @media (max-width: 40rem) {
    .search {
      max-width: none;
    }

    .change {
      flex-wrap: wrap;

      & .label {
        flex-basis: calc(100% - var(--sign-size) - var(--space-2));
      }

      & .meta {
        margin-left: calc(var(--sign-size) + var(--space-2));
      }
    }
  }
</style>
