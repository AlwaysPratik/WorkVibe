import { MapPin, Search } from 'lucide-react';

export default function JobSearchForm({ keyword, location, onKeywordChange, onLocationChange, onSubmit }) {
  return (
    <form className="job-search" role="search" onSubmit={onSubmit}>
      <label>
        Job title or skill
        <span className="job-search-field">
          <Search size={18} aria-hidden="true" />
          <input value={keyword} onChange={e => onKeywordChange(e.target.value)} placeholder="e.g. Backend engineer" />
        </span>
      </label>
      <label>
        Location
        <span className="job-search-field">
          <MapPin size={18} aria-hidden="true" />
          <input value={location} onChange={e => onLocationChange(e.target.value)} placeholder="e.g. Bengaluru" />
        </span>
      </label>
      <button type="submit" className="btn btn-primary">Search jobs</button>
    </form>
  );
}
