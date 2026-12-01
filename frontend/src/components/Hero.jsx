import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import JobSearchForm from './JobSearchForm';

const domains = ['Software engineering', 'Data & AI', 'Cloud, DevOps & security'];

export default function Hero() {
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const navigate = useNavigate();

  const handleSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('keyword', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    navigate(params.size ? `/jobs?${params}` : '/jobs');
  };

  return (
    <section className="home-masthead">
      <div className="home-intro">
        <h1>Find work that fits your skills</h1>
        <p>Browse open roles by skill, location, or field.</p>
        <JobSearchForm
          keyword={keyword} location={location}
          onKeywordChange={setKeyword} onLocationChange={setLocation} onSubmit={handleSearch}
        />
      </div>
      <nav className="city-index" aria-label="Bengaluru jobs">
        <h2>Bengaluru jobs</h2>
        {domains.map(domain => (
          <Link key={domain} to={`/jobs?${new URLSearchParams({ domain, location: 'Bengaluru' })}`}>
            {domain} <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        ))}
        <Link to="/jobs?location=Bengaluru&experienceLevel=Fresher">Fresher jobs <ArrowUpRight size={16} aria-hidden="true" /></Link>
        <Link to="/jobs?location=Bengaluru">All Bengaluru jobs <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </nav>
    </section>
  );
}
