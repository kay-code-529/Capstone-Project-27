import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import Field from '../components/ui/Field.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import FilterPanel from '../components/properties/FilterPanel.jsx';
import PropertyCard from '../components/properties/PropertyCard.jsx';
import { useProperties } from '../features/properties/useProperties.js';
import { useAppData } from '../state/AppDataProvider.jsx';
import A from '../state/actions.js';

const PAGE_SIZE = 12;

const EMPTY_FILTERS = {
  query: '',
  area: '',
  type: '',
  minPrice: '',
  maxPrice: '',
  bedrooms: 'any',
  verification: 'all',
  maxRisk: 'all',
};

const FILTER_KEYS = Object.keys(EMPTY_FILTERS);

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
  };
}

function pageFromParams(params) {
  const value = Number.parseInt(params.get('page') ?? '1', 10);
  return Number.isInteger(value) && value > 0 ? value : 1;
}

export default function BrowsePage() {
  const { state, dispatch } = useAppData();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [resultsRef] = useAutoAnimate();

  const filters = filtersFromParams(searchParams);
  const sort = searchParams.get('sort') || 'recommended';
  const page = pageFromParams(searchParams);
  const { data: results, pagination, facets, isLoading, isFetching, isPlaceholderData, isError, error, refetch } = useProperties({
    filters,
    sort,
    page,
    pageSize: PAGE_SIZE,
  });

  const areas = facets?.areas ?? [];
  const typeCounts = facets?.types ?? {};

  const totalItems = pagination?.totalItems ?? 0;
  const totalPages = pagination?.totalPages ?? 0;
  // Placeholder pagination belongs to the previous query, so it cannot judge this page.
  const pageOutOfRange = !isPlaceholderData && totalPages > 0 && page > totalPages;
  const displayPage = pageOutOfRange ? totalPages : page;

  useEffect(() => {
    if (!pageOutOfRange) return;
    const next = new URLSearchParams(searchParams);
    if (totalPages <= 1) next.delete('page');
    else next.set('page', String(totalPages));
    setSearchParams(next, { replace: true });
  }, [pageOutOfRange, totalPages, searchParams, setSearchParams]);

  const applyFilters = (nextFilters) => {
    const next = new URLSearchParams(searchParams);
    for (const key of FILTER_KEYS) {
      const value = nextFilters[key];
      if (!value || value === 'any' || value === 'all') next.delete(key);
      else next.set(key, value);
    }
    next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => setSearchParams(new URLSearchParams(), { replace: true });

  const changeSort = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'recommended') next.delete('sort');
    else next.set('sort', value);
    next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const goToPage = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value <= 1) next.delete('page');
    else next.set('page', String(value));
    setSearchParams(next);
  };

  const toggleSave = (id) => {
    dispatch({ type: state.savedPropertyIds.includes(id) ? A['PROPERTY/UNSAVE'] : A['PROPERTY/SAVE'], id });
  };

  const rangeStart = totalItems === 0 ? 0 : (displayPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(displayPage * PAGE_SIZE, totalItems);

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
        <strong>{isLoading ? 'Loading rentals' : `Showing ${totalItems} rentals`}</strong>
        {!isLoading && (
          <span>{`Showing ${rangeStart} - ${rangeEnd} of ${totalItems} rentals`}</span>
        )}
        <Field label="Sort by:" htmlFor="browse-sort" className="browse-toolbar__sort">
          <select id="browse-sort" value={sort} onChange={(event) => changeSort(event.target.value)}>
            {SORT_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="browse-layout">
        <aside id="browse-filters" className={`browse-filters ${filtersOpen ? 'browse-filters--open' : ''}`} aria-label="Property filters">
          <FilterPanel
            filters={filters}
            onChange={applyFilters}
            onClear={clearFilters}
            resultCount={totalItems}
            areas={areas}
            typeCounts={typeCounts}
          />
        </aside>

        <div className="browse-results" ref={resultsRef} aria-busy={isFetching ? 'true' : undefined}>
          {isLoading ? (
            <div className="browse-results__loading" role="status" aria-label="Loading rental listings">
              <div className="grid-3 browse-grid" aria-hidden="true">
                {Array.from({ length: 6 }, (_, index) => (
                  <Card key={index} className="property-card property-card--skeleton">
                    <Skeleton lines={5} />
                  </Card>
                ))}
              </div>
            </div>
          ) : isError ? (
            <ErrorState
              title="Rental listings could not be loaded"
              body={error?.message || 'Check your connection and try again.'}
              retry={<Button variant="secondary" onClick={() => refetch()}>Try again</Button>}
            />
          ) : results.length > 0 ? (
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
                <Button
                  variant="secondary"
                  onClick={() => applyFilters({ ...filters, minPrice: '', maxPrice: '' })}
                >
                  Increase your budget range.
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => applyFilters({ ...filters, bedrooms: 'any' })}
                >
                  Try fewer bedrooms or clear this filter.
                </Button>
                <Button onClick={clearFilters}>Clear filters and search</Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {!isLoading && totalPages > 1 && (
        <nav className="browse-pagination cluster" aria-label="Pagination">
          <Button
            variant="secondary"
            size="sm"
            disabled={displayPage <= 1 || isFetching}
            onClick={() => goToPage(displayPage - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={16} aria-hidden="true" /> Previous
          </Button>
          <span>Page {displayPage} of {totalPages}</span>
          <Button
            variant="secondary"
            size="sm"
            disabled={displayPage >= totalPages || isFetching}
            onClick={() => goToPage(displayPage + 1)}
            aria-label="Next page"
          >
            Next <ChevronRight size={16} aria-hidden="true" />
          </Button>
        </nav>
      )}

      <p className="browse-page__note">
        Trust scores are demonstration estimates derived from the sample records. Confirm current conditions before committing to any rental.
      </p>
    </div>
  );
}
