import React, { useState, useRef, useEffect } from 'react';
import { 
  ChevronDown, 
  Sparkles, 
  SlidersHorizontal, 
  X, 
  ArrowRight,
  Flame,
  Check
} from 'lucide-react';
import { useEcom } from '../context/EcomContext';

// Comprehensive Myntra-style Mega Menu Taxonomy
const MEGA_MENU_DATA = {
  men: {
    label: 'MEN',
    categoryKey: 'men',
    gender: 'men',
    columns: [
      {
        sections: [
          {
            title: 'Topwear',
            items: ['T-Shirts', 'Casual Shirts', 'Formal Shirts', 'Sweatshirts', 'Sweaters', 'Jackets', 'Blazers & Coats', 'Suits', 'Rain Jackets']
          },
          {
            title: 'Indian & Festive Wear',
            items: ['Kurtas & Kurta Sets', 'Sherwanis', 'Nehru Jackets', 'Dhotis']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Bottomwear',
            items: ['Jeans', 'Casual Trousers', 'Formal Trousers', 'Shorts', 'Track Pants & Joggers']
          },
          {
            title: 'Innerwear & Sleepwear',
            items: ['Briefs & Trunks', 'Boxers', 'Vests', 'Sleepwear & Loungewear', 'Thermals']
          },
          {
            title: 'Plus Size',
            items: ['Plus Size T-Shirts', 'Plus Size Shirts', 'Plus Size Jeans']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Footwear',
            items: ['Casual Shoes', 'Sports Shoes', 'Formal Shoes', 'Sneakers', 'Sandals & Floaters', 'Flip Flops', 'Socks']
          },
          {
            title: 'Personal Care & Grooming',
            items: ['Perfumes & Body Mists', 'Trimmers', 'Deodorants', 'Hair Care']
          },
          {
            title: 'Sunglasses & Frames',
            items: ['Aviators', 'Wayfarers', 'Round Frames']
          },
          {
            title: 'Watches',
            items: ['Chronograph Watches', 'Smart Watches', 'Leather Watches']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Sports & Active Wear',
            items: ['Sports Shoes', 'Sports Sandals', 'Active T-Shirts', 'Track Pants & Shorts', 'Tracksuits', 'Jackets & Sweatshirts', 'Sports Accessories', 'Swimwear']
          },
          {
            title: 'Gadgets',
            items: ['Smart Wearables', 'Fitness Gadgets', 'Headphones', 'Speakers']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Fashion Accessories',
            items: ['Wallets', 'Belts', 'Perfumes & Body Mists', 'Ties, Cufflinks & Pocket Squares', 'Accessory Gift Sets', 'Caps & Hats', 'Phone Cases', 'Rings & Wristwear']
          },
          {
            title: 'Bags & Backpacks',
            items: ['Backpacks', 'Messenger Bags', 'Travel Duffles']
          },
          {
            title: 'Luggages & Trolleys',
            items: ['Cabin Luggage', 'Check-in Trolleys']
          }
        ]
      }
    ]
  },
  women: {
    label: 'WOMEN',
    categoryKey: 'women',
    gender: 'women',
    columns: [
      {
        sections: [
          {
            title: 'Indian & Fusion Wear',
            items: ['Kurtas & Suits', 'Kurtis & Tunics', 'Sarees', 'Chaniya Cholis', 'Lehenga Cholis', 'Ethnic Wear', 'Leggings, Salwars & Churidars', 'Skirts & Palazzos', 'Dress Materials', 'Dupattas & Shawls']
          },
          {
            title: 'Belts, Scarves & More',
            items: ['Fashion Scarves', 'Leather Belts', 'Embroidered Shawls']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Western Wear',
            items: ['Dresses', 'Tops & T-Shirts', 'Jeans', 'Trousers & Capris', 'Shorts & Skirts', 'Co-ords', 'Playsuits & Jumpsuits', 'Shrugs', 'Sweaters & Sweatshirts', 'Jackets & Coats', 'Blazers & Waistcoats']
          },
          {
            title: 'Plus Size',
            items: ['Plus Western Tops', 'Plus Jeans', 'Plus Dresses']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Maternity Wear',
            items: ['Maternity Dresses', 'Maternity Tops', 'Comfort Pants']
          },
          {
            title: 'Footwear',
            items: ['Flats & Bellies', 'Casual Shoes', 'Heels', 'Boots', 'Sports Shoes & Sneakers', 'Wedges & Platforms']
          },
          {
            title: 'Sports & Active Wear',
            items: ['Clothing', 'Footwear', 'Sports Accessories', 'Sports Equipment']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Lingerie & Sleepwear',
            items: ['Bras & Bralettes', 'Briefs & Panties', 'Sleepwear & Loungewear', 'Swimwear', 'Camisoles & Slips', 'Shapewear']
          },
          {
            title: 'Beauty & Personal Care',
            items: ['Makeup', 'Skincare', 'Premium Beauty', 'Lipsticks', 'Fragrances']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Gadgets & Wearables',
            items: ['Smart Watches', 'Fitness Bands', 'Wireless Earbuds', 'Designer Headphones']
          },
          {
            title: 'Jewellery',
            items: ['Fashion Jewellery', 'Fine Jewellery', 'Earrings', 'Necklaces']
          },
          {
            title: 'Handbags & Clutches',
            items: ['Tote Bags', 'Crossbody Bags', 'Clutches', 'Wallets']
          }
        ]
      }
    ]
  },
  kids: {
    label: 'KIDS',
    categoryKey: 'kids',
    gender: 'kids',
    columns: [
      {
        sections: [
          {
            title: 'Boys Clothing',
            items: ['T-Shirts', 'Shirts', 'Shorts', 'Jeans', 'Trousers', 'Clothing Sets', 'Ethnic Wear', 'Track Pants & Pyjamas', 'Jacket, Sweater & Sweatshirts', 'Party Wear', 'Innerwear & Thermals']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Girls Clothing',
            items: ['Dresses', 'Tops', 'Tshirts', 'Clothing Sets', 'Lehenga Choli', 'Kurta Sets', 'Party Wear', 'Dungarees & Jumpsuits', 'Skirts & Shorts', 'Tights & Leggings', 'Jeans & Trousers']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Footwear',
            items: ['Casual Shoes', 'Flipflops & Floaters', 'Sports Shoes', 'Flats & Bellies', 'Sandals', 'School Shoes', 'Socks']
          },
          {
            title: 'Toys & Games',
            items: ['Learning & Development', 'Activity Toys', 'Soft Toys', 'Action Figures']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Infants',
            items: ['Bodysuits', 'Rompers & Sleepsuits', 'Clothing Sets', 'Tshirts & Tops', 'Dresses', 'Bottom wear', 'Winter Wear', 'Innerwear & Sleepwear', 'Infant Care', 'Baby Feeding']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Kids Accessories',
            items: ['Bags & Backpacks', 'Watches', 'Jewellery & Hair Accessories', 'Sunglasses', 'Masks & Protective Gears', 'Caps & Hats']
          },
          {
            title: 'Brands',
            items: ['H&M Kids', 'Max Kids', 'U.S. Polo Assn. Kids', 'Mothercare', 'Gini & Jony']
          }
        ]
      }
    ]
  },
  home: {
    label: 'HOME & LIVING',
    categoryKey: 'home-living',
    gender: null,
    columns: [
      {
        sections: [
          {
            title: 'Bed Linen & Furnishing',
            items: ['Bedspreads', 'Bedsheets', 'Blankets, Quilts & Dohars', 'Pillows & Pillow Covers', 'Cushions & Cushion Covers', 'Curtains', 'Mats & Dhurries']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Flooring',
            items: ['Carpets & Rugs', 'Door Mats', 'Floor Mats & Runners']
          },
          {
            title: 'Bath & Restroom',
            items: ['Bath Towels', 'Hand & Face Towels', 'Beach Towels', 'Towels Set', 'Bath Rugs', 'Bath Robes', 'Bathroom Accessories']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Lamps & Lighting',
            items: ['Floor Lamps', 'Ceiling Lamps', 'Table Lamps', 'Wall Lamps', 'String Lights']
          },
          {
            title: 'Home Décor',
            items: ['Plants & Planters', 'Aromas & Candles', 'Clocks', 'Mirrors', 'Wall Décor', 'Festive Decor', 'Pooja Essentials']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Kitchen & Table',
            items: ['Dinnerware', 'Cups and Mugs', 'Water Bottles', 'Bakeware', 'Cookware', 'Kitchen Storage', 'Bar & Drinkware', 'Table Covers & Furnishings']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Storage & Organizers',
            items: ['Organizers', 'Clothes Hangers', 'Shoe Racks', 'Laundry Baskets']
          },
          {
            title: 'Brands',
            items: ['Home Centre', 'D Decor', 'Portico New York', 'Story@Home', 'Trident']
          }
        ]
      }
    ]
  },
  beauty: {
    label: 'BEAUTY',
    categoryKey: 'beauty',
    gender: null,
    columns: [
      {
        sections: [
          {
            title: 'Makeup',
            items: ['Lipstick', 'Lip Gloss', 'Lip Liner', 'Mascara', 'Eyeliner', 'Kajal', 'Eyeshadow', 'Foundation', 'Primer', 'Concealer', 'Compact', 'Nail Polish']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Skincare, Bath & Body',
            items: ['Face Moisturizer', 'Cleanser & Face Wash', 'Sunscreen', 'Serum & Essence', 'Face Mask & Peel', 'Body Wash', 'Body Lotion', 'Body Scrub']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Haircare',
            items: ['Shampoo', 'Conditioner', 'Hair Cream & Mask', 'Hair Oil', 'Hair Serum', 'Hair Color', 'Hair Styling & Sprays']
          },
          {
            title: 'Fragrances',
            items: ['Perfume', 'Deodorant', 'Body Mist']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Appliances',
            items: ['Hair Dryer', 'Hair Straightener', 'Trimmers & Shavers', 'Epilators', 'Face Cleansing Brushes']
          },
          {
            title: 'Men’s Grooming',
            items: ['Shaving Cream & Foam', 'Aftershave', 'Beard Care', 'Beard Oil']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Top Brands',
            items: ['Lakme', 'Maybelline', 'L’Oreal Paris', 'The Body Shop', 'Biotique', 'Forest Essentials', 'Mamaearth', 'Clinique', 'M.A.C']
          }
        ]
      }
    ]
  },
  electronics: {
    label: 'ELECTRONICS',
    categoryKey: 'electronics',
    gender: null,
    columns: [
      {
        sections: [
          {
            title: 'Audio & Entertainment',
            items: ['True Wireless Earbuds', 'Bluetooth Headphones', 'Noise Cancelling Headphones', 'Over-Ear Headphones', 'Bluetooth Speakers', 'Soundbars', 'Home Theatres']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Mobiles & Smart Tech',
            items: ['Smartphones', 'Tablets', 'iPads', 'Smart Watches', 'Fitness Trackers', 'VR Headsets']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Accessories & Peripherals',
            items: ['Power Banks', 'Wireless Chargers', 'USB Cables & Docks', 'Mobile Cases & Covers', 'Screen Protectors', 'Camera Gimbal']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Computer & Gaming',
            items: ['Gaming Laptops', 'Mechanical Keyboards', 'Gaming Mice', 'Monitors', 'External SSDs', 'Wi-Fi Routers']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Top Tech Brands',
            items: ['Apple', 'Sony', 'Samsung', 'Bose', 'OnePlus', 'JBL', 'boAt', 'Sennheiser']
          }
        ]
      }
    ]
  },
  studio: {
    label: 'STUDIO',
    isNew: true,
    categoryKey: 'all',
    gender: null,
    columns: [
      {
        sections: [
          {
            title: 'Trending Looks',
            items: ['Streetwear Aesthetic', 'Old Money Luxe', 'Y2K Drops', 'Minimalist Capsule', 'Airport Outfits']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Influencer Edits',
            items: ['Top Creator Picks', 'Runway Highlights', 'Stylist Recommendations', 'Celebrity Closets']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Seasonal Drops',
            items: ['Autumn Winter 2026', 'Festival Specials', 'Wedding Edit', 'Summer Resort']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Interactive Feed',
            items: ['Shoppable Videos', 'Daily Style Polls', 'Brand Spotlights', 'Customer Unboxings']
          }
        ]
      },
      {
        sections: [
          {
            title: 'Nexus Exclusives',
            items: ['Collaborations', 'Limited Edition Sneakers', 'Designer Popups', 'Sustainable Fashion']
          }
        ]
      }
    ]
  }
};

export const CategoryNav = () => {
  const { 
    selectedCategory, 
    setSelectedCategory, 
    selectedSubCategory, 
    setSelectedSubCategory,
    selectedGender, 
    setSelectedGender,
    clearAllFilters,
    sortBy, 
    setSortBy,
    products,
    setActiveModal
  } = useEcom();

  const [activeMenuKey, setActiveMenuKey] = useState(null);
  const hoverTimeoutRef = useRef(null);

  const handleMouseEnter = (key) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setActiveMenuKey(key);
  };

  const handleMouseLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setActiveMenuKey(null);
    }, 180);
  };

  const handleCategoryClick = (menuKey, menuData) => {
    setSelectedCategory(menuData.categoryKey);
    setSelectedGender(menuData.gender || null);
    setSelectedSubCategory(null);
    setActiveMenuKey(null);
    if (setActiveModal) setActiveModal(null);
  };

  const handleSubCategoryClick = (menuData, subCategoryTitle) => {
    setSelectedCategory(menuData.categoryKey);
    setSelectedGender(menuData.gender || null);
    setSelectedSubCategory(subCategoryTitle);
    setActiveMenuKey(null);
    if (setActiveModal) setActiveModal(null);
  };

  const hasActiveFilters = (selectedCategory && selectedCategory !== 'all') || selectedSubCategory || selectedGender;

  return (
    <div style={{ position: 'relative', zIndex: 90 }}>
      {/* 1. Primary Myntra-style Top Navigation Bar */}
      <nav 
        onMouseLeave={handleMouseLeave}
        style={{
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #eaeaec',
          boxShadow: '0 2px 4px rgba(0,0,0,0.04)',
          position: 'relative'
        }}
      >
        <div className="container" style={{
          display: 'flex',
          alignItems: 'stretch',
          justifyContent: 'space-between',
          height: '56px'
        }}>
          {/* Main Category Tabs */}
          <div className="category-nav-tabs" style={{ display: 'flex', alignItems: 'stretch', gap: '2px', overflowX: 'auto' }}>
            
            {/* All Products Tab */}
            <button
              onClick={() => {
                clearAllFilters();
                if (setActiveModal) setActiveModal(null);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0 18px',
                fontSize: '13px',
                fontWeight: (!hasActiveFilters && selectedCategory !== 'new-arrivals') ? '800' : '700',
                color: (!hasActiveFilters && selectedCategory !== 'new-arrivals') ? '#ff3e6c' : '#282c3f',
                background: 'none',
                border: 'none',
                borderBottom: (!hasActiveFilters && selectedCategory !== 'new-arrivals') ? '4px solid #ff3e6c' : '4px solid transparent',
                cursor: 'pointer',
                letterSpacing: '0.4px',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap'
              }}
            >
              <Sparkles size={14} style={{ color: (!hasActiveFilters && selectedCategory !== 'new-arrivals') ? '#ff3e6c' : '#94a3b8' }} />
              <span>ALL</span>
            </button>

            {/* New Arrivals Tab */}
            <button
              onClick={() => {
                setSelectedCategory('new-arrivals');
                setSelectedGender(null);
                setSelectedSubCategory(null);
                setSortBy('newest');
                setActiveMenuKey(null);
                if (setActiveModal) setActiveModal(null);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '0 18px',
                fontSize: '13px',
                fontWeight: (selectedCategory === 'new-arrivals') ? '900' : '700',
                color: (selectedCategory === 'new-arrivals') ? '#ff3e6c' : '#282c3f',
                background: 'none',
                border: 'none',
                borderBottom: (selectedCategory === 'new-arrivals') ? '4px solid #ff3e6c' : '4px solid transparent',
                cursor: 'pointer',
                letterSpacing: '0.4px',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap'
              }}
            >
              <span>NEW ARRIVALS</span>
              <span style={{
                backgroundColor: '#ff3e6c',
                color: '#ffffff',
                fontSize: '9px',
                fontWeight: '900',
                padding: '1px 5px',
                borderRadius: '4px',
                textTransform: 'uppercase',
                lineHeight: 1.1,
                letterSpacing: '0.5px'
              }}>
                NEW
              </span>
            </button>

            {/* Myntra Departments with Mega Menu triggers */}
            {Object.entries(MEGA_MENU_DATA).map(([key, data]) => {
              const isHovered = activeMenuKey === key;
              const isCurrent = (selectedGender && selectedGender === data.gender) || 
                                (!selectedGender && selectedCategory === data.categoryKey && data.categoryKey !== 'all');

              return (
                <div
                  key={key}
                  onMouseEnter={() => handleMouseEnter(key)}
                  style={{ display: 'flex', alignItems: 'stretch' }}
                >
                  <button
                    onClick={() => handleCategoryClick(key, data)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '0 18px',
                      fontSize: '13px',
                      fontWeight: (isHovered || isCurrent) ? '800' : '700',
                      color: (isHovered || isCurrent) ? '#ff3e6c' : '#282c3f',
                      background: 'none',
                      border: 'none',
                      borderBottom: (isHovered || isCurrent) ? '4px solid #ff3e6c' : '4px solid transparent',
                      cursor: 'pointer',
                      letterSpacing: '0.4px',
                      transition: 'all 0.15s ease',
                      whiteSpace: 'nowrap',
                      position: 'relative'
                    }}
                  >
                    <span>{data.label}</span>
                    {data.isNew && (
                      <span style={{
                        backgroundColor: '#ff3e6c',
                        color: '#ffffff',
                        fontSize: '9px',
                        fontWeight: '900',
                        padding: '1px 5px',
                        borderRadius: '4px',
                        textTransform: 'uppercase',
                        lineHeight: 1.1,
                        marginLeft: '2px',
                        letterSpacing: '0.5px'
                      }}>
                        NEW
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          {/* Navigation Items (All, Men, Women, etc.) */}
          </div>
        </div>

        {/* 2. Full-Width Multi-Column Mega Menu Dropdown */}
        {activeMenuKey && MEGA_MENU_DATA[activeMenuKey] && (
          <div
            className="mega-menu-desktop"
            onMouseEnter={() => handleMouseEnter(activeMenuKey)}
            onMouseLeave={handleMouseLeave}
            style={{
              position: 'absolute',
              top: '56px',
              left: 0,
              width: '100%',
              backgroundColor: '#ffffff',
              boxShadow: '0 20px 30px rgba(0,0,0,0.12)',
              borderBottom: '1px solid #eaeaec',
              zIndex: 999,
              animation: 'megaMenuFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          >
            <div className="container" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, 1fr)',
              gap: '24px',
              padding: '28px 24px 34px 24px',
              maxHeight: '78vh',
              overflowY: 'auto'
            }}>
              {MEGA_MENU_DATA[activeMenuKey].columns.map((col, colIdx) => (
                <div 
                  key={colIdx} 
                  style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: '22px',
                    borderRight: colIdx < 4 ? '1px solid #f5f5f6' : 'none',
                    paddingRight: colIdx < 4 ? '16px' : '0'
                  }}
                >
                  {col.sections.map((section, secIdx) => (
                    <div key={secIdx}>
                      <h4 style={{
                        fontSize: '13px',
                        fontWeight: '800',
                        color: '#ff3e6c',
                        textTransform: 'uppercase',
                        letterSpacing: '0.4px',
                        margin: '0 0 10px 0',
                        paddingBottom: '4px',
                        cursor: 'pointer'
                      }}
                      onClick={() => handleSubCategoryClick(MEGA_MENU_DATA[activeMenuKey], section.title)}
                      >
                        {section.title}
                      </h4>
                      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                        {section.items.map((item, itemIdx) => {
                          const isItemActive = selectedSubCategory === item;
                          return (
                            <li key={itemIdx} style={{ marginBottom: '6px' }}>
                              <button
                                onClick={() => handleSubCategoryClick(MEGA_MENU_DATA[activeMenuKey], item)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  padding: '2px 0',
                                  fontSize: '13px',
                                  color: isItemActive ? '#ff3e6c' : '#282c3f',
                                  fontWeight: isItemActive ? '800' : '400',
                                  cursor: 'pointer',
                                  textAlign: 'left',
                                  transition: 'color 0.15s, transform 0.15s',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.color = '#ff3e6c';
                                  e.currentTarget.style.fontWeight = '700';
                                }}
                                onMouseLeave={(e) => {
                                  if (!isItemActive) {
                                    e.currentTarget.style.color = '#282c3f';
                                    e.currentTarget.style.fontWeight = '400';
                                  }
                                }}
                              >
                                {isItemActive && <span style={{ color: '#ff3e6c' }}>•</span>}
                                <span>{item}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            
            {/* Mega menu bottom highlight bar */}
            <div style={{
              backgroundColor: '#fbfbfb',
              borderTop: '1px solid #f0f0f2',
              padding: '10px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '12px',
              color: '#64748b'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Flame size={15} style={{ color: '#ff3e6c' }} />
                <span>Explore genuine verified products from authorized brand sellers with next-day dispatch.</span>
              </div>
              <button
                onClick={() => handleCategoryClick(activeMenuKey, MEGA_MENU_DATA[activeMenuKey])}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#ff3e6c',
                  fontWeight: '800',
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer'
                }}
              >
                <span>View All {MEGA_MENU_DATA[activeMenuKey].label}</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* 3. Myntra-style Breadcrumb & Active Filter Bar */}
      {hasActiveFilters && (
        <div 
          className="category-breadcrumb-bar"
          style={{
            backgroundColor: '#fafbfc',
            borderBottom: '1px solid #eaebed',
            padding: '10px 0'
          }}
        >
          <div className="container" style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '0 16px'
          }}>
            {/* Breadcrumb Trail */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#64748b' }}>
              <span 
                onClick={clearAllFilters} 
                style={{ cursor: 'pointer', color: '#282c3f', fontWeight: '600' }}
              >
                Home
              </span>
              <span>/</span>
              {selectedGender && (
                <>
                  <span style={{ color: '#282c3f', fontWeight: '600', textTransform: 'capitalize' }}>
                    {selectedGender}
                  </span>
                  <span>/</span>
                </>
              )}
              {selectedCategory && selectedCategory !== 'all' && (
                <>
                  <span style={{ color: '#282c3f', fontWeight: '600', textTransform: 'capitalize' }}>
                    {selectedCategory}
                  </span>
                  <span>/</span>
                </>
              )}
              {selectedSubCategory && (
                <span style={{ color: '#ff3e6c', fontWeight: '800' }}>
                  {selectedSubCategory}
                </span>
              )}

              {/* Active Filter Chips */}
              <div style={{ display: 'flex', gap: '6px', marginLeft: '12px', flexWrap: 'wrap' }}>
                {selectedSubCategory && (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 10px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #ff3e6c',
                    color: '#ff3e6c',
                    borderRadius: '20px',
                    fontSize: '11px',
                    fontWeight: '700'
                  }}>
                    {selectedSubCategory}
                    <X size={12} style={{ cursor: 'pointer' }} onClick={() => setSelectedSubCategory(null)} />
                  </span>
                )}
                {selectedGender && (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 10px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #cbd5e1',
                    color: '#282c3f',
                    borderRadius: '20px',
                    fontSize: '11px',
                    fontWeight: '700',
                    textTransform: 'capitalize'
                  }}>
                    {selectedGender}
                    <X size={12} style={{ cursor: 'pointer' }} onClick={() => setSelectedGender(null)} />
                  </span>
                )}
              </div>
            </div>

            {/* Clear All Button */}
            <button
              onClick={clearAllFilters}
              style={{
                background: 'none',
                border: 'none',
                color: '#ff3e6c',
                fontSize: '12px',
                fontWeight: '800',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <X size={13} />
              <span>CLEAR ALL FILTERS</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
