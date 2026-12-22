import React, { useState, useEffect } from 'react';
import { EcomProvider, useEcom } from './context/EcomContext';
import { Header } from './components/Header';
import { CategoryNav } from './components/CategoryNav';
import { Footer } from './components/Footer';
import { HeroBanner } from './components/HeroBanner';
import { DealsBar } from './components/DealsBar';
import { ProductCard } from './components/ProductCard';
import { ProductFilters } from './components/ProductFilters';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { OrderTrackingModal } from './components/OrderTrackingModal';
import { OrdersModal } from './components/OrdersModal';
import { WishlistDrawer } from './components/WishlistDrawer';
import { AuthModal } from './components/auth/AuthModal';
import { ProfileModal } from './components/profile/ProfileModal';
import { AddSellerModal } from './components/admin/AddSellerModal';
import { ContactUsModal } from './components/modals/ContactUsModal';
import { GiftCardsModal } from './components/modals/GiftCardsModal';
import { CouponsModal } from './components/modals/CouponsModal';
import { NexusInsiderModal } from './components/modals/NexusInsiderModal';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { SellerPortal } from './components/admin/SellerPortal';
import { Toast } from './components/Toast';
import { isProductNewArrival } from './utils/newArrivalsHelper';
import { 
  ShieldCheck, 
  RotateCcw, 
  Truck, 
  CreditCard,
  SearchX,
  SlidersHorizontal,
  X
} from 'lucide-react';
import './App.css';

const MainMarketplace = () => {
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const { 
    viewMode,
    setViewMode,
    currentUser,
    activeModal,
    selectedProduct,
    trackingOrder,
    products, 
    selectedCategory, 
    selectedSubCategory,
    selectedGender,
    selectedBrand,
    priceMax,
    minRating,
    minDiscount,
    inStockOnly,
    searchQuery, 
    setSearchQuery,
    setSelectedCategory,
    setSelectedSubCategory,
    clearAllFilters,
    sortBy,
    loading 
  } = useEcom();

  // Progressive Batch Rendering for fast initial load (< 50ms)
  const [visibleCount, setVisibleCount] = useState(24);

  // Auto-reset visible product batch whenever category, search, or filters change
  useEffect(() => {
    setVisibleCount(24);
  }, [selectedCategory, selectedSubCategory, selectedGender, selectedBrand, priceMax, minRating, minDiscount, inStockOnly, searchQuery, sortBy]);

  // Calculate search relevance score to rank exact product matches on top
  const getSearchRelevanceScore = (p, searchQuery) => {
    if (!searchQuery || !searchQuery.trim()) return 0;
    const q = searchQuery.toLowerCase().trim();
    const title = (p.title || '').toLowerCase();
    const brand = (p.brand || '').toLowerCase();
    const cat = (p.category || '').toLowerCase();
    const subCat = (p.subCategory || '').toLowerCase();
    const tags = Array.isArray(p.tags) ? p.tags.map(t => String(t).toLowerCase()) : [];
    const desc = (p.description || '').toLowerCase();

    let score = 0;

    // 1. Exact phrase match in title
    if (title.includes(q)) {
      score += 2000;
    }

    // 2. Exact word tokens in title
    const tokens = q.replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 1);
    let matchedTokensInTitle = 0;
    tokens.forEach(tok => {
      if (title.includes(tok)) {
        score += 250;
        matchedTokensInTitle++;
      }
      if (tags.some(t => t.includes(tok))) score += 90;
      if (brand.includes(tok)) score += 50;
      if (cat.includes(tok) || subCat.includes(tok)) score += 40;
      if (desc.includes(tok)) score += 20;
    });

    if (tokens.length > 1 && matchedTokensInTitle === tokens.length) {
      score += 1500;
    }

    return score;
  };

  // Smart Search Matching Helper with Multi-lingual & E-commerce Synonyms
  const matchesSearchQuery = (product, searchQuery) => {
    if (!searchQuery || !searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    const title = (product.title || '').toLowerCase();
    const brand = (product.brand || '').toLowerCase();
    const cat = (product.category || '').toLowerCase();
    const subCat = (product.subCategory || '').toLowerCase();
    const desc = (product.description || '').toLowerCase();
    const tags = Array.isArray(product.tags) ? product.tags.map(t => String(t).toLowerCase()) : [];

    // Direct substring match in any field
    if (
      title.includes(q) ||
      brand.includes(q) ||
      cat.includes(q) ||
      subCat.includes(q) ||
      desc.includes(q) ||
      tags.some(t => t.includes(q))
    ) {
      return true;
    }

    // Multi-lingual & Indian e-commerce synonym dictionary
    const synonymMap = [
      {
        keys: ['chaniya', 'choli', 'lehenga', 'ghagra', 'navratri', 'chaniyas', 'ghagras', 'cholis', 'lehengas', 'chniya', 'garba'],
        targets: ['choli', 'chaniya', 'lehenga', 'blouse', 'latkan', 'mirror work', 'gamthi', 'bandhani']
      },
      {
        keys: ['saree', 'sari', 'saris', 'sarees', 'banarasi', 'silk saree'],
        targets: ['saree', 'banarasi', 'silk', 'pallu']
      },
      {
        keys: ['kurti', 'kurtis', 'kurta', 'kurtas', 'anarkali', 'sherwani'],
        targets: ['kurta', 'anarkali', 'sherwani', 'mandarin collar']
      },
      {
        keys: ['jean', 'jeans', 'jenahs', 'jeansh', 'denim', 'denims'],
        targets: ['jean', 'denim', '511', 'slim fit stretch']
      },
      {
        keys: ['t-shirt', 'tshirt', 'tshirts', 't-shirts', 'tee', 'tees', 'top', 'tops'],
        targets: ['tshirt', 't-shirt', 'tee', 'polo', 'crop top', 'crew neck', 'blouse']
      },
      {
        keys: ['shirt', 'shirts'],
        targets: ['casual shirt', 'formal shirt', 'linen', 'blouse', 'cotton casual shirt']
      },
      {
        keys: ['shoe', 'shoes', 'sneaker', 'sneakers', 'juta', 'jutaesh', 'boot', 'boots', 'runner', 'runners', 'slide', 'slides', 'footwear'],
        targets: ['footwear', 'sneaker', 'shoe', 'boot', 'runner', 'slide', 'derby', 'air max', 'ultraboost', 'rs-x', 'gel-kayano']
      },
      {
        keys: ['watch', 'watches', 'ghadi', 'smartwatch', 'smartwatches', 'chronograph'],
        targets: ['watch', 'chronograph', 'smartwatch', 'analog watch', 'multifunction']
      },
      {
        keys: ['headphone', 'headphones', 'earphone', 'earphones', 'earbud', 'earbuds', 'airpods', 'speaker', 'speakers', 'soundbar', 'audio'],
        targets: ['headphone', 'earbuds', 'speaker', 'soundbar', 'audio', 'stereo', 'noise-cancelling', 'home-audio']
      },
      {
        keys: ['phone', 'mobile', 'smartphone', 'smartphones', 'iphone', '5g', 'cellphone'],
        targets: ['smartphone', 'phone', '5g', 'tablet', 'ipad', 'electronics']
      },
      {
        keys: ['laptop', 'laptops', 'computer', 'pc', 'notebook'],
        targets: ['laptop', 'oled laptop', 'monitor', 'keyboard']
      },
      {
        keys: ['perfume', 'perfumes', 'fragrance', 'fragrances', 'scent', 'deodorant', 'body mist', 'attar'],
        targets: ['perfume', 'fragrance', 'body mist', 'eau de parfum']
      },
      {
        keys: ['lipstick', 'lipsticks', 'makeup', 'eyeshadow', 'beauty', 'cosmetics', 'serum', 'sunscreen', 'cream', 'face wash'],
        targets: ['beauty', 'lipstick', 'eyeshadow', 'serum', 'sunscreen', 'radiance cream', 'face wash', 'body butter', 'argan hair']
      },
      {
        keys: ['bedsheet', 'bedsheets', 'pillow', 'cushion', 'blanket', 'curtain', 'home', 'living', 'lamp', 'diffuser', 'cookware', 'mug', 'bottle', 'rug'],
        targets: ['home-living', 'bedsheet', 'diffuser', 'mug', 'lamp', 'cushion', 'cookware', 'rug', 'bottle', 'painting', 'pillow']
      }
    ];

    for (const group of synonymMap) {
      if (group.keys.some(k => q.includes(k) || k.includes(q))) {
        const matched = group.targets.some(t => 
          title.includes(t) || cat.includes(t) || subCat.includes(t) || tags.some(tag => tag.includes(t)) || desc.includes(t)
        );
        if (matched) return true;
      }
    }

    // Tokenized search (every word in query)
    const tokens = q.replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 1);
    if (tokens.length > 0) {
      return tokens.some(t => 
        title.includes(t) || brand.includes(t) || cat.includes(t) || subCat.includes(t) || tags.some(tag => tag.includes(t))
      );
    }

    return false;
  };

  // Helper for matching subcategory terms, titles, tags, and synonyms
  const matchesSubCategory = (p, subName) => {
    if (!subName) return true;
    const sub = subName.toLowerCase().trim();
    const pTitle = (p.title || '').toLowerCase();
    const pSub = (p.subCategory || '').toLowerCase();
    const pCat = (p.category || '').toLowerCase();
    const pTags = Array.isArray(p.tags) ? p.tags.map(t => String(t).toLowerCase()) : [];

    // Check specific subcategory synonyms:
    if (sub.includes('jean') || sub.includes('denim') || sub === 'bottomwear') {
      return pTitle.includes('jean') || pTitle.includes('denim') || pSub.includes('jean') || pTags.includes('jeans') || pTags.includes('denim') || pTitle.includes('511');
    }
    if (sub.includes('t-shirt') || sub.includes('tshirt') || sub.includes('tee') || sub === 'topwear') {
      return pTitle.includes('tshirt') || pTitle.includes('t-shirt') || pTitle.includes('tee') || pTitle.includes('polo') || pTags.includes('tshirt') || pTags.includes('t-shirt');
    }
    if (sub.includes('shirt')) {
      return (pTitle.includes('shirt') || pSub.includes('shirt') || pTags.includes('shirt') || pTitle.includes('blouse')) && !pTitle.includes('t-shirt') && !pTitle.includes('tshirt');
    }
    if (sub.includes('jacket') || sub.includes('hoodie') || sub.includes('sweatshirt') || sub.includes('bomber') || sub.includes('blazer') || sub.includes('coat') || sub.includes('suit')) {
      return pTitle.includes('jacket') || pTitle.includes('hoodie') || pTitle.includes('blazer') || pTitle.includes('bomber') || pTitle.includes('sweatshirt') || pTitle.includes('coat');
    }
    if (sub.includes('chaniya') || sub.includes('chniya') || sub.includes('choli') || sub.includes('lehenga')) {
      return pTitle.includes('chaniya') || pTitle.includes('choli') || pTitle.includes('lehenga') || pSub.includes('chaniya') || pSub.includes('lehenga') || pTags.includes('chaniya') || pTags.includes('choli') || pTags.includes('lehenga');
    }
    if (sub.includes('kurta') || sub.includes('sherwani') || sub.includes('ethnic') || sub.includes('saree') || sub.includes('indian')) {
      return pTitle.includes('kurta') || pTitle.includes('saree') || pTitle.includes('anarkali') || pTitle.includes('banarasi') || pTitle.includes('sherwani') || pTitle.includes('ethnic') || pTitle.includes('zari');
    }
    if (sub.includes('dress') || sub.includes('midi') || sub.includes('maxi') || sub.includes('skirt') || sub.includes('top')) {
      return pTitle.includes('dress') || pTitle.includes('skirt') || pTitle.includes('midi') || pTitle.includes('maxi') || pTitle.includes('crop top') || pTitle.includes('blouse') || pTitle.includes('top');
    }
    if (sub.includes('trouser') || sub.includes('chino') || sub.includes('cargo') || sub.includes('track pant') || sub.includes('pant') || sub.includes('shorts')) {
      return pTitle.includes('chino') || pTitle.includes('trouser') || pTitle.includes('cargo') || pTitle.includes('track pant') || pTitle.includes('pant') || pTitle.includes('shorts');
    }
    if (sub.includes('sneaker') || sub.includes('shoe') || sub.includes('footwear') || sub.includes('boot') || sub.includes('runner') || sub.includes('slide') || sub.includes('flat') || sub.includes('heel')) {
      return pCat === 'footwear' || pTitle.includes('sneaker') || pTitle.includes('shoe') || pTitle.includes('boot') || pTitle.includes('runner') || pTitle.includes('slide') || pTitle.includes('derby');
    }
    if (sub.includes('watch') || sub.includes('chronograph')) {
      return (pCat === 'accessories' || pCat === 'electronics') && (pTitle.includes('watch') || pTitle.includes('chronograph') || pSub.includes('watch') || pTags.includes('watch'));
    }
    if (sub.includes('sunglass') || sub.includes('frame') || sub.includes('eyewear') || sub.includes('aviator') || sub.includes('wayfarer')) {
      return pTitle.includes('sunglass') || pTitle.includes('wayfarer') || pTitle.includes('aviator') || pSub.includes('eyewear') || pTags.includes('sunglasses');
    }
    if (sub.includes('wallet') || sub.includes('belt') || sub.includes('bag') || sub.includes('backpack') || sub.includes('trolley') || sub.includes('scarf') || sub.includes('luggage')) {
      return pTitle.includes('wallet') || pTitle.includes('belt') || pTitle.includes('backpack') || pTitle.includes('handbag') || pTitle.includes('trolley') || pTitle.includes('scarf') || pTitle.includes('bracelet');
    }
    if (sub.includes('headphone') || sub.includes('earbud') || sub.includes('speaker') || sub.includes('soundbar') || sub.includes('audio')) {
      return pCat === 'home-audio' || pCat === 'electronics' || pTitle.includes('headphone') || pTitle.includes('earbuds') || pTitle.includes('speaker') || pTitle.includes('soundbar') || pTitle.includes('audio');
    }
    if (sub.includes('phone') || sub.includes('smartphone') || sub.includes('mobile') || sub.includes('laptop') || sub.includes('tablet') || sub.includes('monitor') || sub.includes('keyboard') || sub.includes('mouse') || sub.includes('power bank')) {
      return pCat === 'electronics' || pTitle.includes('smartphone') || pTitle.includes('laptop') || pTitle.includes('tablet') || pTitle.includes('monitor') || pTitle.includes('keyboard') || pTitle.includes('mouse') || pTitle.includes('power bank') || pTitle.includes('router');
    }
    if (sub.includes('serum') || sub.includes('sunscreen') || sub.includes('cream') || sub.includes('lipstick') || sub.includes('perfume') || sub.includes('fragrance') || sub.includes('face wash') || sub.includes('eyeshadow') || sub.includes('oil') || sub.includes('beauty') || sub.includes('makeup') || sub.includes('lotion')) {
      return pCat === 'beauty' || pTitle.includes('fragrance') || pTitle.includes('serum') || pTitle.includes('sunscreen') || pTitle.includes('oil') || pTitle.includes('cream') || pTitle.includes('lipstick') || pTitle.includes('face wash') || pTitle.includes('eyeshadow') || pTitle.includes('body butter');
    }
    if (sub.includes('bedsheet') || sub.includes('diffuser') || sub.includes('mug') || sub.includes('lamp') || sub.includes('cushion') || sub.includes('cookware') || sub.includes('rug') || sub.includes('bottle') || sub.includes('painting') || sub.includes('pillow') || sub.includes('home') || sub.includes('linen')) {
      return pCat === 'home-living' || pTitle.includes('bedsheet') || pTitle.includes('diffuser') || pTitle.includes('mug') || pTitle.includes('lamp') || pTitle.includes('cushion') || pTitle.includes('cookware') || pTitle.includes('rug') || pTitle.includes('bottle') || pTitle.includes('painting') || pTitle.includes('pillow');
    }

    // Direct substring match
    if (pTitle.includes(sub) || pSub.includes(sub) || pCat.includes(sub) || pTags.some(t => t.includes(sub) || sub.includes(t))) {
      return true;
    }

    // Tokenized keyword match
    const words = sub.replace(/&/g, ' ').replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 2);
    if (words.length > 0) {
      return words.some(w => pTitle.includes(w) || pSub.includes(w) || pTags.includes(w));
    }

    return false;
  };

  // Helper for matching department/gender
  const matchesGender = (p, gender) => {
    if (!gender || gender === 'all') return true;
    const g = gender.toLowerCase();
    const pCat = (p.category || '').toLowerCase();
    const pTitle = (p.title || '').toLowerCase();
    const pTags = Array.isArray(p.tags) ? p.tags.map(t => String(t).toLowerCase()) : [];

    if (g === 'men') {
      if (pCat === 'women') return false;
      if (pTitle.includes('women') || pTitle.includes('saree') || pTitle.includes('lehenga') || pTitle.includes('choli') || pTitle.includes('kurti') || pTitle.includes('midi dress') || pTitle.includes('crop top') || pTitle.includes('handbag') || pTitle.includes('skirt') || pTitle.includes('blouse')) {
        return false;
      }
      return pCat === 'men' || pTags.includes('men') || pTags.includes('menswear') || pTitle.includes('men');
    }

    if (g === 'women') {
      if (pCat === 'men') return false;
      if (pTitle.includes('511 slim fit') || pTitle.includes('casual shirt - edition') || pTitle.includes('party blazer') || pTitle.includes('bomber jacket') || pTitle.includes('mandarin collar kurta') || pTitle.includes('cargo track pants') || pTitle.includes('chinos') || pTitle.includes('sherwani')) {
        return false;
      }
      return pCat === 'women' || pTags.includes('women') || pTags.includes('womenswear') || pTitle.includes('women');
    }

    if (g === 'kids') {
      return pCat === 'kids' || pTitle.includes('kids') || pTitle.includes('boy') || pTitle.includes('girl') || pTags.includes('kids');
    }

    return true;
  };

  // Filter & Sort Products
  let displayProducts = [...products];

  // 1. Search Query Filter (smart global or scoped search)
  if (searchQuery && searchQuery.trim()) {
    displayProducts = displayProducts.filter(p => matchesSearchQuery(p, searchQuery));
  }

  // 2. Subcategory Filter (highest specificity)
  if (selectedSubCategory) {
    displayProducts = displayProducts.filter(p => matchesSubCategory(p, selectedSubCategory));
  }

  // 3. Gender / Department Filter
  if (selectedGender && selectedGender !== 'all') {
    displayProducts = displayProducts.filter(p => matchesGender(p, selectedGender));
  }

  // 4. Category Filter
  if (selectedCategory && selectedCategory !== 'all') {
    const c = selectedCategory.toLowerCase();
    // If a specific search term was typed, don't restrict strictly to new-arrivals
    if (!searchQuery || c !== 'new-arrivals') {
      displayProducts = displayProducts.filter(p => {
        if (c === 'new-arrivals' || c === 'new') {
          return isProductNewArrival(p);
        }
        if (c === 'men') {
          return (p.category === 'men' || (p.tags && p.tags.includes('men'))) && p.category !== 'women';
        }
        if (c === 'women') {
          return (p.category === 'women' || (p.tags && p.tags.includes('women'))) && p.category !== 'men';
        }
        if (c === 'kids') {
          return matchesGender(p, 'kids');
        }
        if (c === 'fashion') {
          return ['men', 'women', 'kids', 'footwear', 'accessories'].includes(p.category?.toLowerCase());
        }
        if (c === 'home' || c === 'home-living') {
          return ['home-living', 'home'].includes(p.category?.toLowerCase());
        }
        if (c === 'home-audio') {
          return ['home-audio', 'electronics'].includes(p.category?.toLowerCase());
        }
        return p.category && p.category.toLowerCase() === c;
      });
    }
  }

  // 5. Brand Filter
  if (selectedBrand && selectedBrand !== 'all') {
    displayProducts = displayProducts.filter(p => p.brand && p.brand.toLowerCase() === selectedBrand.toLowerCase());
  }

  // 6. Price Max Filter
  if (priceMax && priceMax < 150000) {
    displayProducts = displayProducts.filter(p => p.price <= priceMax);
  }

  // 7. Minimum Rating Filter
  if (minRating > 0) {
    displayProducts = displayProducts.filter(p => (p.rating || 0) >= minRating);
  }

  // 8. Minimum Discount Filter
  if (minDiscount > 0) {
    displayProducts = displayProducts.filter(p => (p.discountPercent || 0) >= minDiscount);
  }

  // 9. In Stock Only Filter
  if (inStockOnly) {
    displayProducts = displayProducts.filter(p => (p.stock || 0) > 0);
  }

  // Sorting
  if (searchQuery && searchQuery.trim()) {
    displayProducts.sort((a, b) => {
      const scoreA = getSearchRelevanceScore(a, searchQuery);
      const scoreB = getSearchRelevanceScore(b, searchQuery);
      if (scoreB !== scoreA) {
        return scoreB - scoreA;
      }
      return (b.rating || 0) - (a.rating || 0);
    });
  } else if (sortBy === 'newest' || sortBy === 'new-arrivals') {
    displayProducts.sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });
  } else if (sortBy === 'price-low') {
    displayProducts.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price-high') {
    displayProducts.sort((a, b) => b.price - a.price);
  } else if (sortBy === 'discount') {
    displayProducts.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
  } else if (sortBy === 'rating') {
    displayProducts.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  } else {
    // 'popular'
    displayProducts.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  }

  return (
    <div className="app-wrapper">
      {viewMode !== 'admin' && (
        <div style={{ position: 'sticky', top: 0, zIndex: 1000 }}>
          <Header />
          {viewMode === 'customer' && <CategoryNav />}
        </div>
      )}

      {/* Main Content View Switcher */}
      {viewMode === 'admin' ? (
        currentUser?.role === 'ADMIN' ? (
          <AdminDashboard />
        ) : (
          <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
            <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#0f172a' }}>Admin Access Required</h2>
            <p style={{ color: '#64748b', margin: '12px 0 20px' }}>You do not have administrative privileges.</p>
            <button className="btn-primary" onClick={() => setViewMode('customer')}>Return to Store</button>
          </div>
        )
      ) : viewMode === 'seller' ? (
        currentUser?.role === 'SELLER' ? (
          <SellerPortal />
        ) : (
          <div className="container" style={{ maxWidth: '580px', margin: '60px auto', padding: '40px 28px', backgroundColor: '#ffffff', borderRadius: '20px', border: '1px solid #fee2e2', textAlign: 'center', boxShadow: '0 12px 30px rgba(0,0,0,0.06)' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#fef2f2', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: '28px' }}>
              🚫
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '900', color: '#0f172a', marginBottom: '8px' }}>
              Seller Portal Restricted
            </h2>
            <p style={{ fontSize: '14px', color: '#64748b', lineHeight: '1.6', marginBottom: '24px' }}>
              Customer accounts cannot access the Seller Portal. Only verified brand merchants and sellers have access to store management.
            </p>
            <button
              onClick={() => setViewMode('customer')}
              className="btn-primary"
              style={{ padding: '12px 28px', fontSize: '14px', fontWeight: '800' }}
            >
              Return to Marketplace
            </button>
          </div>
        )
      ) : (
        <main style={{ flex: 1 }}>
          {/* Show Hero & Deals only on home view without active search or category selection */}
          {!searchQuery && selectedCategory === 'all' && !selectedSubCategory && !selectedGender && (
            <>
              <HeroBanner />
              <DealsBar />
            </>
          )}

          {/* Catalog Container */}
          <div className="container" style={{ paddingTop: '24px', paddingBottom: '60px' }}>

            {/* Mobile Filter Button */}
            <div className="catalog-header-bar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div className="catalog-title-box">
                <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a', textTransform: 'capitalize', marginBottom: '2px' }}>
                  {searchQuery 
                    ? `Results for "${searchQuery}"` 
                    : (selectedCategory === 'new-arrivals'
                        ? '✨ New Arrivals Collection (2026 Fresh Drops)'
                        : (selectedSubCategory 
                            ? `${selectedGender ? selectedGender + ' ' : ''}${selectedSubCategory}`
                            : (selectedGender 
                                ? `${selectedGender.toUpperCase()} Collection`
                                : (selectedCategory === 'all' ? 'Trending Catalog' : `${selectedCategory.toUpperCase()} Collection`))))}
                </h2>
                <div style={{ fontSize: '12px', color: '#64748b' }}>
                  <strong style={{ color: '#0f172a' }}>{displayProducts.length}</strong> {selectedCategory === 'new-arrivals' ? 'fresh new release items' : 'items from verified sellers'}
                </div>
              </div>

              <div className="catalog-controls-box" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {/* Catalog Header Sort by Dropdown */}
                <div className="catalog-sort-box" style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: '#ffffff',
                  padding: '6px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid #e2e8f0',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.04)'
                }}>
                  <span style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', whiteSpace: 'nowrap' }}>
                    Sort by:
                  </span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    style={{
                      border: 'none',
                      backgroundColor: 'transparent',
                      fontSize: '13px',
                      fontWeight: '800',
                      color: '#0f172a',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="popular">Recommended</option>
                    <option value="newest">✨ What's New</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="rating">Customer Rating</option>
                    <option value="discount">Better Discount</option>
                  </select>
                </div>

                {/* Mobile Filter Button */}
                <button
                  className="catalog-filter-btn"
                  onClick={() => setMobileFilterOpen(true)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '9px 16px',
                    borderRadius: '10px',
                    border: '1.5px solid #e2e8f0',
                    backgroundColor: '#ffffff',
                    fontSize: '13px',
                    fontWeight: '700',
                    color: '#0f172a',
                    cursor: 'pointer',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
                  }}
                >
                  <SlidersHorizontal size={15} />
                  Filters
                </button>
              </div>
            </div>

            {/* 2-column layout: Sidebar + Product Grid */}
            <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>

              {/* Desktop Sidebar Filter — hidden on mobile via CSS */}
              <div className="filter-sidebar-desktop" style={{ width: '240px', flexShrink: 0, position: 'sticky', top: '80px' }}>
                <ProductFilters />
              </div>

              {/* Product Grid */}
              <div style={{ flex: 1, minWidth: 0 }}>
                {loading && products.length === 0 ? (
                  /* Shimmering Skeleton Loader during initial startup */
                  <div className="product-catalog-grid" style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(clamp(220px, 15vw, 280px), 1fr))',
                    gap: 'clamp(16px, 1.8vw, 24px)'
                  }}>
                    {Array.from({ length: 12 }).map((_, i) => (
                      <div key={i} style={{
                        backgroundColor: '#ffffff',
                        borderRadius: '16px',
                        overflow: 'hidden',
                        border: '1px solid #e2e8f0',
                        paddingBottom: '14px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
                      }}>
                        <div style={{ width: '100%', aspectRatio: '1 / 1.15', backgroundColor: '#f1f5f9', animation: 'pulse 1.5s infinite' }} />
                        <div style={{ padding: '14px' }}>
                          <div style={{ width: '35%', height: '11px', backgroundColor: '#e2e8f0', borderRadius: '4px', marginBottom: '8px', animation: 'pulse 1.5s infinite' }} />
                          <div style={{ width: '85%', height: '14px', backgroundColor: '#e2e8f0', borderRadius: '4px', marginBottom: '10px', animation: 'pulse 1.5s infinite' }} />
                          <div style={{ width: '50%', height: '16px', backgroundColor: '#e2e8f0', borderRadius: '4px', animation: 'pulse 1.5s infinite' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : displayProducts.length === 0 ? (
                  <div style={{
                    textAlign: 'center',
                    padding: '80px 20px',
                    backgroundColor: '#ffffff',
                    borderRadius: '20px',
                    border: '1px solid #e2e8f0'
                  }}>
                    <SearchX size={48} style={{ color: '#94a3b8', margin: '0 auto 16px auto' }} />
                    <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', marginBottom: '8px' }}>
                      No Products Matched Your Filters
                    </h3>
                    <p style={{ fontSize: '13px', color: '#64748b', maxWidth: '400px', margin: '0 auto 20px auto' }}>
                      Try adjusting your filters or search for keywords like "Sneakers", "Sony", or "iPhone".
                    </p>
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        clearAllFilters();
                      }}
                      className="btn-primary"
                    >
                      Clear All Filters
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="product-catalog-grid" style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(clamp(220px, 15vw, 280px), 1fr))',
                      gap: 'clamp(16px, 1.8vw, 24px)'
                    }}>
                      {displayProducts.slice(0, visibleCount).map(product => (
                        <ProductCard key={product.id || product._id} product={product} />
                      ))}
                    </div>

                    {/* Progressive Batch "Load More" Control */}
                    {visibleCount < displayProducts.length && (
                      <div style={{ textAlign: 'center', marginTop: '40px', padding: '16px' }}>
                        <div style={{ fontSize: '13px', color: '#64748b', marginBottom: '14px' }}>
                          Showing <strong>{Math.min(visibleCount, displayProducts.length)}</strong> of <strong>{displayProducts.length}</strong> products
                        </div>
                        <button
                          type="button"
                          onClick={() => setVisibleCount(prev => Math.min(prev + 24, displayProducts.length))}
                          style={{
                            padding: '12px 36px',
                            borderRadius: '12px',
                            border: 'none',
                            background: 'linear-gradient(135deg, #ff3e6c 0%, #e11d48 100%)',
                            color: '#ffffff',
                            fontSize: '14px',
                            fontWeight: '800',
                            cursor: 'pointer',
                            boxShadow: '0 4px 16px rgba(255,62,108,0.3)',
                            transition: 'transform 0.15s'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                          onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                        >
                          Load More Products ({displayProducts.length - Math.min(visibleCount, displayProducts.length)} remaining)
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Filter Drawer Overlay */}
          {mobileFilterOpen && (
            <div style={{
              position: 'fixed', inset: 0,
              zIndex: 3000,
              display: 'flex'
            }}>
              {/* Backdrop */}
              <div
                onClick={() => setMobileFilterOpen(false)}
                style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }}
              />
              {/* Drawer Panel */}
              <div style={{
                width: '300px',
                maxWidth: '90vw',
                backgroundColor: '#ffffff',
                overflowY: 'auto',
                height: '100%',
                display: 'flex',
                flexDirection: 'column'
              }}>
                {/* Drawer Header */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '16px 20px',
                  borderBottom: '1px solid #e2e8f0',
                  position: 'sticky',
                  top: 0,
                  backgroundColor: '#ffffff',
                  zIndex: 1
                }}>
                  <span style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a' }}>Filters & Sort</span>
                  <button
                    onClick={() => setMobileFilterOpen(false)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: '4px' }}
                  >
                    <X size={22} />
                  </button>
                </div>
                <div style={{ flex: 1, padding: '4px 0' }}>
                  <ProductFilters isMobileDrawer={true} onCloseMobile={() => setMobileFilterOpen(false)} />
                </div>
              </div>
            </div>
          )}

          {/* Reusable Rich Marketplace Footer */}
          <Footer />
        </main>
      )}

      {/* Global Interactive Modals & Flyouts */}
      {Boolean(selectedProduct && (activeModal === 'pdp' || activeModal === 'wishlist')) && <ProductDetailModal />}
      {(activeModal === 'cart' || activeModal === 'checkout') && <CheckoutModal />}
      {(activeModal === 'orders' || activeModal === 'tracking') && <OrdersModal />}
      {activeModal === 'tracking' && trackingOrder && <OrderTrackingModal />}
      {activeModal === 'wishlist' && <WishlistDrawer />}
      {activeModal === 'auth' && <AuthModal />}
      {activeModal === 'profile' && <ProfileModal />}
      {activeModal === 'contact' && <ContactUsModal />}
      {activeModal === 'giftcards' && <GiftCardsModal />}
      {activeModal === 'coupons' && <CouponsModal />}
      {activeModal === 'insider' && <NexusInsiderModal />}
      {activeModal === 'addSeller' && <AddSellerModal />}
      <Toast />
    </div>
  );
};

export default function App() {
  return (
    <EcomProvider>
      <MainMarketplace />
    </EcomProvider>
  );
}
