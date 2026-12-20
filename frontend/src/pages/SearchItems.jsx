import React, { useState, useEffect } from 'react';
import SearchBar from '../components/SearchBar';
import ItemCard from '../components/ItemCard';
import api from '../api/axios';

export default function SearchItems() {
  const [lostItems, setLostItems]   = useState([]);
  const [foundItems, setFoundItems] = useState([]);
  const [loading, setLoading]       = useState(false);
  const [activeType, setActiveType] = useState('all');
  const [searched, setSearched]     = useState(false);

  const fetchItems = async ({ q = '', category = '', type = '' } = {}) => {
    setLoading(true);
    setSearched(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (category) params.set('category', category);

      // Only fetch the type(s) the user asked for
      const fetchLost  = !type || type === 'lost';
      const fetchFound = !type || type === 'found';

      const [lostRes, foundRes] = await Promise.all([
        fetchLost  ? api.get(`/items/lost?${params}`)  : Promise.resolve({ data: [] }),
        fetchFound ? api.get(`/items/found?${params}`) : Promise.resolve({ data: [] }),
      ]);

      setLostItems(fetchLost && Array.isArray(lostRes.data) ? lostRes.data : []);
      setFoundItems(fetchFound && Array.isArray(foundRes.data) ? foundRes.data : []);
      setActiveType(type || 'all');
    } catch {
      setLostItems([]);
      setFoundItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchItems(); }, []);

  const totalCount = lostItems.length + foundItems.length;

  return (
    <>
      <SearchBar onSearch={fetchItems} />

      <div className="page">
        {loading ? (
          <div className="loading">Searching…</div>
        ) : (
          <>
            {searched && totalCount > 0 && (
              <p className="text-muted mb-16" style={{ fontSize: 14 }}>
                {totalCount} item{totalCount !== 1 ? 's' : ''} found
                {activeType !== 'all' ? ` — showing ${activeType} items only` : ''}
              </p>
            )}

            {/* Lost Items grid */}
            {lostItems.length > 0 && (
              <div style={{ marginBottom: 36 }}>
                <h2 className="items-section-title">
                  Lost Items
                  <span className="items-section-count">{lostItems.length}</span>
                </h2>
                <div className="items-grid-h">
                  {lostItems.map((item) => (
                    <ItemCard key={item._id} item={item} type="lost" />
                  ))}
                </div>
              </div>
            )}

            {/* Found Items grid */}
            {foundItems.length > 0 && (
              <div>
                <h2 className="items-section-title">
                  Found Items
                  <span className="items-section-count">{foundItems.length}</span>
                </h2>
                <div className="items-grid-h">
                  {foundItems.map((item) => (
                    <ItemCard key={item._id} item={item} type="found" />
                  ))}
                </div>
              </div>
            )}

            {searched && totalCount === 0 && (
              <div className="empty-state">
                <h3>No items found</h3>
                <p>Try different keywords or clear the filters.</p>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
