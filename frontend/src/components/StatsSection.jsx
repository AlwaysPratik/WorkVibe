import { useEffect, useState } from 'react';
import { homeService } from '../services/api';

const metrics = {
  totalJobs: 'Open jobs',
  totalCompanies: 'Companies',
  internships: 'Internships',
  activeRecruiters: 'Active recruiters',
};

const numberFormat = new Intl.NumberFormat('en-IN');

export default function StatsSection() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;
    homeService.getHomeStats()
      .then(response => {
        if (active) setStats(response.data?.data ?? null);
      })
      .catch(error => console.error('Error loading job board statistics', error));
    return () => { active = false; };
  }, []);

  if (!stats) return null;

  return (
    <dl className="board-stats" aria-label="WorkVibe statistics">
      {Object.entries(metrics).map(([key, label]) => (
        <div key={key}>
          <dt>{label}</dt>
          <dd>{numberFormat.format(stats[key] ?? 0)}</dd>
        </div>
      ))}
    </dl>
  );
}
