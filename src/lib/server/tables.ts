import { csv } from '#lib/csv.ts';
import { launched, stepsBy } from '#lib/prices.ts';
import { data } from '#lib/server/data.ts';
import { absolute } from '#lib/site.ts';

const columns = {
  changes:
    'service id date date_kind effective category severity status title what_changed user_impact regions url sources',
  sources: 'service change url publisher kind published archive quote',
  prices: 'service plan name region currency billing date price change source',
  services: 'service name company url wikipedia crw changes',
  companies: 'id name url wikipedia'
};

const table = (name: keyof typeof columns, records: object[]) =>
  csv(columns[name].split(' '), records);

export const changesCsv = () =>
  table(
    'changes',
    data().changes.map((change) => ({
      ...change,
      regions: change.regions?.join(' '),
      url: absolute(change.path),
      sources: [...new Set(change.sources.map(({ url }) => url))].join(' ')
    }))
  );

/** Every table the dataset ships, as CSV */
export function tables() {
  const { built, changes, companies, plans, services } = data();
  return {
    changes: changesCsv(),
    sources: table(
      'sources',
      changes.flatMap(({ service, id, sources }) =>
        sources.map((source) => ({ service, change: id, ...source }))
      )
    ),
    prices: table(
      'prices',
      launched(plans, built).flatMap((plan) =>
        stepsBy(plan, built).map((step) => ({
          ...plan,
          plan: plan.id,
          ...step,
          source: step.change ? undefined : plan.source.url
        }))
      )
    ),
    services: table(
      'services',
      services.map((service) => ({ ...service, changes: service.changes.length }))
    ),
    companies: table('companies', companies)
  };
}
