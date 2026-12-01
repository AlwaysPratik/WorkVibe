import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = ({ currentPage, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;

  const getVisiblePages = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i);
    }
    const pages = new Set([0, totalPages - 1, currentPage, currentPage - 1, currentPage + 1]);
    return Array.from(pages)
      .filter((p) => p >= 0 && p < totalPages)
      .sort((a, b) => a - b);
  };

  const visiblePages = getVisiblePages();

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.4rem', marginTop: '2.5rem', flexWrap: 'wrap' }}>
      <button
        disabled={currentPage === 0}
        onClick={() => onPageChange(currentPage - 1)}
        className="btn btn-outline btn-sm"
        style={{ padding: '0.4rem 0.75rem', gap: '0.2rem', opacity: currentPage === 0 ? 0.5 : 1 }}
      >
        <ChevronLeft size={16} /> Previous
      </button>

      {visiblePages.map((p, idx) => (
        <React.Fragment key={p}>
          {idx > 0 && p - visiblePages[idx - 1] > 1 && (
            <span style={{ padding: '0 0.25rem', color: 'var(--text-muted)', fontWeight: 700 }}>...</span>
          )}
          <button
            onClick={() => onPageChange(p)}
            className={`btn btn-sm ${currentPage === p ? 'btn-primary' : 'btn-outline'}`}
            style={{ width: '34px', height: '34px', padding: 0, justifyContent: 'center', fontWeight: 700 }}
          >
            {p + 1}
          </button>
        </React.Fragment>
      ))}

      <button
        disabled={currentPage === totalPages - 1}
        onClick={() => onPageChange(currentPage + 1)}
        className="btn btn-outline btn-sm"
        style={{ padding: '0.4rem 0.75rem', gap: '0.2rem', opacity: currentPage === totalPages - 1 ? 0.5 : 1 }}
      >
        Next <ChevronRight size={16} />
      </button>
    </div>
  );
};

export default Pagination;
