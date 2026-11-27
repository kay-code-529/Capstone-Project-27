import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Field from '../components/ui/Field.jsx';
import FilterPanel from '../components/properties/FilterPanel.jsx';
import PropertyCard from '../components/properties/PropertyCard.jsx';
import { useAppData } from '../state/AppDataProvider.jsx';
import A from '../state/actions.js';
import { filterProperties, formatRent, sortProperties } from '../utils/propertyUtils.js';

const EMPTY_FILTERS = {
  query: '',
  area: '',
  type: '',
  minPrice: '',
  maxPrice: '',
  bedrooms: 'any',
  verification: 'all',
  maxRisk: 'all',
  savedOnly: false,
};

const SORT_OPTIONS = [
  ['recommended', 'Recommended'],
  ['priceAsc', 'Price: low to high'],
  ['priceDesc', 'Price: high to low'],
  ['trustDesc', 'Highest trust score'],
  ['newest', 'Newest'],
];

function normaliseType(type) {
  return type === 'Apartment' ? 'Apartment / Flat' : type || '';
}

function filtersFromParams(params) {
  return {
    ...EMPTY_FILTERS,
    query: params.get('query') || '',
    area: params.get('area') || '',
    type: normaliseType(params.get('type')),
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    bedrooms: params.get('bedrooms') || 'any',
    verification: params.get('verification') || 'all',
    maxRisk: params.get('maxRisk') || 'all',
    savedOnly: params.get('savedOnly') === 'true',
  };
}

export default function BrowsePage() {
  const { state, dispatch } = useAppData();
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => filtersFromParams(searchParams));
  const [sort, setSort] = useState(() => searchParams.get('sort') || 'recommended');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { areas, typeCounts } = useMemo(() => {
    const areaCounts = new Map();
    const countsByType = {};
    state.properties.forEach((property) => {
      areaCounts.set(property.area, (areaCounts.get(property.area) || 0) + 1);
      countsByType[property.type] = (countsByType[property.type] || 0) + 1;
    });
    return {
      areas: [...areaCounts.entries()]
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value)),
      typeCounts: countsByType,
    };
  }, [state.properties]);

  const results = useMemo(() => {
    const matched = filterProperties(state.properties, { ...filters, savedIds: state.savedPropertyIds });
    return sortProperties(matched, sort);
  }, [state.properties, state.savedPropertyIds, filters, sort]);

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    setSort('recommended');
  };

  const toggleSave = (id) => {
    dispatch({ type: state.savedPropertyIds.includes(id) ? A['PROPERTY/UNSAVE'] : A['PROPERTY/SAVE'], id });
  };

  return (
    <div className="container browse-page section stack">
      <header className="browse-page__heading">
        <h1>Rental Listings in Greater Accra</h1>
        <p>Compare inspected homes, landlord checks, and clearly marked audit risks.</p>
        <p className="browse-page__meta">Sample listings · Updated today</p>
      </header>

      <div className="browse-toolbar cluster">
        <button
          type="button"
          className="btn btn--secondary btn--sm browse-toolbar__toggle"
          aria-expanded={filtersOpen}
          aria-controls="browse-filters"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          Filters
        </button>
        <strong>{`Showing ${results.length} rentals`}</strong>
        <span>{`Showing 1 - ${results.length} of ${results.length} rentals`}</span>
        <Field label="Sort by:" htmlFor="browse-sort" className="browse-toolbar__sort">
          <select id="browse-sort" value={sort} onChange={(event) => setSort(event.target.value)}>
            {SORT_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="browse-layout">
        <aside id="browse-filters" className={`browse-filters ${filtersOpen ? 'browse-filters--open' : ''}`} aria-label="Property filters">
          <FilterPanel filters={filters} onChange={setFilters} onClear={clearFilters} resultCount={results.length} areas={areas} typeCounts={typeCounts} />
        </aside>

        <div className="browse-results">
          {results.length > 0 ? (
            <div className="grid-3 browse-grid">
              {results.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  isSaved={state.savedPropertyIds.includes(property.id)}
                  onSave={toggleSave}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state" role="status">
              <h2>No homes match yet</h2>
              <p>Try widening your budget or removing a filter to see more sample listings.</p>
              <div className="cluster">
                <Button variant="secondary" onClick={() => setFilters((current) => ({ ...current, maxPrice: current.maxPrice === '6000' ? '' : '6000' }))}>
                  Increase your budget range.
                </Button>
                <Button variant="secondary" onClick={() => setFilters((current) => ({ ...current, bedrooms: 'any' }))}>
                  Try fewer bedrooms or clear this filter.
                </Button>
                <Button onClick={clearFilters}>Clear filters and search</Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="browse-page__note">
        Trust scores are demonstration estimates derived from the sample records. Highest priced sample: {formatRent(Math.max(...state.properties.map((property) => property.monthlyRent)))} / month.
      </p>
    </div>
  );
}
