import { Search } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { GUEST_CATEGORY_LABELS, RSVP_STATUS_LABELS, SIDE_LABELS, toOptions } from '@/constants/labels';
import type { GuestFilters } from '@/utils/guests';

interface GuestFiltersBarProps {
  filters: GuestFilters;
  onChange: (filters: GuestFilters) => void;
}

const withAll = <T extends string>(label: string, labels: Record<T, string>) => [
  { value: 'all', label },
  ...toOptions(labels),
];

export function GuestFiltersBar({ filters, onChange }: GuestFiltersBarProps) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_repeat(3,minmax(0,11rem))]">
      <div className="relative sm:col-span-2 lg:col-span-1">
        <label htmlFor="guest-search" className="sr-only">
          Search guests
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
        />
        <Input
          id="guest-search"
          type="search"
          placeholder="Search by name, phone or email"
          className="pl-10"
          value={filters.search}
          onChange={(event) => {
            onChange({ ...filters, search: event.target.value });
          }}
        />
      </div>
      <Select
        aria-label="Filter by side"
        value={filters.side}
        options={withAll('Both sides', SIDE_LABELS)}
        onChange={(event) => {
          onChange({ ...filters, side: event.target.value as GuestFilters['side'] });
        }}
      />
      <Select
        aria-label="Filter by category"
        value={filters.category}
        options={withAll('All categories', GUEST_CATEGORY_LABELS)}
        onChange={(event) => {
          onChange({ ...filters, category: event.target.value as GuestFilters['category'] });
        }}
      />
      <Select
        aria-label="Filter by RSVP"
        value={filters.rsvpStatus}
        options={withAll('Any RSVP', RSVP_STATUS_LABELS)}
        onChange={(event) => {
          onChange({ ...filters, rsvpStatus: event.target.value as GuestFilters['rsvpStatus'] });
        }}
      />
    </div>
  );
}
