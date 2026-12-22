import React, { useState } from 'react';
import { 
  Filter, 
  X, 
  SlidersHorizontal, 
  RotateCcw, 
  Star, 
  Tag, 
  Check, 
  ChevronDown, 
  ChevronUp,
  Search
} from 'lucide-react';
import { useEcom } from '../context/EcomContext';

export const ProductFilters = ({ isMobileDrawer = false, onCloseMobile = null }) => {
  const {
    products = [],
    selectedCategory,
    setSelectedCategory,
    selectedSubCategory,
    setSelectedSubCategory,
    selectedGender,
    setSelectedGender,
    selectedBrand,
    setSelectedBrand,
    priceMax,
    setPriceMax,
    sortBy,
    setSortBy,
    minRating,
    setMinRating,
    minDiscount,
    setMinDiscount,
    inStockOnly,
    setInStockOnly,
    clearAllFilters
  } = useEcom();

  const [brandSearch, setBrandSearch] = useState('');
  const [collapsedSections, setCollapsedSections] = useState({});

  const toggleSection = (sectionKey) => {
    setCollapsedSections(prev => ({ ...prev, [sectionKey]: !prev[sectionKey] }));
  };

  // Dynamically compute brands and product counts from current catalog
  const brandCounts = {};
  products.forEach(p => {
    if (p.brand) {
      brandCounts[p.brand] = (brandCounts[p.brand] || 0) + 1;
    }
  });
  const allBrands = Object.keys(brandCounts).sort();
  const filteredBrands = allBrands.filter(b => b.toLowerCase().includes(brandSearch.toLowerCase()));

  // Dynamically compute category counts
  const categoryCounts = {};
  products.forEach(p => {
    const cat = p.category?.toLowerCase() || 'other';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });

  // Calculate total active filters count
  let activeFilterCount = 0;
  if (selectedCategory && selectedCategory !== 'all') activeFilterCount++;
  if (selectedSubCategory) activeFilterCount++;
  if (selectedGender && selectedGender !== 'all') activeFilterCount++;
  if (selectedBrand && selectedBrand !== 'all') activeFilterCount++;
  if (priceMax < 150000) activeFilterCount++;
  if (minRating > 0) activeFilterCount++;
  if (minDiscount > 0) activeFilterCount++;
  if (inStockOnly) activeFilterCount++;
  if (sortBy !== 'popular') activeFilterCount++;

  return (
    <div style={{
      backgroundColor: '#ffffff',
      borderRadius: isMobileDrawer ? '0' : '16px',
      border: isMobileDrawer ? 'none' : '1px solid #e2e8f0',
      padding: isMobileDrawer ? '20px' : '22px 18px',
      boxShadow: isMobileDrawer ? 'none' : '0 2px 10px rgba(0,0,0,0.03)',
      fontSize: '13px'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: '14px',
        borderBottom: '1px solid #e2e8f0',
        marginBottom: '18px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <SlidersHorizontal size={18} style={{ color: '#ff3e6c' }} />
          <h3 style={{ fontSize: '15px', fontWeight: '900', color: '#0f172a', letterSpacing: '0.5px' }}>
            FILTERS
          </h3>
          {activeFilterCount > 0 && (
            <span style={{
              backgroundColor: '#ff3e6c',
              color: '#ffffff',
              fontSize: '11px',
              fontWeight: '800',
              padding: '2px 7px',
              borderRadius: '12px'
            }}>
              {activeFilterCount}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              style={{
                background: 'none',
                border: 'none',
                color: '#ff3e6c',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '3px'
              }}
              title="Reset all filters"
            >
              <RotateCcw size={13} />
              <span>CLEAR ALL</span>
            </button>
          )}

          {isMobileDrawer && onCloseMobile && (
            <button
              onClick={onCloseMobile}
              style={{
                background: 'none',
                border: 'none',
                color: '#64748b',
                cursor: 'pointer',
                padding: '4px'
              }}
            >
              <X size={20} />
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>

        {/* 1. SORT BY */}
        <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '18px' }}>
          <div 
            onClick={() => toggleSection('sort')}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', marginBottom: '10px' }}
          >
            <span style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Sort By
            </span>
            {collapsedSections.sort ? <ChevronDown size={15} color="#64748b" /> : <ChevronUp size={15} color="#64748b" />}
          </div>

          {!collapsedSections.sort && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {[
                { id: 'newest', label: '✨ What’s New / New Arrivals' },
                { id: 'popular', label: 'Recommended & Popular' },
                { id: 'price-low', label: 'Price: Low to High' },
                { id: 'price-high', label: 'Price: High to Low' },
                { id: 'rating', label: 'Customer Rating' },
                { id: 'discount', label: 'Biggest Discount' }
              ].map(opt => (
                <label 
                  key={opt.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    color: sortBy === opt.id ? '#0f172a' : '#475569',
                    fontWeight: sortBy === opt.id ? '700' : '500'
                  }}
                >
                  <input
                    type="radio"
                    name="filter_sort"
                    checked={sortBy === opt.id}
                    onChange={() => setSortBy(opt.id)}
                    style={{ accentColor: '#ff3e6c' }}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* 2. GENDER / DEPARTMENT */}
        <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '18px' }}>
          <div 
            onClick={() => toggleSection('gender')}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', marginBottom: '10px' }}
          >
            <span style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Gender & Department
            </span>
            {collapsedSections.gender ? <ChevronDown size={15} color="#64748b" /> : <ChevronUp size={15} color="#64748b" />}
          </div>

          {!collapsedSections.gender && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {[
                { id: 'all', label: 'All' },
                { id: 'men', label: 'Men' },
                { id: 'women', label: 'Women' },
                { id: 'kids', label: 'Kids' }
              ].map(g => {
                const isSelected = (!selectedGender && g.id === 'all') || selectedGender === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGender(g.id === 'all' ? null : g.id)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '16px',
                      fontSize: '11px',
                      fontWeight: isSelected ? '800' : '600',
                      border: isSelected ? '1px solid #ff3e6c' : '1px solid #e2e8f0',
                      backgroundColor: isSelected ? '#fff0f3' : '#ffffff',
                      color: isSelected ? '#ff3e6c' : '#475569',
                      cursor: 'pointer'
                    }}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. CATEGORIES */}
        <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '18px' }}>
          <div 
            onClick={() => toggleSection('category')}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', marginBottom: '10px' }}
          >
            <span style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Categories
            </span>
            {collapsedSections.category ? <ChevronDown size={15} color="#64748b" /> : <ChevronUp size={15} color="#64748b" />}
          </div>

          {!collapsedSections.category && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {[
                { id: 'all', label: 'All Categories' },
                { id: 'men', label: "Men's Fashion" },
                { id: 'women', label: "Women's Fashion" },
                { id: 'footwear', label: 'Footwear & Sneakers' },
                { id: 'electronics', label: 'Flagship Electronics' },
                { id: 'accessories', label: 'Watches & Accessories' },
                { id: 'home-audio', label: 'Audio & Acoustics' },
                { id: 'beauty', label: 'Beauty & Personal Care' },
                { id: 'home-living', label: 'Home & Living' }
              ].map(cat => {
                const count = cat.id === 'all' ? products.length : (categoryCounts[cat.id] || 0);
                const isSelected = selectedCategory === cat.id;
                return (
                  <label
                    key={cat.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      fontSize: '12px',
                      color: isSelected ? '#0f172a' : '#475569',
                      fontWeight: isSelected ? '700' : '500'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="radio"
                        name="filter_category"
                        checked={isSelected}
                        onChange={() => {
                          setSelectedCategory(cat.id);
                          setSelectedSubCategory(null);
                        }}
                        style={{ accentColor: '#ff3e6c' }}
                      />
                      <span>{cat.label}</span>
                    </div>
                    <span style={{ fontSize: '11px', color: '#94a3b8' }}>({count})</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* 4. BRANDS */}
        <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '18px' }}>
          <div 
            onClick={() => toggleSection('brands')}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', marginBottom: '10px' }}
          >
            <span style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Brand ({allBrands.length})
            </span>
            {collapsedSections.brands ? <ChevronDown size={15} color="#64748b" /> : <ChevronUp size={15} color="#64748b" />}
          </div>

          {!collapsedSections.brands && (
            <div>
              {/* Brand Search — visible when > 6 brands */}
              {allBrands.length > 6 && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '6px 10px',
                  marginBottom: '12px'
                }}>
                  <Search size={13} color="#94a3b8" />
                  <input
                    type="text"
                    placeholder="Search brand..."
                    value={brandSearch}
                    onChange={(e) => setBrandSearch(e.target.value)}
                    style={{
                      border: 'none',
                      backgroundColor: 'transparent',
                      outline: 'none',
                      fontSize: '12px',
                      width: '100%',
                      color: '#0f172a'
                    }}
                  />
                  {brandSearch && (
                    <button
                      type="button"
                      onClick={() => setBrandSearch('')}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, lineHeight: 1 }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              )}

              {/* Pill Chip Grid — wraps naturally, no scroll box */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>

                {/* "All" chip */}
                <button
                  type="button"
                  onClick={() => setSelectedBrand('all')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '5px 11px',
                    borderRadius: '20px',
                    fontSize: '11px',
                    fontWeight: selectedBrand === 'all' ? '800' : '600',
                    border: selectedBrand === 'all' ? '1.5px solid #ff3e6c' : '1.5px solid #e2e8f0',
                    backgroundColor: selectedBrand === 'all' ? '#fff0f3' : '#f8fafc',
                    color: selectedBrand === 'all' ? '#ff3e6c' : '#64748b',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  All
                  <span style={{
                    backgroundColor: selectedBrand === 'all' ? '#ff3e6c' : '#e2e8f0',
                    color: selectedBrand === 'all' ? '#fff' : '#64748b',
                    fontSize: '10px',
                    fontWeight: '700',
                    borderRadius: '10px',
                    padding: '1px 5px',
                    lineHeight: '1.4'
                  }}>{products.length}</span>
                </button>

                {/* Per-brand chips */}
                {filteredBrands.map(b => {
                  const isSel = selectedBrand === b;
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setSelectedBrand(isSel ? 'all' : b)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '5px 11px',
                        borderRadius: '20px',
                        fontSize: '11px',
                        fontWeight: isSel ? '800' : '600',
                        border: isSel ? '1.5px solid #ff3e6c' : '1.5px solid #e2e8f0',
                        backgroundColor: isSel ? '#fff0f3' : '#f8fafc',
                        color: isSel ? '#ff3e6c' : '#475569',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {b}
                      <span style={{
                        backgroundColor: isSel ? '#ff3e6c' : '#e2e8f0',
                        color: isSel ? '#fff' : '#64748b',
                        fontSize: '10px',
                        fontWeight: '700',
                        borderRadius: '10px',
                        padding: '1px 5px',
                        lineHeight: '1.4'
                      }}>{brandCounts[b]}</span>
                    </button>
                  );
                })}

                {filteredBrands.length === 0 && brandSearch && (
                  <p style={{ fontSize: '11px', color: '#94a3b8', margin: '4px 2px' }}>
                    No brands match "{brandSearch}"
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 5. PRICE RANGE */}
        <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '18px' }}>
          <div 
            onClick={() => toggleSection('price')}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', marginBottom: '10px' }}
          >
            <span style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Price Range
            </span>
            {collapsedSections.price ? <ChevronDown size={15} color="#64748b" /> : <ChevronUp size={15} color="#64748b" />}
          </div>

          {!collapsedSections.price && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '700', color: '#0f172a', marginBottom: '8px' }}>
                <span>₹500</span>
                <span style={{ color: '#ff3e6c' }}>Up to ₹{priceMax.toLocaleString('en-IN')}</span>
              </div>

              <input
                type="range"
                min="500"
                max="150000"
                step="500"
                value={priceMax}
                onChange={(e) => setPriceMax(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#ff3e6c', cursor: 'pointer', marginBottom: '12px' }}
              />

              {/* Quick Presets */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                {[
                  { label: 'Under ₹2k', max: 2000 },
                  { label: 'Under ₹5k', max: 5000 },
                  { label: 'Under ₹20k', max: 20000 },
                  { label: 'All Prices', max: 150000 }
                ].map(p => (
                  <button
                    key={p.max}
                    type="button"
                    onClick={() => setPriceMax(p.max)}
                    style={{
                      padding: '4px 6px',
                      borderRadius: '6px',
                      border: priceMax === p.max ? '1px solid #ff3e6c' : '1px solid #e2e8f0',
                      backgroundColor: priceMax === p.max ? '#fff0f3' : '#f8fafc',
                      color: priceMax === p.max ? '#ff3e6c' : '#475569',
                      fontSize: '11px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 6. CUSTOMER RATINGS */}
        <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '18px' }}>
          <div 
            onClick={() => toggleSection('rating')}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', marginBottom: '10px' }}
          >
            <span style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Customer Ratings
            </span>
            {collapsedSections.rating ? <ChevronDown size={15} color="#64748b" /> : <ChevronUp size={15} color="#64748b" />}
          </div>

          {!collapsedSections.rating && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {[
                { min: 4.5, label: '4.5★ & Above (Top Rated)' },
                { min: 4.0, label: '4.0★ & Above' },
                { min: 3.5, label: '3.5★ & Above' },
                { min: 0, label: 'All Ratings' }
              ].map(r => (
                <label 
                  key={r.min}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    color: minRating === r.min ? '#0f172a' : '#475569',
                    fontWeight: minRating === r.min ? '700' : '500'
                  }}
                >
                  <input
                    type="radio"
                    name="filter_rating"
                    checked={minRating === r.min}
                    onChange={() => setMinRating(r.min)}
                    style={{ accentColor: '#ff3e6c' }}
                  />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* 7. DISCOUNT */}
        <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '18px' }}>
          <div 
            onClick={() => toggleSection('discount')}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', marginBottom: '10px' }}
          >
            <span style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Discount
            </span>
            {collapsedSections.discount ? <ChevronDown size={15} color="#64748b" /> : <ChevronUp size={15} color="#64748b" />}
          </div>

          {!collapsedSections.discount && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {[
                { min: 50, label: '50% and above' },
                { min: 30, label: '30% and above' },
                { min: 20, label: '20% and above' },
                { min: 10, label: '10% and above' },
                { min: 0, label: 'All Discounts' }
              ].map(d => (
                <label 
                  key={d.min}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    color: minDiscount === d.min ? '#0f172a' : '#475569',
                    fontWeight: minDiscount === d.min ? '700' : '500'
                  }}
                >
                  <input
                    type="radio"
                    name="filter_discount"
                    checked={minDiscount === d.min}
                    onChange={() => setMinDiscount(d.min)}
                    style={{ accentColor: '#ff3e6c' }}
                  />
                  <span>{d.label}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* 8. IN STOCK ONLY */}
        <div>
          <label style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            padding: '8px 10px',
            borderRadius: '8px',
            backgroundColor: inStockOnly ? '#f0fdf4' : '#f8fafc',
            border: inStockOnly ? '1px solid #86efac' : '1px solid #e2e8f0'
          }}>
            <span style={{ fontSize: '12px', fontWeight: '700', color: inStockOnly ? '#15803d' : '#334155' }}>
              ✓ In Stock Only
            </span>
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              style={{ accentColor: '#16a34a', width: '16px', height: '16px', cursor: 'pointer' }}
            />
          </label>
        </div>

      </div>

      {isMobileDrawer && onCloseMobile && (
        <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
          <button
            type="button"
            onClick={onCloseMobile}
            className="btn-primary"
            style={{ width: '100%', padding: '12px', fontSize: '14px', fontWeight: '800' }}
          >
            Apply Filters
          </button>
        </div>
      )}
    </div>
  );
};
