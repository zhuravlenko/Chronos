// codes for API (https://date.nager.at)
const REGIONS = {
  UA: 'Ukraine',
  PL: 'Poland',
  DE: 'Germany',
  GB: 'United Kingdom',
  US: 'United States',
  CA: 'Canada',
  FR: 'France',
  IT: 'Italy',
  ES: 'Spain',
  NL: 'Netherlands',
  CZ: 'Czechia',
  SK: 'Slovakia',
  RO: 'Romania',
  MD: 'Moldova',
  LT: 'Lithuania',
  LV: 'Latvia',
  EE: 'Estonia',
};

function isValidRegion(code) {
  return Object.hasOwn(REGIONS, code);
}

function regionList() {
  return Object.entries(REGIONS)
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

module.exports = { REGIONS, isValidRegion, regionList };
