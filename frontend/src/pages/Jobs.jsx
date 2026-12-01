import JobSearchForm from '../components/JobSearchForm';
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { jobService, savedJobService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import JobFilters from '../components/JobFilters';
import JobCard from '../components/JobCard';
import SortDropdown from '../components/SortDropdown';
import Pagination from '../components/Pagination';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import { Filter } from 'lucide-react';

const Jobs = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [savedJobIds, setSavedJobIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // Filters state initialized from URL query params
  const [filters, setFilters] = useState({
    keyword: searchParams.get('keyword') || '',
    location: searchParams.get('location') || '',
    jobType: searchParams.get('jobType') || '',
    experienceLevel: searchParams.get('experienceLevel') || '',
    minimumSalary: searchParams.get('minimumSalary') || '',
    skills: searchParams.get('skills') || '',
    domain: searchParams.get('domain') || '',
    sort: 'createdAt,desc',
    page: 0,
    size: 9,
  });

  const { isAuthenticated, isCandidate } = useAuth();

  useEffect(() => {
    fetchJobs();
  }, [filters]);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      setError('');
      
      const [sortBy, sortDir] = filters.sort.split(',');
      const params = {
        keyword: filters.keyword || undefined,
        location: filters.location || undefined,
        jobType: filters.jobType || undefined,
        experienceLevel: filters.experienceLevel || undefined,
        minimumSalary: filters.minimumSalary ? parseFloat(filters.minimumSalary) : undefined,
        skills: filters.skills || undefined,
        domain: filters.domain || undefined,
        page: filters.page,
        size: filters.size,
        sortBy,
        sortDir
      };

      const res = await jobService.searchJobs(params);
      const data = res.data.data;
      setJobs(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
      setCurrentPage(data.page || 0);

      // Fetch saved jobs to mark bookmarked items
      if (isAuthenticated && isCandidate) {
        try {
          const savedRes = await savedJobService.getSavedJobs();
          const ids = new Set((savedRes.data.data || []).map(s => s.job.id));
          setSavedJobIds(ids);
        } catch (e) {
          // ignore
        }
      }
    } catch (err) {
      console.error('Error searching jobs', err);
      setError('Unable to load jobs right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (newFilterValues) => {
    setFilters(prev => ({ ...prev, ...newFilterValues }));
  };

  const handleClearFilters = () => {
    setFilters({
      keyword: '',
      location: '',
      jobType: '',
      experienceLevel: '',
      minimumSalary: '',
      skills: '',
      domain: '',
      sort: 'createdAt,desc',
      page: 0,
      size: 9,
    });
    setSearchParams({});
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters(prev => ({ ...prev, page: 0 }));
  };

  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
      
      <section className="jobs-masthead">
        <h1>Browse jobs</h1>
        <JobSearchForm
          keyword={filters.keyword}
          location={filters.location}
          onKeywordChange={keyword => handleFilterChange({ keyword, page: 0 })}
          onLocationChange={location => handleFilterChange({ location, page: 0 })}
          onSubmit={handleSearchSubmit}
        />
      </section>

      {/* Mobile Filter Toggle Button */}
      <div className="mobile-filter-btn-container" style={{ marginBottom: '1.5rem', display: 'none' }}>
        <button
          aria-expanded={showMobileFilters}
          aria-controls="job-filters"
          onClick={() => setShowMobileFilters(!showMobileFilters)}
          className="btn btn-outline"
          style={{ width: '100%', justifyContent: 'center', gap: '0.5rem', fontWeight: 700, padding: '0.75rem' }}
        >
          <Filter size={18} color="var(--primary)" />
          {showMobileFilters ? 'Hide Filters' : 'Filter Jobs'}
        </button>
      </div>

      {/* 2. Main Workspace Layout */}
      <div className="jobs-layout-grid">
        
        {/* Left Filter Sidebar */}
        <div id="job-filters" className={`filters-sidebar ${showMobileFilters ? 'mobile-visible' : ''}`}>
          <JobFilters
            filters={filters}
            onFilterChange={(newVals) => {
              handleFilterChange(newVals);
              setShowMobileFilters(false);
            }}
            onClearFilters={() => {
              handleClearFilters();
              setShowMobileFilters(false);
            }}
          />
        </div>

        {/* Right Job Results Workspace */}
        <div>
          {/* Header Bar: Job Count & Sorting Dropdown */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>
                {loading ? 'Searching...' : `${totalElements} ${totalElements === 1 ? 'Job Found' : 'Jobs Found'}`}
              </h2>
              {filters.keyword && (
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Matching keyword: "<strong>{filters.keyword}</strong>"
                </span>
              )}
            </div>

            <SortDropdown
              value={filters.sort}
              onChange={(val) => setFilters({ ...filters, sort: val, page: 0 })}
            />
          </div>

          {/* Results Grid / Skeleton / Error / Empty State */}
          {loading ? (
            <LoadingSkeleton />
          ) : error ? (
            <div className="card" style={{ padding: '2rem', textAlign: 'center', background: '#ffe4e6', color: '#be123c', borderRadius: '16px' }}>
              <p style={{ fontWeight: 700, marginBottom: '1rem' }}>{error}</p>
              <button onClick={fetchJobs} className="btn btn-primary btn-sm">Try Again</button>
            </div>
          ) : jobs.length === 0 ? (
            <EmptyState onClearFilters={handleClearFilters} />
          ) : (
            <div>
              <div className="job-listings">
                {jobs.map(job => (
                  <JobCard key={job.id} job={job} isSavedInitial={savedJobIds.has(job.id)} />
                ))}
              </div>

              {/* Pagination Controls */}
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(page) => setFilters({ ...filters, page })}
              />
            </div>
          )}
        </div>

      </div>

    </div>
  );
};

export default Jobs;
