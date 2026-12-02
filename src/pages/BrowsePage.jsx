import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import { ArrowRight, ChevronLeft } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import FilterPanel, { ActiveChips } from '../components/properties/FilterPanel.jsx';
import PropertyCard from '../components/properties/PropertyCard.jsx';
import { useProperties } from '../features/properties/useProperties.js';
import { useSaveToggle } from '../features/renter/useSavedHomes.js';
import ActionError from '../components/ui/ActionError.jsx';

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

const QUICK_FILTERS = [
  ['All listings', EMPTY_FILTERS],
  ['Low scam risk', { ...EMPTY_FILTERS, maxRisk: 'low' }],
  ['ID checked', { ...EMPTY_FILTERS, verification: 'idChecked' }],
  ['Meters tested', { ...EMPTY_FILTERS, verification: 'metersTested' }],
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

/** At most five page numbers, centred on the current page. */
function pageWindow(page, total) {
  const start = Math.max(1, Math.min(page - 2, total - 4));
  return Array.from({ length: Math.min(5, total) }, (_, index) => start + index);
}

export default function BrowsePage() {
  const { savedIds, toggle, error: saveError } = useSaveToggle();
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
  const activeCount = FILTER_KEYS.filter((key) => filters[key] !== EMPTY_FILTERS[key]).length;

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

  const rangeStart = totalItems === 0 ? 0 : (displayPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(displayPage * PAGE_SIZE, totalItems);

  return (
    <>
      <div className="page-header">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link><span aria-hidden="true">›</span><span aria-current="page">Browse Listings</span>
          </nav>
          <div className="page-header__row">
            <div>
              <h1>Rental Listings in Greater Accra</h1>
              <p>Compare inspected homes, landlord checks, and clearly marked audit risks.</p>
            </div>
            {results.some((property) => property.isSample) && (
              <span className="page-header__chip">Includes sample listings</span>
            )}
          </div>
        </div>
      </div>

      <div className="container browse-page">
        <ActionError error={saveError} />

        <div className="quick-filters" role="group" aria-label="Quick filters">
          {QUICK_FILTERS.map(([label, preset]) => (
            <button
              key={label}
              type="button"
              className="quick-filter"
              aria-pressed={FILTER_KEYS.every((key) => filters[key] === preset[key])}
              onClick={() => applyFilters(preset)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="browse-layout">
          <aside id="browse-filters" className={`browse-filters ${filtersOpen ? 'browse-filters--open' : ''}`} aria-label="Property filters">
            <FilterPanel
              filters={filters}
              onChange={applyFilters}
              onClear={clearFilters}
              onApply={() => setFiltersOpen(false)}
              areas={areas}
              typeCounts={typeCounts}
            />
          </aside>

          <div className="browse-results" ref={resultsRef} aria-busy={isFetching ? 'true' : undefined}>
            <div className="browse-toolbar">
              <button
                type="button"
                className="btn btn--secondary btn--sm browse-toolbar__toggle"
                aria-expanded={filtersOpen}
                aria-controls="browse-filters"
                onClick={() => setFiltersOpen((open) => !open)}
              >
                Filters{activeCount > 0 ? ` (${activeCount})` : ''}
              </button>
              <strong role="status">{isLoading ? 'Loading rentals' : `Showing ${totalItems} rentals`}</strong>
              <ActiveChips filters={filters} onChange={applyFilters} />
              <label className="browse-toolbar__sort">
                <span>Sort by:</span>
                <select value={sort} onChange={(event) => changeSort(event.target.value)}>
                  {SORT_OPTIONS.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
            </div>

            {isLoading ? (
              <div className="browse-results__loading" role="status" aria-label="Loading rental listings">
                <div className="browse-grid" aria-hidden="true">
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
              <div className="browse-grid">
                {results.map((property) => (
                  <PropertyCard
                    key={property.id}
                    property={property}
                    isSaved={savedIds.has(property.id)}
                    onSave={toggle}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-state" role="status">
                <h2>No homes match yet</h2>
                <p>Try widening your budget or removing a filter to see more listings.</p>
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

            {!isLoading && totalItems > 0 && (
              <div className="browse-pagination">
                <span>Showing {rangeStart} - {rangeEnd} of {totalItems} rentals</span>
                {totalPages > 1 && (
                  <nav aria-label="Pagination">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={displayPage <= 1 || isFetching}
                      onClick={() => goToPage(displayPage - 1)}
                      aria-label="Previous page"
                    >
                      <ChevronLeft size={16} aria-hidden="true" />
                    </Button>
                    {pageWindow(displayPage, totalPages).map((value) => (
                      <Button
                        key={value}
                        variant={value === displayPage ? 'primary' : 'secondary'}
                        size="sm"
                        aria-label={`Page ${value}`}
                        aria-current={value === displayPage ? 'page' : undefined}
                        onClick={() => goToPage(value)}
                      >
                        {value}
                      </Button>
                    ))}
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={displayPage >= totalPages || isFetching}
                      onClick={() => goToPage(displayPage + 1)}
                      aria-label="Next page"
                    >
                      Next <ArrowRight size={16} aria-hidden="true" />
                    </Button>
                  </nav>
                )}
              </div>
            )}
          </div>
        </div>

        <p className="browse-page__note">
          Trust scores are estimates calculated from each listing&apos;s record. Confirm current conditions before committing to any rental.
        </p>
      </div>
    </>
  );
}
