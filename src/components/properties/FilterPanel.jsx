import { useEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';

const TYPE_OPTIONS = ['Apartment / Flat', 'Self-Contained House', 'Studio / Chamber & Hall'];
const BEDROOM_OPTIONS = [['any', 'Any'], ['1', '1 Bed'], ['2', '2 Beds'], ['3', '3 Beds'], ['4', '4+ Beds']];
const VERIFICATION_OPTIONS = [
  ['inspected', 'Physically inspected only'],
  ['idChecked', 'In-person landlord ID checked'],
  ['metersTested', 'Water & electricity meter tested'],
];
const RISK_OPTIONS = [
  ['all', 'All Risk Levels'],
  ['low', 'Low Risk Only (Trust Score 85+)'],
  ['mediumLow', 'Medium & Low Risk'],
];
const PRICE_CEILING = 10000;
const PRICE_STEP = 100;

function money(value) {
  return Number(value).toLocaleString('en-GH');
}

function splitList(value) {
  return value && value !== 'all' ? value.split(',') : [];
}

function toggleIn(value, option) {
  const selected = splitList(value);
  return (selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]).join(',');
}

/** Two native range inputs; the URL only changes when a thumb is released. */
function PriceSlider({ filters, onCommit }) {
  const low = Number(filters.minPrice) || 0;
  const high = Number(filters.maxPrice) || PRICE_CEILING;
  const [range, setRange] = useState([low, high]);

  useEffect(() => setRange([low, high]), [low, high]);

  const commit = () => onCommit({
    minPrice: range[0] > 0 ? String(range[0]) : '',
    maxPrice: range[1] < PRICE_CEILING ? String(range[1]) : '',
  });
  const props = {
    type: 'range',
    min: 0,
    max: PRICE_CEILING,
    step: PRICE_STEP,
    onPointerUp: commit,
    onKeyUp: commit,
  };

  return (
    <div
      className="price-slider"
      style={{ '--low': `${(range[0] / PRICE_CEILING) * 100}%`, '--high': `${(range[1] / PRICE_CEILING) * 100}%` }}
    >
      <input
        {...props}
        aria-label="Lowest rent"
        value={range[0]}
        onChange={(event) => setRange([Math.min(Number(event.target.value), range[1] - PRICE_STEP), range[1]])}
      />
      <input
        {...props}
        aria-label="Highest rent"
        value={range[1]}
        onChange={(event) => setRange([range[0], Math.max(Number(event.target.value), range[0] + PRICE_STEP)])}
      />
    </div>
  );
}

/** The active filters as removable chips, shown above the results. */
export function ActiveChips({ filters, onChange }) {
  const set = (key, value) => onChange({ ...filters, [key]: value });
  const chips = [];
  const add = (key, label, clear) => chips.push({ key, label, clear });

  if (filters.query) add('query', `“${filters.query}”`, () => set('query', ''));
  if (filters.minPrice) add('minPrice', `From GH₵ ${money(filters.minPrice)}`, () => set('minPrice', ''));
  if (filters.maxPrice) add('maxPrice', `Under GH₵ ${money(filters.maxPrice)}`, () => set('maxPrice', ''));
  for (const area of splitList(filters.area)) add(`area-${area}`, area, () => set('area', toggleIn(filters.area, area)));
  if (filters.type) add('type', filters.type, () => set('type', ''));
  if (filters.bedrooms && filters.bedrooms !== 'any') {
    add('bedrooms', BEDROOM_OPTIONS.find(([value]) => value === filters.bedrooms)?.[1], () => set('bedrooms', 'any'));
  }
  for (const check of splitList(filters.verification)) {
    add(
      `check-${check}`,
      VERIFICATION_OPTIONS.find(([value]) => value === check)?.[1] || check,
      () => set('verification', toggleIn(filters.verification, check) || 'all'),
    );
  }
  if (filters.maxRisk && filters.maxRisk !== 'all') {
    add('maxRisk', RISK_OPTIONS.find(([value]) => value === filters.maxRisk)?.[1] || filters.maxRisk, () => set('maxRisk', 'all'));
  }
  if (chips.length === 0) return null;

  return (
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
  );
}

export default function FilterPanel({ filters, onChange, onClear, onApply, areas = [], typeCounts = {} }) {
  const set = (key, value) => onChange({ ...filters, [key]: value });
  const selectedAreas = splitList(filters.area);
  const selectedChecks = splitList(filters.verification);
  // A searched area with no listings still needs a control to clear it.
  const shownAreas = [
    ...areas,
    ...selectedAreas.filter((area) => !areas.some(({ value }) => value === area)).map((value) => ({ value, count: null })),
  ];

  return (
    <form className="filter-panel" onSubmit={(event) => { event.preventDefault(); onApply?.(); }}>
      <div className="filter-panel__header">
        <h2><SlidersHorizontal size={18} aria-hidden="true" /> Filters</h2>
        <button type="button" className="link-button" onClick={onClear}>Clear filters</button>
      </div>

      <Field label="Search an area" htmlFor="filter-query">
        <input id="filter-query" type="search" placeholder="Area, street or title" value={filters.query} onChange={(event) => set('query', event.target.value)} />
      </Field>

      <fieldset className="filter-group">
        <legend>Price Range (GH₵ / month)</legend>
        <div className="filter-group__pair">
          <Field label="MIN" htmlFor="filter-min-price">
            <input id="filter-min-price" type="number" min="0" inputMode="numeric" value={filters.minPrice} onChange={(event) => set('minPrice', event.target.value)} />
          </Field>
          <Field label="MAX" htmlFor="filter-max-price">
            <input id="filter-max-price" type="number" min="0" inputMode="numeric" aria-label="Maximum price" value={filters.maxPrice} onChange={(event) => set('maxPrice', event.target.value)} />
          </Field>
        </div>
        <PriceSlider filters={filters} onCommit={(prices) => onChange({ ...filters, ...prices })} />
      </fieldset>

      <fieldset className="filter-group">
        <legend>Area / Neighborhood</legend>
        {shownAreas.length === 0 && <p className="form-note">No areas listed yet.</p>}
        {shownAreas.map(({ value, count }) => (
          <label key={value} className="filter-option">
            <input type="checkbox" checked={selectedAreas.includes(value)} onChange={() => set('area', toggleIn(filters.area, value))} />
            <span>{value}</span>{' '}
            {count !== null && <span className="filter-option__count">({count})</span>}
          </label>
        ))}
      </fieldset>

      <fieldset className="filter-group">
        <legend>Property Type</legend>
        {['', ...TYPE_OPTIONS].map((type) => (
          <label key={type || 'all'} className="filter-option">
            <input type="radio" name="filter-type" checked={filters.type === type} onChange={() => set('type', type)} />
            <span>{type || 'All Types'}</span>{' '}
            {type && <span className="filter-option__count">({typeCounts[type] || 0})</span>}
          </label>
        ))}
      </fieldset>

      <fieldset className="filter-group">
        <legend>Bedrooms</legend>
        <div className="filter-segments">
          {BEDROOM_OPTIONS.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={filters.bedrooms === value} onClick={() => set('bedrooms', value)}>{label}</button>
          ))}
        </div>
      </fieldset>

      <fieldset className="filter-group">
        <legend>Verification Status</legend>
        {VERIFICATION_OPTIONS.map(([value, label]) => (
          <label key={value} className="filter-option">
            <input
              type="checkbox"
              checked={selectedChecks.includes(value)}
              onChange={() => set('verification', toggleIn(filters.verification, value) || 'all')}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="filter-group">
        <legend>Maximum Risk Level</legend>
        {RISK_OPTIONS.map(([value, label]) => (
          <label key={value} className="filter-option">
            <input type="radio" name="filter-risk" checked={filters.maxRisk === value} onChange={() => set('maxRisk', value)} />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>

      <Button type="submit">Apply Filters</Button>
    </form>
  );
}
