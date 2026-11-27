import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';

const TYPE_OPTIONS = ['Apartment / Flat', 'Self-Contained House', 'Studio / Chamber & Hall'];

const BEDROOM_OPTIONS = [
  ['any', 'Any'],
  ['1', '1 Bed'],
  ['2', '2 Beds'],
  ['3', '3 Beds'],
  ['4+', '4+ Beds'],
];

const VERIFICATION_OPTIONS = [
  ['all', 'All verification states'],
  ['inspected', 'Physically inspected only'],
  ['idChecked', 'In-person landlord ID checked'],
  ['metersTested', 'Water & electricity meter tested'],
];

const RISK_OPTIONS = [
  ['all', 'All Risk Levels'],
  ['low', 'Low Risk Only (Trust Score 85+)'],
  ['mediumLow', 'Medium & Low Risk'],
];

function money(value) {
  return Number(value).toLocaleString('en-GH');
}

export default function FilterPanel({ filters, onChange, onClear, resultCount, areas = [], typeCounts = {} }) {
  const set = (key, value) => onChange({ ...filters, [key]: value });

  const chips = [];
  if (filters.query) chips.push({ key: 'query', label: `“${filters.query}”`, clear: () => set('query', '') });
  if (filters.minPrice) chips.push({ key: 'minPrice', label: `From GH₵ ${money(filters.minPrice)}`, clear: () => set('minPrice', '') });
  if (filters.maxPrice) chips.push({ key: 'maxPrice', label: `Under GH₵ ${money(filters.maxPrice)}`, clear: () => set('maxPrice', '') });
  if (filters.area) chips.push({ key: 'area', label: filters.area, clear: () => set('area', '') });
  if (filters.type) chips.push({ key: 'type', label: filters.type, clear: () => set('type', '') });
  if (filters.bedrooms && filters.bedrooms !== 'any') {
    chips.push({ key: 'bedrooms', label: `${filters.bedrooms} Beds`, clear: () => set('bedrooms', 'any') });
  }
  if (filters.verification && filters.verification !== 'all') {
    chips.push({ key: 'verification', label: VERIFICATION_OPTIONS.find(([value]) => value === filters.verification)?.[1] || filters.verification, clear: () => set('verification', 'all') });
  }
  if (filters.maxRisk && filters.maxRisk !== 'all') {
    chips.push({ key: 'maxRisk', label: RISK_OPTIONS.find(([value]) => value === filters.maxRisk)?.[1] || filters.maxRisk, clear: () => set('maxRisk', 'all') });
  }

  return (
    <form className="filter-panel stack" onSubmit={(event) => event.preventDefault()}>
      <div className="cluster filter-panel__header">
        <h2>Filters</h2>
        <span className="filter-panel__count">{resultCount} results</span>
        <button type="button" className="link-button" onClick={onClear}>Clear filters</button>
      </div>

      {chips.length > 0 && (
        <ul className="active-chips" aria-label="Active filters">
          {chips.map((chip) => (
            <li key={chip.key}>
              <button type="button" className="chip" onClick={chip.clear}>
                {chip.label} <span aria-hidden="true">✕</span>
                <span className="visually-hidden">Remove filter</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Field label="Search an area" htmlFor="filter-query">
        <input id="filter-query" type="search" placeholder="Search an area" value={filters.query} onChange={(event) => set('query', event.target.value)} />
      </Field>

      <fieldset className="filter-group">
        <legend>Price Range (GH₵ / month)</legend>
        <div className="grid-2">
          <Field label="MIN" htmlFor="filter-min-price">
            <input id="filter-min-price" type="number" min="0" value={filters.minPrice} onChange={(event) => set('minPrice', event.target.value)} />
          </Field>
          <Field label="MAX" htmlFor="filter-max-price">
            <input id="filter-max-price" type="number" min="0" aria-label="Maximum price" value={filters.maxPrice} onChange={(event) => set('maxPrice', event.target.value)} />
          </Field>
        </div>
      </fieldset>

      <Field label="Area / Neighborhood" htmlFor="filter-area">
        <select id="filter-area" value={filters.area} onChange={(event) => set('area', event.target.value)}>
          <option value="">All Areas</option>
          {areas.map(({ value, count }) => (
            <option key={value} value={value}>{value} ({count})</option>
          ))}
        </select>
      </Field>

      <Field label="Property Type" htmlFor="filter-type">
        <select id="filter-type" value={filters.type} onChange={(event) => set('type', event.target.value)}>
          <option value="">All Types</option>
          {TYPE_OPTIONS.map((type) => (
            <option key={type} value={type}>{type} ({typeCounts[type] || 0})</option>
          ))}
        </select>
      </Field>

      <Field label="Bedrooms" htmlFor="filter-bedrooms">
        <select id="filter-bedrooms" value={filters.bedrooms} onChange={(event) => set('bedrooms', event.target.value)}>
          {BEDROOM_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </Field>

      <Field label="Verification Status" htmlFor="filter-verification">
        <select id="filter-verification" value={filters.verification} onChange={(event) => set('verification', event.target.value)}>
          {VERIFICATION_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </Field>

      <Field label="Maximum Risk Level" htmlFor="filter-risk">
        <select id="filter-risk" value={filters.maxRisk} onChange={(event) => set('maxRisk', event.target.value)}>
          {RISK_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </Field>

      <Button type="submit" variant="secondary">Apply Filters</Button>
    </form>
  );
}
