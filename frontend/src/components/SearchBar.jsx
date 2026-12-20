import React, { useState } from 'react';

const CATEGORIES = ['', 'Electronics', 'Books', 'Accessories', 'Clothing', 'ID/Cards', 'Keys', 'Bags', 'Other'];

export default function SearchBar({ onSearch }) {
  const [query, setQuery]       = useState('');
  const [category, setCategory] = useState('');
  const [type, setType]         = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch({ q: query, category, type });
  };

  // Apply type/category filter immediately on dropdown change — no need to click Search
  const handleTypeChange = (e) => {
    const newType = e.target.value;
    setType(newType);
    onSearch({ q: query, category, type: newType });
  };

  const handleCategoryChange = (e) => {
    const newCat = e.target.value;
    setCategory(newCat);
    onSearch({ q: query, category: newCat, type });
  };

  const handleClear = () => {
    setQuery(''); setCategory(''); setType('');
    onSearch({});
  };

  return (
    <section className="search-section">
      <form onSubmit={handleSubmit}>
        <div className="search-bar">
          <input
            className="search-input"
            type="text"
            placeholder="Search for an item (e.g. laptop, calculator, bag)…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="search-btn">Search</button>
        </div>

        <div className="filter-row">
          <select className="filter-select" value={type} onChange={handleTypeChange}>
            <option value="">All types</option>
            <option value="lost">Lost items</option>
            <option value="found">Found items</option>
          </select>

          <select className="filter-select" value={category} onChange={handleCategoryChange}>
            <option value="">All categories</option>
            {CATEGORIES.filter(Boolean).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          {(query || category || type) && (
            <button
              type="button"
              className="filter-select"
              style={{ cursor: 'pointer', color: '#c0392b', borderColor: '#fde8e8', background: '#fde8e8' }}
              onClick={handleClear}
            >
              Clear filters
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
