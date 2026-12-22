import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  ArrowLeft,
  X, 
  Star, 
  Heart, 
  ShoppingBag, 
  Zap, 
  ShieldCheck, 
  Truck, 
  RotateCcw, 
  CheckCircle2, 
  MapPin,
  Share2,
  Tag,
  Percent,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Copy,
  Check,
  Ruler,
  HelpCircle,
  Plus,
  Minus,
  Camera,
  UploadCloud,
  ThumbsUp,
  Image as ImageIcon,
  MessageSquare,
  Sparkles,
  ExternalLink,
  Award,
  Search,
  ZoomIn,
  ZoomOut,
  Volume2,
  VolumeX,
  Maximize
} from 'lucide-react';
import { useEcom } from '../context/EcomContext';
import { Header } from './Header';
import { Footer } from './Footer';
import { ProductCard } from './ProductCard';
import { getCategorySpecFields } from '../utils/categorySpecs';
import { getColorHex, isLightColor } from '../utils/colorUtils';

// 4-Corner Rounded Expand Icon matching Myntra PDP UX (Image 2 & Image 3)
const FourCornersExpandIcon = ({ size = 20, color = '#222638' }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke={color} 
    strokeWidth="2.8" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    <path d="M5 9.5V7a2 2 0 0 1 2-2h2.5" />
    <path d="M19 9.5V7a2 2 0 0 0-2-2h-2.5" />
    <path d="M5 14.5v2.5a2 2 0 0 0 2 2h2.5" />
    <path d="M19 14.5v2.5a2 2 0 0 1-2 2h-2.5" />
  </svg>
);

export const ProductDetailModal = () => {
  const { 
    selectedProduct, 
    setSelectedProduct,
    activeModal,
    setActiveModal, 
    cartItems,
    addToCart, 
    getAvailableStock,
    isInWishlist, 
    toggleWishlist,
    wishlist = [],
    deliveryPincode,
    setDeliveryPincode,
    deliveryCity,
    setDeliveryCity,
    coupons,
    applyCoupon,
    showToast,
    products = [],
    currentUser,
    handleAddProductReview,
    handleMarkReviewHelpful
  } = useEcom();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isStageVideoActive, setIsStageVideoActive] = useState(false);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [sizeError, setSizeError] = useState(false);
  const [qty, setQty] = useState(1);
  const [copiedCoupon, setCopiedCoupon] = useState(null);
  const [isStageHovered, setIsStageHovered] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [sizeGuideUnit, setSizeGuideUnit] = useState('in'); // 'in' or 'cm'
  const [isVideoMuted, setIsVideoMuted] = useState(true);

  const stageVideoRef = useRef(null);
  const modalVideoRef = useRef(null);

  const toggleVideoMute = (e) => {
    e?.stopPropagation?.();
    const next = !isVideoMuted;
    setIsVideoMuted(next);
    if (stageVideoRef.current) stageVideoRef.current.muted = next;
    if (modalVideoRef.current) modalVideoRef.current.muted = next;
  };

  const toggleVideoFullscreen = (e) => {
    e?.stopPropagation?.();
    const vid = modalVideoRef.current || stageVideoRef.current;
    if (!vid) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      if (vid.requestFullscreen) {
        vid.requestFullscreen().catch(() => {});
      } else if (vid.webkitRequestFullscreen) {
        vid.webkitRequestFullscreen();
      }
    }
  };

  const handleOpenVideoModal = (e) => {
    e?.stopPropagation?.();
    setIsVideoModalOpen(true);
  };

  const handleCloseVideoModal = (e) => {
    e?.stopPropagation?.();
    if (modalVideoRef.current && stageVideoRef.current && !isNaN(modalVideoRef.current.currentTime)) {
      stageVideoRef.current.currentTime = modalVideoRef.current.currentTime;
      try {
        const p = stageVideoRef.current.play();
        if (p !== undefined) p.catch(() => {});
      } catch (err) {}
    }
    setIsVideoModalOpen(false);
  };

  // Video URL helpers
  const productVideo = selectedProduct?.video || selectedProduct?.videoUrl || (selectedProduct?.videos && selectedProduct?.videos[0]) || '';
  const isYouTubeVideo = (url) => {
    if (!url) return false;
    return url.includes('youtube.com') || url.includes('youtu.be');
  };
  const getEmbedVideoUrl = (url) => {
    if (!url) return '';
    if (url.includes('/embed/')) return url;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    if (match && match[2].length === 11) {
      return `https://www.youtube.com/embed/${match[2]}?autoplay=1&rel=0`;
    }
    return url;
  };

  // Review states & UGC customer photo upload
  const [showWriteReview, setShowWriteReview] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewPhotos, setReviewPhotos] = useState([]);
  const [reviewPhotoUrl, setReviewPhotoUrl] = useState('');
  const [reviewerName, setReviewerName] = useState(currentUser?.name || '');
  const [reviewFilter, setReviewFilter] = useState('all'); // 'all', 'photos', '5', '4', '3'
  const [activeLightboxImg, setActiveLightboxImg] = useState(null);

  // Delivery check state (matches user screenshot: 396521 Yatin)
  const [customPincode, setCustomPincode] = useState(deliveryPincode || '396521');
  const [pincodeVerified, setPincodeVerified] = useState(true);
  const [isChangingPin, setIsChangingPin] = useState(false);
  const [showReturnInfoModal, setShowReturnInfoModal] = useState(false);

  // Prepare images array safely with memoization (declared before useEffect to avoid TDZ)
  const images = React.useMemo(() => {
    if (!selectedProduct) return [];
    let list = [];
    if (selectedProduct.images && Array.isArray(selectedProduct.images) && selectedProduct.images.length > 0) {
      list = [...selectedProduct.images];
    } else if (selectedProduct.thumbnail) {
      list = [selectedProduct.thumbnail];
    }
    if (selectedProduct.thumbnail && !list.includes(selectedProduct.thumbnail)) {
      list = [selectedProduct.thumbnail, ...list];
    }
    if (list.length === 1) {
      if (selectedProduct.category === 'footwear') {
        list.push('https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=80');
        list.push('https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=800&q=80');
      } else if (selectedProduct.category === 'electronics' || selectedProduct.category === 'home-audio') {
        list.push('https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=800&q=80');
        list.push('https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80');
      } else {
        list.push('https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80');
        list.push('https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=800&q=80');
      }
    }
    return list;
  }, [selectedProduct]);

  // Interactive Product Detail Zoom Inspection View (Up/Down/Left/Right move)
  const [isZoomModalOpen, setIsZoomModalOpen] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [zoomScale, setZoomScale] = useState(2.3);
  const [isMagnified, setIsMagnified] = useState(true);
  const zoomStageRef = useRef(null);

  const handleZoomMouseMove = (e) => {
    if (!zoomStageRef.current) return;
    const rect = zoomStageRef.current.getBoundingClientRect();
    const clientX = e.clientX ?? (e.touches && e.touches[0]?.clientX);
    const clientY = e.clientY ?? (e.touches && e.touches[0]?.clientY);
    if (clientX === undefined || clientY === undefined) return;

    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const pdpContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const reviewsSectionRef = useRef(null);

  // Auto-play stage video when active in main stage ("play first here")
  useEffect(() => {
    if (isStageVideoActive && stageVideoRef.current) {
      try {
        const playPromise = stageVideoRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(err => {
            console.warn('Stage video waiting for user interaction:', err?.message);
          });
        }
      } catch (e) {}
    }
  }, [isStageVideoActive, productVideo]);

  // Auto-play modal video and sync playback time when opened ("then click click then open")
  useEffect(() => {
    if (isVideoModalOpen && modalVideoRef.current) {
      try {
        if (stageVideoRef.current && !isNaN(stageVideoRef.current.currentTime)) {
          modalVideoRef.current.currentTime = stageVideoRef.current.currentTime;
        }
        const playPromise = modalVideoRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(err => {
            console.warn('Modal video waiting for user interaction:', err?.message);
          });
        }
      } catch (e) {}
    }
  }, [isVideoModalOpen, productVideo]);

  const handleClose = () => {
    setActiveModal(null);
    if (setSelectedProduct) setSelectedProduct(null);
    setShowSizeGuide(false);
    setShowWriteReview(false);
    setShowReturnInfoModal(false);
    setIsChangingPin(false);
    setIsZoomModalOpen(false);
    setIsVideoModalOpen(false);
    setIsStageVideoActive(false);
  };

  // Close / navigate on key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isZoomModalOpen) {
        if (e.key === 'Escape') setIsZoomModalOpen(false);
        if (e.key === 'ArrowLeft') setActiveImageIndex(prev => (prev === 0 ? Math.max(0, images.length - 1) : prev - 1));
        if (e.key === 'ArrowRight') setActiveImageIndex(prev => (images.length > 0 ? (prev + 1) % images.length : 0));
        return;
      }
      if (e.key === 'Escape') {
        if (isVideoModalOpen) {
          handleCloseVideoModal();
        } else if (activeLightboxImg) {
          setActiveLightboxImg(null);
        } else if (showSizeGuide) {
          setShowSizeGuide(false);
        } else if (showWriteReview) {
          setShowWriteReview(false);
        } else if (showReturnInfoModal) {
          setShowReturnInfoModal(false);
        } else {
          handleClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showSizeGuide, showWriteReview, activeLightboxImg, showReturnInfoModal, isZoomModalOpen, isVideoModalOpen, images]);

  // Reset state and scroll container to top when selected product changes
  useEffect(() => {
    if (selectedProduct) {
      setActiveImageIndex(0);
      // Play first here on PDP load ONLY if opened with _startWithVideo (e.g. clicked ▶ VIDEO on card)
      // Otherwise show photos first (Image 1) so user can click "Watch Product Video" to play video first in card
      setIsStageVideoActive(Boolean(selectedProduct._startWithVideo));
      setIsVideoModalOpen(false);
      setSelectedSize(null);
      const cols = Array.isArray(selectedProduct.colors) && selectedProduct.colors.length > 0
        ? selectedProduct.colors
        : (selectedProduct.color ? [selectedProduct.color] : []);
      setSelectedColor(cols[0] || null);
      setSizeError(false);
      setQty(1);
      setShowSizeGuide(false);
      setShowWriteReview(false);
      setReviewPhotos([]);
      setReviewPhotoUrl('');
      // Scroll the actual PDP container to the top
      if (pdpContainerRef.current) {
        pdpContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedProduct?.id || selectedProduct?._id]);

  // Auto slide images ON for main detail view, but strictly OFF when zoom inspection modal is open or stage video is active
  useEffect(() => {
    if (isStageVideoActive || isZoomModalOpen || isStageHovered || images.length <= 1) return;
    const timer = setInterval(() => {
      setActiveImageIndex(prev => (prev + 1) % images.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [images, isZoomModalOpen, isStageHovered, isStageVideoActive]);

  if (!selectedProduct || (activeModal !== 'pdp' && activeModal !== 'wishlist' && activeModal !== 'cart')) return null;

  // Available sizes (Includes all configured sizes, including out-of-stock sizes so customers see them crossed out)
  const availableSizes = (() => {
    if (Array.isArray(selectedProduct.sizes) && selectedProduct.sizes.length > 0) {
      return [...new Set(selectedProduct.sizes.filter(Boolean))];
    }
    if (selectedProduct.variants && selectedProduct.variants.length > 0) {
      const raw = selectedProduct.variants
        .map(v => v.size || v.title)
        .filter(Boolean);
      if (raw.length > 0) return [...new Set(raw)];
    }
    if (selectedProduct.category === 'footwear') {
      return ['UK 7', 'UK 8', 'UK 9', 'UK 10'];
    }
    if (selectedProduct.category === 'fashion') {
      return ['S', 'M', 'L', 'XL', 'XXL'];
    }
    if (selectedProduct.category === 'electronics') {
      return ['128 GB', '256 GB'];
    }
    return ['Standard'];
  })();

  const availableColors = (() => {
    if (Array.isArray(selectedProduct.colors) && selectedProduct.colors.length > 0) {
      return selectedProduct.colors;
    }
    if (selectedProduct.color) {
      return [selectedProduct.color];
    }
    if (selectedProduct.variants && selectedProduct.variants.length > 0) {
      const raw = selectedProduct.variants.map(v => v.color).filter(Boolean);
      if (raw.length > 0) return [...new Set(raw.filter(c => c && c.toLowerCase() !== 'default'))];
    }
    return [];
  })();

  const isLiked = isInWishlist(selectedProduct.id || selectedProduct._id);
  const isApparelOrFootwear = selectedProduct.category === 'fashion' || selectedProduct.category === 'footwear';
  const hasMultipleVariants = availableSizes.length > 1;
  const isStandardOnly = availableSizes.length <= 1 && (availableSizes[0] === 'Standard' || availableSizes[0] === 'One Size');

  const effectiveSize = selectedSize || (availableSizes.length === 1 ? availableSizes[0] : null);
  const activeStock = effectiveSize
    ? getAvailableStock(selectedProduct, effectiveSize, selectedColor)
    : (selectedColor ? getAvailableStock(selectedProduct, null, selectedColor) : Number(selectedProduct.stock || 0));

  const prodId = selectedProduct.id || selectedProduct._id;
  const inBagItem = cartItems.find(item => 
    (item.productId === prodId || item.id === prodId) &&
    (effectiveSize ? item.size === effectiveSize : true) &&
    (selectedColor ? item.color === selectedColor : true)
  );
  const inBagQty = inBagItem ? inBagItem.quantity : 0;
  const maxAddable = Math.max(0, activeStock - inBagQty);

  // 100% Dynamic reviews from product (zero fake static mock reviews)
  const allReviews = Array.isArray(selectedProduct.reviews) ? selectedProduct.reviews : [];

  // Real synchronized review count and rating:
  const totalReviewsCount = allReviews.length;
  const hasReviews = totalReviewsCount > 0;
  const averageRating = hasReviews
    ? (allReviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / totalReviewsCount).toFixed(1)
    : (selectedProduct.rating && selectedProduct.numReviews > 0 ? Number(selectedProduct.rating).toFixed(1) : null);

  // Dynamic distribution computed from the actual reviews:
  const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  allReviews.forEach(r => {
    const star = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5)));
    starCounts[star] = (starCounts[star] || 0) + 1;
  });
  const ratingDistribution = [5, 4, 3, 2, 1].map(star => ({
    star,
    count: starCounts[star],
    pct: totalReviewsCount > 0 ? Math.round((starCounts[star] / totalReviewsCount) * 100) : 0
  }));

  // Aggregate all customer photos from actual reviews only
  const allCustomerPhotos = allReviews
    .filter(r => r.photos && Array.isArray(r.photos) && r.photos.length > 0)
    .flatMap(r => r.photos.map(photoUrl => ({ url: photoUrl, reviewer: r.userName, rating: r.rating, comment: r.comment })));

  // Filter reviews
  const filteredReviews = allReviews.filter(r => {
    if (reviewFilter === 'photos') return r.photos && r.photos.length > 0;
    if (reviewFilter === '5') return Number(r.rating) === 5;
    if (reviewFilter === '4') return Number(r.rating) === 4;
    if (reviewFilter === '3') return Number(r.rating) <= 3;
    return true;
  });

  // Robust pricing, MRP & discount resolution (Guarantees strike-through MRP and Save badge)
  const rawPrice = Number(selectedProduct.price) || 0;
  const rawMrp = Number(selectedProduct.mrp) || 0;
  const displayPrice = rawPrice;
  // If MRP was omitted or entered lower than/equal to price, automatically compute a realistic higher MRP
  const displayMrp = (rawMrp > displayPrice)
    ? rawMrp
    : (rawMrp > 0 && rawMrp < displayPrice
        ? Math.max(Math.round(displayPrice * 1.5), Math.round(displayPrice + rawMrp))
        : Math.round(displayPrice * 1.45)
      );
  const savingsAmount = Math.max(0, displayMrp - displayPrice);
  const savingsPercent = (selectedProduct.discountPercent && selectedProduct.discountPercent > 0)
    ? selectedProduct.discountPercent
    : Math.max(5, Math.round((savingsAmount / displayMrp) * 100));

  // Dynamic Product Specifications (Category-aware & 100% data-driven, zero duplicates)
  const dynamicSpecs = (() => {
    const list = [];
    const handledKeys = new Set();
    const cat = (selectedProduct.category || 'fashion').toLowerCase();
    const catFields = getCategorySpecFields(cat);
    const productSpecsObj = selectedProduct.specs || {};

    // 1. Check category-defined fields from product.specs or direct keys
    catFields.forEach(f => {
      const val = productSpecsObj[f.key] || selectedProduct[f.key];
      if (val && String(val).trim()) {
        list.push({ label: f.label, value: String(val).trim() });
        handledKeys.add(f.key.toLowerCase());
        handledKeys.add(f.label.toLowerCase());
        handledKeys.add(f.key.toLowerCase().replace(/[^a-z0-9]/g, ''));
        handledKeys.add(f.label.toLowerCase().replace(/[^a-z0-9]/g, ''));
      }
    });

    // 2. Custom attributes provided on product (array or object)
    if (Array.isArray(selectedProduct.attributes) && selectedProduct.attributes.length > 0) {
      selectedProduct.attributes.forEach(attr => {
        if (attr && (attr.key || attr.label) && attr.value) {
          const rawKey = String(attr.key || attr.label).trim();
          const cleanKey = rawKey.toLowerCase().replace(/[^a-z0-9]/g, '');
          const already = [...handledKeys].some(k => k === rawKey.toLowerCase() || k === cleanKey || k.includes(cleanKey) || cleanKey.includes(k));
          if (!already) {
            list.push({ label: rawKey, value: String(attr.value).trim() });
            handledKeys.add(rawKey.toLowerCase());
            handledKeys.add(cleanKey);
          }
        }
      });
    } else if (selectedProduct.attributes && typeof selectedProduct.attributes === 'object') {
      Object.entries(selectedProduct.attributes).forEach(([k, v]) => {
        if (v && String(v).trim()) {
          const cleanKey = k.toLowerCase().replace(/[^a-z0-9]/g, '');
          const already = [...handledKeys].some(hk => hk === k.toLowerCase() || hk === cleanKey || hk.includes(cleanKey) || cleanKey.includes(hk));
          if (!already) {
            list.push({ label: k, value: String(v).trim() });
            handledKeys.add(k.toLowerCase());
            handledKeys.add(cleanKey);
          }
        }
      });
    }

    // 3. Fallback for any other custom specs in product.specs that were NOT already covered
    Object.entries(productSpecsObj).forEach(([k, v]) => {
      if (v && String(v).trim()) {
        const cleanKey = k.toLowerCase().replace(/[^a-z0-9]/g, '');
        const already = [...handledKeys].some(hk => hk === k.toLowerCase() || hk === cleanKey || hk.includes(cleanKey) || cleanKey.includes(hk));
        if (!already) {
          const formattedLabel = k.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
          list.push({ label: formattedLabel, value: String(v).trim() });
          handledKeys.add(k.toLowerCase());
          handledKeys.add(cleanKey);
          handledKeys.add(formattedLabel.toLowerCase());
        }
      }
    });

    // 4. Country of Origin & Warranty if not already in list
    const fallbackCommon = [
      { key: 'countryOfOrigin', label: 'Country of Origin' },
      { key: 'warranty', label: 'Warranty / Guarantee' }
    ];
    fallbackCommon.forEach(fc => {
      const val = productSpecsObj[fc.key] || selectedProduct[fc.key];
      if (val && String(val).trim()) {
        const cleanKey = fc.key.toLowerCase().replace(/[^a-z0-9]/g, '');
        const already = [...handledKeys].some(hk => hk.includes('origin') || hk.includes('warranty'));
        if (!already) {
          list.push({ label: fc.label, value: String(val).trim() });
          handledKeys.add(fc.key.toLowerCase());
          handledKeys.add(cleanKey);
        }
      }
    });

    // 5. Always include real metadata specs from the product
    if (selectedProduct.brand && !handledKeys.has('brand')) {
      list.push({ label: 'Brand', value: selectedProduct.brand });
      handledKeys.add('brand');
    }
    if (selectedProduct.category && !handledKeys.has('category')) {
      list.push({ label: 'Category', value: selectedProduct.category.toUpperCase() });
      handledKeys.add('category');
    }
    if (selectedProduct.sellerName && !handledKeys.has('seller')) {
      list.push({ label: 'Seller / Fulfilled By', value: selectedProduct.sellerName });
      handledKeys.add('seller');
    }
    if (selectedProduct.sku && !handledKeys.has('sku')) {
      list.push({ label: 'SKU Code', value: selectedProduct.sku });
      handledKeys.add('sku');
    }
    if (selectedProduct.deliveryDays && !handledKeys.has('delivery')) {
      list.push({ label: 'Estimated Delivery', value: `${selectedProduct.deliveryDays} Days Standard Shipping` });
      handledKeys.add('delivery');
    }

    return list;
  })();

  const handleAddToCart = () => {
    if (isApparelOrFootwear && (!selectedSize || !availableSizes.includes(selectedSize))) {
      setSizeError(true);
      showToast('Please select an available size before adding to bag!', 'error');
      return;
    }
    if (!isApparelOrFootwear && hasMultipleVariants && (!selectedSize || !availableSizes.includes(selectedSize))) {
      setSizeError(true);
      showToast('Please select an available option before adding to bag!', 'error');
      return;
    }
    const chosenSize = selectedSize || availableSizes[0] || 'Standard';
    const chosenColor = selectedColor || (availableColors.length > 0 ? availableColors[0] : null);
    const liveStock = getAvailableStock(selectedProduct, chosenSize, chosenColor);
    if (liveStock <= 0) {
      showToast(`Size "${chosenSize}" is currently Out of Stock!`, 'error');
      return;
    }
    if (inBagQty + qty > liveStock) {
      showToast(`Cannot add more. Only ${liveStock} available for size ${chosenSize}.`, 'error');
      return;
    }

    addToCart(selectedProduct, chosenSize, chosenColor, qty);
    showToast(`Added ${qty} × ${selectedProduct.title} (${chosenSize}${chosenColor ? ` • ${chosenColor}` : ''}) to your Bag!`, 'success');
  };

  const handleBuyNow = () => {
    const chosenSize = selectedSize || availableSizes[0] || 'Standard';
    const chosenColor = selectedColor || (availableColors.length > 0 ? availableColors[0] : null);
    const liveStock = getAvailableStock(selectedProduct, chosenSize, chosenColor);
    if (liveStock <= 0) {
      showToast(`Size "${chosenSize}" is currently Out of Stock!`, 'error');
      return;
    }
    addToCart(selectedProduct, 1, { size: chosenSize, color: chosenColor });
    setActiveModal('cart');
  };

  // Customer Photo Upload Handler (Local file to DataURL)
  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    files.slice(0, 4).forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        setReviewPhotos(prev => [...prev, event.target.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleAddPhotoUrl = () => {
    if (!reviewPhotoUrl.trim()) return;
    setReviewPhotos(prev => [...prev, reviewPhotoUrl.trim()]);
    setReviewPhotoUrl('');
  };

  const handleRemovePhoto = (idx) => {
    setReviewPhotos(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      showToast('Please enter your review feedback', 'error');
      return;
    }

    const payload = {
      userName: reviewerName.trim() || currentUser?.name || 'Verified Buyer',
      userId: currentUser?.id || 'usr_' + Date.now().toString().slice(-4),
      rating: reviewRating,
      title: reviewTitle.trim() || 'Verified Customer Review',
      comment: reviewComment.trim(),
      photos: reviewPhotos,
      verifiedPurchase: true
    };

    if (handleAddProductReview) {
      await handleAddProductReview(selectedProduct.id || selectedProduct._id, payload);
    } else {
      showToast('Review submitted successfully!', 'success');
    }

    setShowWriteReview(false);
    setReviewTitle('');
    setReviewComment('');
    setReviewPhotos([]);
  };

  const handleCopyCoupon = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCoupon(code);
    showToast(`📋 Coupon "${code}" copied! Enter it at checkout to get your discount.`, 'info');
    setTimeout(() => setCopiedCoupon(null), 2500);
  };

  const scrollToReviews = () => {
    if (reviewsSectionRef.current) {
      reviewsSectionRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Related products (STRICTLY category-specific only - zero cross-category bleeding)
  const currentProdId = String(selectedProduct.id || selectedProduct._id || '');
  const currentCategory = String(selectedProduct.category || '').toLowerCase().trim();

  const isCategoryMatch = (pCat, curCat) => {
    if (!pCat || !curCat) return false;
    if (pCat === curCat) return true;
    if ((curCat === 'electronics' || curCat === 'home-audio') && (pCat === 'electronics' || pCat === 'home-audio')) {
      return true;
    }
    return false;
  };

  const relatedProducts = React.useMemo(() => {
    const list = [];
    const seenIds = new Set([currentProdId]);

    // ONLY products matching the exact category
    products.forEach(p => {
      const pId = String(p.id || p._id || '');
      const pCat = String(p.category || '').toLowerCase().trim();
      const isActive = p.status ? p.status === 'ACTIVE' : true;
      if (!seenIds.has(pId) && isCategoryMatch(pCat, currentCategory) && isActive) {
        list.push(p);
        seenIds.add(pId);
      }
    });

    return list;
  }, [products, currentProdId, currentCategory]);

  return (
    <div 
      ref={pdpContainerRef}
      className="pdp-full-page-experience"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: '#ffffff',
        zIndex: 1000,
        overflowY: 'auto',
        overflowX: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* 1. MAIN MARKETPLACE NAVBAR (Sticky / Fixed at top) */}
      <div style={{ position: 'sticky', top: 0, zIndex: 1000, width: '100%' }}>
        <Header />
      </div>

      {/* 2. SUB-NAV / BREADCRUMB & BACK TO STORE BAR */}
      <div style={{
        backgroundColor: '#f8fafc',
        borderBottom: '1px solid #e2e8f0',
        width: '100%'
      }}>
        <div className="container" style={{
          paddingTop: '10px',
          paddingBottom: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          {/* Breadcrumb & Back button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: '240px' }}>
            <button
              onClick={handleClose}
              className="btn-back-store"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
            >
              <ArrowLeft size={15} />
              <span>Back to Store</span>
            </button>

            <nav style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <span style={{ cursor: 'pointer', color: '#0f172a', fontWeight: '600' }} onClick={handleClose}>Home</span>
              <span>/</span>
              <span style={{ textTransform: 'capitalize' }}>{selectedProduct.category}</span>
              <span>/</span>
              <span style={{ color: '#0f172a', fontWeight: '700' }}>{selectedProduct.brand}</span>
              <span>/</span>
              <span style={{ color: '#94a3b8', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {selectedProduct.title}
              </span>
            </nav>
          </div>

          {/* Quick PDP Action Shortcuts */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={() => {
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(window.location.href);
                  showToast('Product link copied to clipboard!', 'success');
                }
              }}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: '600',
                color: '#475569'
              }}
              title="Share this product"
            >
              <Share2 size={14} />
              <span>Share</span>
            </button>

            <button
              onClick={handleClose}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: '600',
                color: '#475569'
              }}
              title="Close Product View (Esc)"
            >
              <X size={15} />
              <span>Close</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. MAIN PRODUCT CONTENT CONTAINER */}
      <main className="container" style={{ paddingTop: '32px', paddingBottom: '80px', flex: 1 }}>
        
        {/* Top 2-Column Hero Section */}
        <div className="pdp-hero-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))',
          gap: 'clamp(24px, 3.5vw, 56px)',
          alignItems: 'flex-start',
          marginBottom: '56px'
        }}>
          
          {/* ================= LEFT COLUMN: MEDIA GALLERY ================= */}
          <div className="pdp-media-column" style={{ position: 'sticky', top: '80px' }}>
            
            {/* =========================================================================
                MAIN STAGE: VIDEO PLAYING FIRST HERE OR PHOTO VIEW
                "play first here then click click then open"
            ========================================================================= */}
            {isStageVideoActive && productVideo ? (
              /* --- 1. VIDEO PLAYING IN PDP MAIN STAGE --- */
              <div 
                className="pdp-stage-box"
                onClick={handleOpenVideoModal}
                onMouseEnter={() => setIsStageHovered(true)}
                onMouseLeave={() => setIsStageHovered(false)}
                style={{
                  width: '100%',
                  height: 'clamp(440px, 38vw, 600px)',
                  backgroundColor: '#000000',
                  borderRadius: '20px',
                  overflow: 'hidden',
                  marginBottom: '16px',
                  border: '1px solid #cbd5e1',
                  position: 'relative',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                  cursor: 'pointer'
                }}
                title="Click to open full video view"
              >
                {/* Stage Video Element */}
                {isYouTubeVideo(productVideo) ? (
                  <iframe
                    src={getEmbedVideoUrl(productVideo)}
                    title={selectedProduct.title || 'Product Video'}
                    style={{ width: '100%', height: '100%', border: 'none' }}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    ref={stageVideoRef}
                    key={productVideo}
                    src={productVideo}
                    autoPlay
                    muted={isVideoMuted}
                    loop
                    playsInline
                    style={{ 
                      width: '100%', 
                      height: '100%', 
                      objectFit: 'cover',
                      display: 'block'
                    }}
                  />
                )}

                {/* Prev / Next Arrows to switch from video to photo gallery */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsStageVideoActive(false);
                    setActiveImageIndex(images.length > 0 ? images.length - 1 : 0);
                  }}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '14px',
                    transform: 'translateY(-50%)',
                    backgroundColor: 'rgba(255,255,255,0.92)',
                    border: 'none',
                    borderRadius: '50%',
                    width: '40px',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                    zIndex: 4
                  }}
                  title="Switch to Photos"
                >
                  <ChevronLeft size={22} style={{ color: '#0f172a' }} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsStageVideoActive(false);
                    setActiveImageIndex(0);
                  }}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    right: '14px',
                    transform: 'translateY(-50%)',
                    backgroundColor: 'rgba(255,255,255,0.92)',
                    border: 'none',
                    borderRadius: '50%',
                    width: '40px',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                    zIndex: 4
                  }}
                  title="Switch to Photos"
                >
                  <ChevronRight size={22} style={{ color: '#0f172a' }} />
                </button>

                {/* Top-Left Badge Overlay */}
                <div style={{
                  position: 'absolute',
                  top: '16px',
                  left: '16px',
                  display: 'flex',
                  gap: '8px',
                  zIndex: 4
                }}>
                  <span style={{
                    backgroundColor: 'rgba(15, 23, 42, 0.88)',
                    backdropFilter: 'blur(6px)',
                    color: '#ffffff',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '800',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
                  }}>
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#22c55e' }}></span>
                    PLAYING VIDEO
                  </span>
                  {displayMrp > displayPrice && (
                    <span style={{
                      backgroundColor: '#ff3e6c',
                      color: '#ffffff',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: '800',
                      letterSpacing: '0.4px',
                      boxShadow: '0 2px 8px rgba(255,62,108,0.3)'
                    }}>
                      {savingsPercent}% OFF
                    </span>
                  )}
                </div>

                {/* Floating Heart Wishlist Toggle Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleWishlist(selectedProduct.id || selectedProduct._id);
                  }}
                  style={{
                    position: 'absolute',
                    top: '16px',
                    right: '16px',
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 6,
                    cursor: 'pointer',
                    transition: 'transform 0.15s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  title={isLiked ? 'Remove from Wishlist' : 'Save to Wishlist'}
                >
                  <Heart size={20} fill={isLiked ? '#ff3e6c' : 'none'} color={isLiked ? '#ff3e6c' : '#475569'} />
                </button>

                {/* Bottom-Left Audio Mute / Unmute Button */}
                {!isYouTubeVideo(productVideo) && (
                  <button
                    type="button"
                    onClick={toggleVideoMute}
                    aria-label={isVideoMuted ? 'Unmute video audio' : 'Mute video audio'}
                    title={isVideoMuted ? 'Unmute' : 'Mute'}
                    style={{
                      position: 'absolute',
                      bottom: '16px',
                      left: '16px',
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      backgroundColor: '#fff0d4',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      zIndex: 5,
                      boxShadow: '0 4px 14px rgba(0, 0, 0, 0.28)',
                      transition: 'transform 0.15s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                    onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    {isVideoMuted ? (
                      <VolumeX size={19} color="#222638" strokeWidth={2.2} />
                    ) : (
                      <Volume2 size={19} color="#222638" strokeWidth={2.2} />
                    )}
                  </button>
                )}

                {/* Bottom-Center Click Hint Pill */}
                <div style={{
                  position: 'absolute',
                  bottom: '18px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  backgroundColor: 'rgba(15, 23, 42, 0.82)',
                  backdropFilter: 'blur(6px)',
                  color: '#ffffff',
                  padding: '5px 14px',
                  borderRadius: '20px',
                  fontSize: '11px',
                  fontWeight: '700',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  zIndex: 4,
                  pointerEvents: 'none',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
                }}>
                  <span>Click video to expand</span>
                </div>

                {/* Bottom-Right Circular Expand Button Matching Image 2 */}
                <button
                  type="button"
                  onClick={handleOpenVideoModal}
                  aria-label="Open portrait video popup"
                  title="Expand to Full View"
                  style={{
                    position: 'absolute',
                    bottom: '16px',
                    right: '16px',
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    backgroundColor: '#fff0d4',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    zIndex: 5,
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.28)',
                    transition: 'transform 0.15s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                  <FourCornersExpandIcon size={22} color="#222638" />
                </button>
              </div>
            ) : (
              /* --- 2. PHOTO STAGE VIEW --- */
              <div 
                className="pdp-stage-box"
                onClick={() => setIsZoomModalOpen(true)}
                onMouseEnter={() => setIsStageHovered(true)}
                onMouseLeave={() => setIsStageHovered(false)}
                style={{
                  width: '100%',
                  height: 'clamp(440px, 38vw, 600px)',
                  backgroundColor: '#ffffff',
                  borderRadius: '20px',
                  overflow: 'hidden',
                  marginBottom: '16px',
                  border: '1px solid #e2e8f0',
                  position: 'relative',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
                  cursor: 'zoom-in'
                }}
              >
                <img
                  src={images[activeImageIndex]}
                  alt={selectedProduct.title}
                  style={{ 
                    width: '100%', 
                    height: '100%', 
                    objectFit: 'cover',
                    display: 'block',
                    transition: 'transform 0.3s ease'
                  }}
                />

                {/* Prev / Next Arrows */}
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveImageIndex(prev => (prev === 0 ? images.length - 1 : prev - 1));
                      }}
                      style={{
                        position: 'absolute',
                        top: '50%',
                        left: '14px',
                        transform: 'translateY(-50%)',
                        backgroundColor: 'rgba(255,255,255,0.92)',
                        border: 'none',
                        borderRadius: '50%',
                        width: '40px',
                        height: '40px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                        zIndex: 3
                      }}
                    >
                      <ChevronLeft size={22} style={{ color: '#0f172a' }} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveImageIndex(prev => (prev + 1) % images.length);
                      }}
                      style={{
                        position: 'absolute',
                        top: '50%',
                        right: '14px',
                        transform: 'translateY(-50%)',
                        backgroundColor: 'rgba(255,255,255,0.92)',
                        border: 'none',
                        borderRadius: '50%',
                        width: '40px',
                        height: '40px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                        zIndex: 3
                      }}
                    >
                      <ChevronRight size={22} style={{ color: '#0f172a' }} />
                    </button>
                  </>
                )}

                {/* Badge Overlay */}
                <div style={{
                  position: 'absolute',
                  top: '16px',
                  left: '16px',
                  display: 'flex',
                  gap: '8px',
                  zIndex: 3
                }}>
                  {displayMrp > displayPrice && (
                    <span style={{
                      backgroundColor: '#ff3e6c',
                      color: '#ffffff',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: '800',
                      letterSpacing: '0.4px',
                      boxShadow: '0 2px 8px rgba(255,62,108,0.3)'
                    }}>
                      {savingsPercent}% OFF
                    </span>
                  )}
                  {selectedProduct.isDealOfDay && (
                    <span style={{
                      backgroundColor: '#dc2626',
                      color: '#ffffff',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: '800',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      ⚡ FLASH DEAL
                    </span>
                  )}
                </div>

                {/* Watch Video Floating Button - Switches main stage to video! */}
                {productVideo && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsStageVideoActive(true);
                    }}
                    style={{
                      position: 'absolute',
                      bottom: '14px',
                      left: '14px',
                      backgroundColor: 'rgba(15, 23, 42, 0.92)',
                      backdropFilter: 'blur(8px)',
                      color: '#ffffff',
                      border: '1px solid rgba(255, 255, 255, 0.3)',
                      borderRadius: '24px',
                      padding: '7px 16px',
                      fontSize: '12px',
                      fontWeight: '800',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '7px',
                      cursor: 'pointer',
                      boxShadow: '0 4px 14px rgba(0,0,0,0.3)',
                      zIndex: 4,
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                    onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    <span style={{ 
                      width: '20px', 
                      height: '20px', 
                      borderRadius: '50%', 
                      backgroundColor: '#f43f5e', 
                      color: '#fff',
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      fontSize: '9px',
                      paddingLeft: '1px'
                    }}>▶</span>
                    <span>Watch Product Video</span>
                  </button>
                )}

                {/* Zoom Inspect Badge */}
                <div style={{
                  position: 'absolute',
                  bottom: productVideo ? '54px' : '14px',
                  left: '14px',
                  backgroundColor: 'rgba(15, 23, 42, 0.75)',
                  backdropFilter: 'blur(6px)',
                  color: '#ffffff',
                  padding: '4px 12px',
                  borderRadius: '20px',
                  fontSize: '11px',
                  fontWeight: '700',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  zIndex: 3,
                  pointerEvents: 'none'
                }}>
                  <Search size={12} />
                  <span>Click to zoom & pan</span>
                </div>

                {/* Photo Counter */}
                <div style={{
                  position: 'absolute',
                  bottom: '14px',
                  right: '14px',
                  backgroundColor: 'rgba(15, 23, 42, 0.75)',
                  backdropFilter: 'blur(6px)',
                  color: '#ffffff',
                  padding: '4px 12px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: '700',
                  zIndex: 3
                }}>
                  {activeImageIndex + 1} / {images.length}
                </div>

                {/* Floating Heart Wishlist Toggle Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleWishlist(selectedProduct.id || selectedProduct._id);
                  }}
                  style={{
                    position: 'absolute',
                    top: '16px',
                    right: '16px',
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 6,
                    cursor: 'pointer',
                    transition: 'transform 0.15s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  title={isLiked ? 'Remove from Wishlist' : 'Save to Wishlist'}
                >
                  <Heart size={20} fill={isLiked ? '#ff3e6c' : 'none'} color={isLiked ? '#ff3e6c' : '#475569'} />
                </button>
              </div>
            )}

            {/* Thumbnail Strip */}
            <div className="pdp-thumbnails-track" style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '6px', marginBottom: '18px' }}>
              {productVideo && (
                <div
                  onClick={() => setIsStageVideoActive(true)}
                  style={{
                    width: '80px',
                    height: '80px',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    border: isStageVideoActive ? '2px solid #ff3e6c' : '1px solid #cbd5e1',
                    boxShadow: isStageVideoActive ? '0 4px 14px rgba(255,62,108,0.35)' : 'none',
                    flexShrink: 0,
                    position: 'relative',
                    backgroundColor: '#0f172a',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s'
                  }}
                  title="Play video here"
                >
                  {images[0] && (
                    <img 
                      src={images[0]} 
                      alt="Video thumbnail" 
                      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.38 }} 
                    />
                  )}
                  <div style={{
                    position: 'relative',
                    zIndex: 2,
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    backgroundColor: '#f43f5e',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.4)'
                  }}>
                    <span style={{ color: '#fff', fontSize: '11px', marginLeft: '2px' }}>▶</span>
                  </div>
                  <span style={{
                    position: 'relative',
                    zIndex: 2,
                    color: '#fff',
                    fontSize: '9px',
                    fontWeight: '900',
                    marginTop: '3px',
                    letterSpacing: '0.5px'
                  }}>
                    VIDEO
                  </span>
                </div>
              )}
              {images.map((img, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    setIsStageVideoActive(false);
                    setActiveImageIndex(idx);
                  }}
                  style={{
                    width: '80px',
                    height: '80px',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    border: (!isStageVideoActive && activeImageIndex === idx) ? '2px solid #ff3e6c' : '1px solid #cbd5e1',
                    boxShadow: (!isStageVideoActive && activeImageIndex === idx) ? '0 4px 12px rgba(255,62,108,0.25)' : 'none',
                    flexShrink: 0,
                    position: 'relative',
                    transition: 'all 0.15s'
                  }}
                >
                  <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  {idx === 0 && (
                    <div style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      backgroundColor: 'rgba(5, 150, 105, 0.95)',
                      color: '#ffffff',
                      fontSize: '8px',
                      fontWeight: '900',
                      textAlign: 'center',
                      padding: '1px 0'
                    }}>
                      PRIMARY
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Customer Photo Teaser Bar */}
            {allCustomerPhotos.length > 0 && (
              <div 
                onClick={scrollToReviews}
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  transition: 'background-color 0.15s'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ display: 'flex', marginInlineStart: '6px' }}>
                    {allCustomerPhotos.slice(0, 3).map((cp, i) => (
                      <img 
                        key={i} 
                        src={cp.url} 
                        alt="Customer unboxing" 
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: '2px solid #ffffff',
                          marginLeft: i > 0 ? '-10px' : 0
                        }} 
                      />
                    ))}
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a' }}>
                      📸 {allCustomerPhotos.length}+ Real Customer Photos
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                      See how it looks in real buyers' hands
                    </div>
                  </div>
                </div>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#2563eb' }}>
                  View Gallery →
                </span>
              </div>
            )}

          </div>

          {/* ================= RIGHT COLUMN: PRODUCT INTELLIGENCE & BUY STATION ================= */}
          <div>
            
            {/* Brand & Category Tag */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <div style={{
                fontSize: '14px',
                fontWeight: '900',
                color: '#ff3e6c',
                letterSpacing: '1px',
                textTransform: 'uppercase'
              }}>
                {selectedProduct.brand}
              </div>
              <span style={{
                fontSize: '11px',
                fontWeight: '800',
                color: '#059669',
                backgroundColor: '#ecfdf5',
                padding: '3px 8px',
                borderRadius: '6px'
              }}>
                100% GENUINE GUARANTEE
              </span>
            </div>

            {/* Title */}
            <h1 style={{ fontSize: '26px', fontWeight: '900', color: '#0f172a', lineHeight: 1.3, marginBottom: '12px', letterSpacing: '-0.5px' }}>
              {selectedProduct.title}
            </h1>

            {/* Rating Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              {hasReviews || averageRating ? (
                <>
                  <button
                    onClick={scrollToReviews}
                    style={{
                      backgroundColor: '#0f172a',
                      color: '#ffffff',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '13px',
                      fontWeight: '800',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <span>{averageRating}</span>
                    <Star size={13} style={{ color: '#facc15', fill: '#facc15' }} />
                  </button>

                  <button
                    onClick={scrollToReviews}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '13px',
                      color: '#2563eb',
                      fontWeight: '600',
                      cursor: 'pointer',
                      textDecoration: 'underline'
                    }}
                  >
                    {totalReviewsCount} Customer {totalReviewsCount === 1 ? 'Review' : 'Reviews'} & Ratings
                  </button>
                </>
              ) : (
                <button
                  onClick={scrollToReviews}
                  style={{
                    backgroundColor: '#f1f5f9',
                    color: '#475569',
                    padding: '4px 12px',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '12px',
                    fontWeight: '700',
                    border: '1px solid #e2e8f0',
                    cursor: 'pointer'
                  }}
                >
                  <Sparkles size={13} style={{ color: '#f59e0b' }} />
                  <span>No reviews yet · Be the first to review!</span>
                </button>
              )}
            </div>

            {/* Price Box */}
            <div style={{
              backgroundColor: '#fffdf5',
              padding: '18px 24px',
              borderRadius: '16px',
              marginBottom: '24px',
              border: '1px solid #fef3c7',
              display: 'flex',
              alignItems: 'baseline',
              flexWrap: 'wrap',
              gap: '14px'
            }}>
              <span style={{ fontSize: '34px', fontWeight: '900', color: '#0f172a', letterSpacing: '-0.5px' }}>
                ₹{displayPrice.toLocaleString('en-IN')}
              </span>

              {displayMrp > displayPrice && (
                <>
                  <span style={{ fontSize: '18px', color: '#94a3b8', textDecoration: 'line-through' }}>
                    MRP ₹{displayMrp.toLocaleString('en-IN')}
                  </span>
                  <span style={{
                    backgroundColor: '#ff3e6c',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: '800',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    letterSpacing: '0.3px',
                    boxShadow: '0 2px 8px rgba(255,62,108,0.25)'
                  }}>
                    Save ₹{savingsAmount.toLocaleString('en-IN')} ({savingsPercent}% OFF)
                  </span>
                </>
              )}

              <span style={{ fontSize: '13px', color: '#64748b', marginLeft: 'auto', width: '100%', marginTop: '6px' }}>
                Inclusive of all taxes • Free shipping on this order
              </span>
            </div>

            {/* Color Selection (Conditional: Only rendered if product has colors) */}
            {availableColors.length > 0 && (
              <div style={{ marginBottom: '22px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a' }}>
                      SELECT COLOR:
                    </span>
                    <span style={{ fontSize: '13px', color: '#ff3e6c', fontWeight: '800' }}>
                      {selectedColor || availableColors[0]}
                    </span>
                  </div>
                  <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>
                    {availableColors.length} {availableColors.length === 1 ? 'Color Option' : 'Color Options'}
                  </span>
                </div>

                {/* Swatches Grid */}
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {availableColors.map((col) => {
                    const isSelected = (selectedColor || availableColors[0]) === col;
                    const hex = getColorHex(col);
                    const isLight = isLightColor(col);

                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setSelectedColor(col)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '7px 14px 7px 10px',
                          borderRadius: '30px',
                          border: isSelected ? '2px solid #ff3e6c' : '1px solid #cbd5e1',
                          backgroundColor: isSelected ? '#fff0f3' : '#ffffff',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          boxShadow: isSelected ? '0 2px 8px rgba(255, 62, 108, 0.2)' : '0 1px 2px rgba(0,0,0,0.04)'
                        }}
                      >
                        <span style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '50%',
                          backgroundColor: hex,
                          border: isLight ? '1px solid #94a3b8' : '1px solid rgba(0,0,0,0.15)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.15)',
                          flexShrink: 0
                        }}>
                          {isSelected && (
                            <Check size={11} color={isLight ? '#0f172a' : '#ffffff'} strokeWidth={3} />
                          )}
                        </span>
                        <span style={{
                          fontSize: '13px',
                          fontWeight: isSelected ? '800' : '600',
                          color: isSelected ? '#ff3e6c' : '#334155'
                        }}>
                          {col}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size / Variant Selection */}
            {isStandardOnly && !isApparelOrFootwear ? (
              <div style={{
                marginBottom: '22px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: '#f0fdf4',
                border: '1px solid #bbf7d0',
                padding: '12px 16px',
                borderRadius: '10px',
                color: '#15803d',
                fontSize: '13px',
                fontWeight: '700'
              }}>
                <CheckCircle2 size={18} style={{ color: '#16a34a' }} />
                <span>Standard Authorized Edition • Full Warranty Included</span>
              </div>
            ) : (
              <div style={{
                marginBottom: '24px',
                padding: sizeError ? '14px' : '0',
                borderRadius: '12px',
                backgroundColor: sizeError ? '#fff5f5' : 'transparent',
                border: sizeError ? '1px dashed #ef4444' : 'none'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '14px', fontWeight: '800', color: sizeError ? '#ef4444' : '#0f172a' }}>
                      {isApparelOrFootwear ? 'SELECT SIZE:' : 'SELECT VARIANT:'}
                    </span>
                    {selectedSize ? (
                      <span style={{ fontSize: '13px', color: '#ff3e6c', fontWeight: '800' }}>
                        Selected: {selectedSize}
                      </span>
                    ) : (
                      <span style={{ fontSize: '12px', color: '#ef4444', fontWeight: '700' }}>
                        * Required
                      </span>
                    )}
                  </div>

                  {isApparelOrFootwear && (
                    <button
                      type="button"
                      onClick={() => setShowSizeGuide(true)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#ff3e6c',
                        fontSize: '13px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Ruler size={14} />
                      <span>Size Guide</span>
                    </button>
                  )}
                </div>

                {/* Size Circular / Pill Chips */}
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                  {availableSizes.map((sz) => {
                    const isSelected = selectedSize === sz;
                    const stock = getAvailableStock(selectedProduct, sz, selectedColor);
                    const isOut = stock <= 0;
                    const isLongText = sz.length > 5 || sz.includes(' ') && sz.length > 4 && !sz.toLowerCase().startsWith('uk');

                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          setSelectedSize(sz);
                          setSizeError(false);
                          if (isOut) {
                            showToast(`Size "${sz}" is currently Out of Stock!`, 'info');
                          }
                        }}
                        title={isOut ? `Size ${sz} is Out of Stock - Click to view` : `${stock} unit(s) available for size ${sz}`}
                        style={{
                          width: isLongText ? 'auto' : '46px',
                          minWidth: '46px',
                          height: '46px',
                          padding: isLongText ? '0 16px' : '0 4px',
                          borderRadius: isLongText ? '24px' : '50%',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: isLongText ? '13px' : '12px',
                          fontWeight: isSelected ? '900' : '700',
                          whiteSpace: 'nowrap',
                          border: isSelected 
                            ? (isOut ? '2px solid #ef4444' : '2px solid #ff3e6c') 
                            : (isOut ? '1.5px solid #d4c5b3' : '1.5px solid #d4c5b3'),
                          backgroundColor: isSelected 
                            ? (isOut ? '#fff5f5' : '#fff0f3') 
                            : (isOut ? '#fcfbf9' : '#ffffff'),
                          color: isSelected 
                            ? (isOut ? '#dc2626' : '#ff3e6c') 
                            : (isOut ? '#c7bba8' : '#1e1e1e'),
                          cursor: 'pointer',
                          position: 'relative',
                          transition: 'all 0.18s ease',
                          boxShadow: isSelected ? (isOut ? '0 0 0 3px rgba(239, 68, 68, 0.15)' : '0 0 0 3px rgba(255, 62, 108, 0.15)') : 'none'
                        }}
                      >
                        <span style={{ position: 'relative', zIndex: 2 }}>{sz}</span>
                        {isOut && (
                          <svg
                            style={{
                              position: 'absolute',
                              inset: 0,
                              width: '100%',
                              height: '100%',
                              pointerEvents: 'none',
                              zIndex: 1
                            }}
                          >
                            <line
                              x1={isLongText ? "6%" : "12%"}
                              y1={isLongText ? "88%" : "88%"}
                              x2={isLongText ? "94%" : "88%"}
                              y2={isLongText ? "12%" : "12%"}
                              stroke={isSelected ? '#ef4444' : '#d4c5b3'}
                              strokeWidth="1.5"
                            />
                          </svg>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Dynamic Out of Stock Alert when selected */}
                {selectedSize && activeStock <= 0 && (
                  <div style={{
                    marginTop: '12px',
                    padding: '10px 14px',
                    backgroundColor: '#fff5f5',
                    border: '1px solid #fecaca',
                    borderRadius: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '15px' }}>⚠️</span>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: '800', color: '#dc2626' }}>
                          Size "{selectedSize}" is currently Out of Stock!
                        </div>
                        <div style={{ fontSize: '11px', color: '#991b1b' }}>
                          Please choose another size or check back soon for warehouse restock.
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quantity Selector & Stock Indicator */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '26px' }}>
              <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #cbd5e1', borderRadius: '10px', overflow: 'hidden', opacity: activeStock <= 0 ? 0.5 : 1 }}>
                <button
                  type="button"
                  disabled={activeStock <= 0}
                  onClick={() => setQty(Math.max(1, qty - 1))}
                  style={{ width: '40px', height: '40px', border: 'none', backgroundColor: '#f8fafc', cursor: activeStock <= 0 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Minus size={15} />
                </button>
                <span style={{ width: '44px', textAlign: 'center', fontSize: '15px', fontWeight: '800', color: '#0f172a' }}>
                  {activeStock <= 0 ? 0 : qty}
                </span>
                <button
                  type="button"
                  disabled={activeStock <= 0}
                  onClick={() => setQty(Math.min(maxAddable || 10, qty + 1))}
                  style={{ width: '40px', height: '40px', border: 'none', backgroundColor: '#f8fafc', cursor: activeStock <= 0 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Plus size={15} />
                </button>
              </div>

              <div>
                {activeStock > 0 ? (
                  activeStock <= 5 ? (
                    <span style={{ fontSize: '13px', fontWeight: '800', color: '#dc2626' }}>
                      🔥 Hurry, only {activeStock} left in stock!
                    </span>
                  ) : (
                    <span style={{ fontSize: '13px', fontWeight: '700', color: '#16a34a' }}>
                      ✓ In Stock & Ready to Dispatch
                    </span>
                  )
                ) : (
                  <span style={{ fontSize: '13px', fontWeight: '800', color: '#ef4444' }}>
                    ✕ Currently Out of Stock
                  </span>
                )}
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr)', gap: '12px', marginBottom: '28px' }}>
              <button
                type="button"
                onClick={handleAddToCart}
                className={activeStock <= 0 ? 'btn-secondary' : 'btn-primary'}
                style={{
                  padding: '16px 14px',
                  fontSize: '14px',
                  fontWeight: '800',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  backgroundColor: activeStock <= 0 ? '#f1f5f9' : undefined,
                  color: activeStock <= 0 ? '#94a3b8' : undefined,
                  border: activeStock <= 0 ? '1px solid #cbd5e1' : undefined,
                  cursor: activeStock <= 0 ? 'not-allowed' : 'pointer'
                }}
              >
                <ShoppingBag size={17} />
                <span>{activeStock <= 0 ? 'OUT OF STOCK' : 'ADD TO BAG'}</span>
              </button>

              <button
                type="button"
                onClick={handleBuyNow}
                style={{
                  padding: '16px 14px',
                  fontSize: '14px',
                  fontWeight: '800',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: activeStock <= 0 ? '#cbd5e1' : '#0f172a',
                  color: activeStock <= 0 ? '#64748b' : '#ffffff',
                  cursor: activeStock <= 0 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  boxShadow: activeStock <= 0 ? 'none' : '0 4px 14px rgba(15,23,42,0.25)'
                }}
              >
                <Zap size={17} style={{ color: activeStock <= 0 ? '#94a3b8' : '#facc15' }} />
                <span>{activeStock <= 0 ? 'UNAVAILABLE' : 'BUY NOW'}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(selectedProduct)}
                style={{
                  padding: '16px 14px',
                  fontSize: '14px',
                  fontWeight: '800',
                  borderRadius: '12px',
                  border: isLiked ? '1px solid #ff3e6c' : '1px solid #cbd5e1',
                  backgroundColor: isLiked ? '#fff0f3' : '#ffffff',
                  color: isLiked ? '#ff3e6c' : '#334155',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  transition: 'all 0.2s ease'
                }}
                title={isLiked ? 'Remove from Wishlist' : 'Save to Wishlist'}
              >
                <Heart size={17} fill={isLiked ? '#ff3e6c' : 'none'} color={isLiked ? '#ff3e6c' : '#475569'} />
                <span>{isLiked ? 'IN WISHLIST' : 'WISHLIST'}</span>
              </button>
            </div>

            {/* Applicable Offers & Discount Coupons */}
            <div style={{
              backgroundColor: '#fffbeb',
              border: '1px solid #fef3c7',
              borderRadius: '16px',
              padding: '18px 20px',
              marginBottom: '26px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: '800', color: '#b45309', marginBottom: '12px' }}>
                <Tag size={16} />
                <span>BEST OFFERS & PROMO CODES APPLICABLE</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ffffff', padding: '10px 14px', borderRadius: '10px', border: '1px dashed #f59e0b' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>Extra 10% Instant Off on this Order</div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>Applies on total cart value with max discount up to ₹500</div>
                  </div>
                  <button
                    onClick={() => handleCopyCoupon('SAVE10')}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '6px',
                      border: '1px solid #f59e0b',
                      backgroundColor: copiedCoupon === 'SAVE10' ? '#10b981' : '#fffbeb',
                      color: copiedCoupon === 'SAVE10' ? '#ffffff' : '#b45309',
                      fontSize: '12px',
                      fontWeight: '800',
                      cursor: 'pointer'
                    }}
                  >
                    {copiedCoupon === 'SAVE10' ? 'APPLIED ✓' : 'SAVE10'}
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ffffff', padding: '10px 14px', borderRadius: '10px', border: '1px dashed #f59e0b' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>Flat ₹300 OFF on Orders Above ₹1,500</div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>Storewide discount for all registered shoppers</div>
                  </div>
                  <button
                    onClick={() => handleCopyCoupon('SAVE300')}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '6px',
                      border: '1px solid #f59e0b',
                      backgroundColor: copiedCoupon === 'SAVE300' ? '#10b981' : '#fffbeb',
                      color: copiedCoupon === 'SAVE300' ? '#ffffff' : '#b45309',
                      fontSize: '12px',
                      fontWeight: '800',
                      cursor: 'pointer'
                    }}
                  >
                    {copiedCoupon === 'SAVE300' ? 'APPLIED ✓' : 'SAVE300'}
                  </button>
                </div>
              </div>
            </div>

            {/* ================= EXACT MYNTRA-STYLE DELIVERY OPTIONS ================= */}
            <div style={{ marginBottom: '28px', paddingTop: '6px' }}>
              {/* Header */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '14px',
                fontWeight: '800',
                color: '#282c3f',
                letterSpacing: '0.4px',
                marginBottom: '14px'
              }}>
                <span>DELIVERY OPTIONS</span>
                <svg width="20" height="16" viewBox="0 0 20 16" fill="none" stroke="#282c3f" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="1" y="2" width="11" height="9" rx="1" />
                  <path d="M12 5h3.5l2.5 3v3h-6V5z" />
                  <circle cx="4.5" cy="13" r="1.5" />
                  <circle cx="15.5" cy="13" r="1.5" />
                </svg>
              </div>

              {/* Pincode Box */}
              {!isChangingPin ? (
                <div style={{
                  border: '1px solid #d4d5d9',
                  borderRadius: '4px',
                  padding: '11px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  maxWidth: '380px',
                  marginBottom: '18px',
                  backgroundColor: '#ffffff'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: '700', color: '#282c3f' }}>
                    <span>{customPincode || '396521'} ({currentUser?.name ? currentUser.name.split(' ')[0] : 'Yatin'})</span>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      backgroundColor: '#20bd99',
                      flexShrink: 0
                    }}>
                      <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                        <path d="M1.5 4.2L3.8 6.5L8.5 1.8" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsChangingPin(true)}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: '#ff3e6c',
                      fontWeight: '800',
                      fontSize: '13px',
                      cursor: 'pointer',
                      letterSpacing: '0.4px',
                      padding: 0
                    }}
                  >
                    CHANGE
                  </button>
                </div>
              ) : (
                <div style={{
                  border: '1.5px solid #282c3f',
                  borderRadius: '4px',
                  padding: '9px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  maxWidth: '380px',
                  marginBottom: '18px',
                  backgroundColor: '#ffffff'
                }}>
                  <input
                    type="text"
                    maxLength={6}
                    autoFocus
                    value={customPincode}
                    onChange={(e) => setCustomPincode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit PIN code"
                    style={{
                      border: 'none',
                      outline: 'none',
                      fontSize: '14px',
                      fontWeight: '700',
                      color: '#282c3f',
                      width: '100%'
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        if (customPincode.length === 6) {
                          setIsChangingPin(false);
                          if (setDeliveryPincode) setDeliveryPincode(customPincode);
                          showToast(`Delivery available to pincode ${customPincode}`, 'success');
                        } else {
                          showToast('Please enter a valid 6-digit PIN code', 'error');
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (customPincode.length === 6) {
                        setIsChangingPin(false);
                        if (setDeliveryPincode) setDeliveryPincode(customPincode);
                        showToast(`Delivery available to pincode ${customPincode}`, 'success');
                      } else {
                        showToast('Please enter a valid 6-digit PIN code', 'error');
                      }
                    }}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: '#ff3e6c',
                      fontWeight: '800',
                      fontSize: '13px',
                      cursor: 'pointer',
                      letterSpacing: '0.4px',
                      paddingLeft: '10px'
                    }}
                  >
                    CHECK
                  </button>
                </div>
              )}

              {/* Delivery Perks List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '22px' }}>
                {/* 1. Fast Delivery */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ width: '28px', display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
                    <svg width="26" height="22" viewBox="0 0 26 22" fill="none" stroke="#282c3f" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 15h4V5H4v10h3" />
                      <path d="M16 8h4l3 3.5v3.5h-7V8z" />
                      <circle cx="8.5" cy="16.5" r="2" />
                      <circle cx="19.5" cy="16.5" r="2" />
                      <line x1="1" y1="8" x2="4" y2="8" />
                      <line x1="1" y1="11.5" x2="3" y2="11.5" />
                      <line x1="2" y1="15" x2="5" y2="15" />
                    </svg>
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: '700', color: '#282c3f' }}>
                    Get it by {(() => {
                      const d = new Date();
                      d.setDate(d.getDate() + (selectedProduct?.deliveryDays || 5));
                      const day = d.toLocaleDateString('en-US', { weekday: 'short' });
                      const month = d.toLocaleDateString('en-US', { month: 'short' });
                      const dateNum = d.getDate();
                      return `${day}, ${month} ${dateNum < 10 ? '0' + dateNum : dateNum}`;
                    })()}
                  </div>
                </div>

                {/* 2. Pay on delivery */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ width: '28px', display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#282c3f" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      {/* Vertical banknote */}
                      <rect x="7" y="2" width="13" height="20" rx="2" />
                      {/* ₹ Rupee symbol inside banknote */}
                      <path d="M11 6h4.5M11 8.2h4.5M11 6c1.2 0 2 .5 2 1.2 0 .7-.8 1.2-2 1.2M11.5 9.2l3 3.3" strokeWidth="1.3" />
                      {/* Hand holding from left */}
                      <path d="M3 13.5h4a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1H5" />
                      <path d="M4 16.5h3a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1H5" />
                    </svg>
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: '#282c3f' }}>
                    Pay on delivery available
                  </div>
                </div>

                {/* 3. Return & Exchange */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                  <div style={{ width: '28px', display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
                    <div style={{ position: 'relative', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#282c3f" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M8 10h8l-2.5-2.5" />
                        <path d="M16 14H8l2.5 2.5" />
                      </svg>
                      <div style={{
                        position: 'absolute',
                        bottom: '-1px',
                        right: '-1px',
                        backgroundColor: '#ffffff',
                        borderRadius: '50%',
                        width: '13px',
                        height: '13px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '1.5px solid #20bd99'
                      }}>
                        <svg width="7" height="6" viewBox="0 0 8 7" fill="none">
                          <path d="M1 3.5L3 5.5L7 1.5" stroke="#20bd99" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, minWidth: '220px' }}>
                    <span style={{ fontSize: '14px', fontWeight: '600', color: '#282c3f' }}>
                      Easy 14 days return & exchange available
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowReturnInfoModal(true)}
                      style={{
                        border: 'none',
                        background: 'none',
                        color: '#ff3e6c',
                        fontWeight: '800',
                        fontSize: '12px',
                        cursor: 'pointer',
                        padding: 0,
                        letterSpacing: '0.4px',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      MORE INFO &gt;
                    </button>
                  </div>
                </div>
              </div>

              {/* 100% Original Products statement */}
              <div style={{ fontSize: '14px', color: '#282c3f', fontWeight: '500', paddingBottom: '4px' }}>
                100% Original Products
              </div>
            </div>

            {/* Seller & Dispatch Guarantee */}
            <div style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '14px',
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div>
                <div style={{ fontSize: '11px', color: '#64748b' }}>Sold & Fulfilled by:</div>
                <div style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a' }}>
                  {selectedProduct.sellerName || 'Urban Vogue Authorized Store'}
                </div>
                <div style={{ fontSize: '11px', color: '#059669', fontWeight: '700', marginTop: '2px' }}>
                  ★ 4.8 Positive Merchant Rating • 100% Original Brand Dispatched
                </div>
              </div>

              <div style={{ display: 'flex', gap: '14px', fontSize: '11px', color: '#475569' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <RotateCcw size={14} style={{ color: '#2563eb' }} />
                  <span>7 Days Return</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <ShieldCheck size={14} style={{ color: '#16a34a' }} />
                  <span>Pay on Delivery Available</span>
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* ================= SECTION 1: PRODUCT SPECIFICATIONS & DETAILS ================= */}
        <section style={{
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          border: '1px solid #e2e8f0',
          padding: '32px',
          marginBottom: '44px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.02)'
        }}>
          <h3 style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>Product Overview & Detailed Specifications</span>
          </h3>

          <p style={{ fontSize: '14px', color: '#334155', lineHeight: 1.7, marginBottom: '24px', maxWidth: '900px' }}>
            {selectedProduct.description || 'Crafted with premium materials and engineered for all-day comfort. Designed to deliver superior durability, effortless style, and maximum utility.'}
          </p>

          {dynamicSpecs.length > 0 ? (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '16px',
              backgroundColor: '#f8fafc',
              padding: '24px',
              borderRadius: '16px',
              border: '1px solid #e2e8f0'
            }}>
              {dynamicSpecs.map((spec, sIdx) => (
                <div key={sIdx}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {spec.label}
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', marginTop: '3px' }}>
                    {spec.value}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{
              padding: '20px',
              backgroundColor: '#f8fafc',
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              color: '#64748b',
              fontSize: '13px'
            }}>
              Directly fulfilled from authorized merchant inventory.
            </div>
          )}
        </section>

        {/* ================= SECTION 2: CUSTOMER PHOTOS IN HAND (UGC GALLERY) ================= */}
        {allCustomerPhotos.length > 0 && (
          <section style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            border: '1px solid #e2e8f0',
            padding: '32px',
            marginBottom: '44px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Camera size={22} style={{ color: '#2563eb' }} />
                  <span>Real Customer Photos in Hand ({allCustomerPhotos.length} Photos)</span>
                </h3>
                <p style={{ fontSize: '13px', color: '#64748b', marginTop: '3px' }}>
                  Uploaded by verified buyers upon receiving their package
                </p>
              </div>

              <button
                onClick={() => setShowWriteReview(true)}
                className="btn-primary"
                style={{ padding: '8px 18px', fontSize: '13px' }}
              >
                <Camera size={15} />
                <span>+ Upload Your Photo</span>
              </button>
            </div>

            {/* Photos Strip */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
              gap: '16px'
            }}>
              {allCustomerPhotos.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => setActiveLightboxImg(item)}
                  style={{
                    height: '180px',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    position: 'relative',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
                  }}
                >
                  <img
                    src={item.url}
                    alt="Customer photo"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.25s' }}
                    onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
                    onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                  />
                  <div style={{
                    position: 'absolute',
                    bottom: 0,
                    insetInline: 0,
                    background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 100%)',
                    padding: '8px 10px',
                    color: '#ffffff',
                    fontSize: '11px',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}>
                    <span>{item.reviewer}</span>
                    <span style={{ color: '#facc15' }}>★ {item.rating}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ================= SECTION 3: RATINGS & CUSTOMER REVIEWS ENGINE ================= */}
        <section 
          ref={reviewsSectionRef}
          id="reviews-section"
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            border: '1px solid #e2e8f0',
            padding: '36px',
            marginBottom: '44px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.02)'
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h3 style={{ fontSize: '22px', fontWeight: '900', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <MessageSquare size={22} style={{ color: '#ff3e6c' }} />
                <span>Customer Ratings & Reviews</span>
              </h3>
              <p style={{ fontSize: '13px', color: '#64748b', marginTop: '3px' }}>
                Real feedback and product photos from verified marketplace shoppers
              </p>
            </div>

            <button
              onClick={() => setShowWriteReview(prev => !prev)}
              className="btn-primary"
              style={{ padding: '10px 22px', fontSize: '13px' }}
            >
              <Plus size={16} />
              <span>Write a Customer Review</span>
            </button>
          </div>

          {/* Rating Breakdown Scorecard */}
          {totalReviewsCount > 0 ? (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '32px',
              padding: '24px',
              backgroundColor: '#fafbfc',
              borderRadius: '16px',
              border: '1px solid #eaebed',
              marginBottom: '32px',
              alignItems: 'center'
            }}>
              {/* Left Score Block */}
              <div style={{ textAlign: 'center', borderRight: '1px solid #e2e8f0', paddingRight: '20px' }}>
                <div style={{ fontSize: '48px', fontWeight: '900', color: '#0f172a', lineHeight: 1 }}>
                  {averageRating}
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '4px', margin: '10px 0' }}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <Star 
                      key={star} 
                      size={18} 
                      fill={star <= Math.round(Number(averageRating)) ? '#facc15' : 'none'} 
                      color={star <= Math.round(Number(averageRating)) ? '#facc15' : '#cbd5e1'} 
                    />
                  ))}
                </div>
                <div style={{ fontSize: '13px', color: '#64748b', fontWeight: '600' }}>
                  Based on {totalReviewsCount} verified {totalReviewsCount === 1 ? 'rating' : 'ratings'}
                </div>
                <div style={{ fontSize: '11px', color: '#059669', fontWeight: '800', marginTop: '4px' }}>
                  ✓ {Math.round(((starCounts[5] + starCounts[4]) / totalReviewsCount) * 100)}% of customers recommended this product
                </div>
              </div>

              {/* Star Distribution Progress Bars */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {ratingDistribution.map(bar => (
                  <div key={bar.star} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px' }}>
                    <span style={{ width: '32px', fontWeight: '700', color: '#475569' }}>{bar.star} ★</span>
                    <div style={{ flex: 1, height: '8px', backgroundColor: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${bar.pct}%`, height: '100%', backgroundColor: bar.star >= 4 ? '#10b981' : (bar.star === 3 ? '#facc15' : '#ef4444'), borderRadius: '4px', transition: 'width 0.4s ease' }} />
                    </div>
                    <span style={{ width: '60px', color: '#64748b', fontWeight: '600', textAlign: 'right' }}>
                      {bar.pct}% ({bar.count})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{
              padding: '36px 24px',
              backgroundColor: '#fafbfc',
              borderRadius: '16px',
              border: '1px solid #eaebed',
              marginBottom: '32px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>✨</div>
              <div style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>
                No Customer Ratings or Reviews Yet
              </div>
              <p style={{ fontSize: '13px', color: '#64748b', margin: '8px auto 18px', maxWidth: '440px' }}>
                Be the first verified customer to share feedback, review quality, and upload photos of this item!
              </p>
              {!showWriteReview && (
                <button
                  type="button"
                  onClick={() => setShowWriteReview(true)}
                  className="btn-primary"
                  style={{ padding: '9px 22px', fontSize: '13px', fontWeight: '800' }}
                >
                  <Sparkles size={15} />
                  <span>Write the First Review</span>
                </button>
              )}
            </div>
          )}

          {/* Interactive "Write a Review" Form with Photo Upload */}
          {showWriteReview && (
            <div style={{
              backgroundColor: '#f8fafc',
              border: '2px solid #2563eb',
              borderRadius: '16px',
              padding: '24px',
              marginBottom: '36px',
              boxShadow: '0 8px 24px rgba(37,99,235,0.08)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                <h4 style={{ fontSize: '17px', fontWeight: '900', color: '#0f172a' }}>
                  Write Your Customer Review & Upload Photos
                </h4>
                <button
                  type="button"
                  onClick={() => setShowWriteReview(false)}
                  style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmitReview}>
                {/* 1. Star Rating Picker */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Overall Rating *
                  </label>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onMouseEnter={() => setHoverRating(s)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setReviewRating(s)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '2px'
                        }}
                      >
                        <Star 
                          size={28} 
                          fill={(hoverRating || reviewRating) >= s ? '#facc15' : 'none'}
                          color={(hoverRating || reviewRating) >= s ? '#facc15' : '#cbd5e1'}
                        />
                      </button>
                    ))}
                    <span style={{ fontSize: '13px', fontWeight: '800', color: '#2563eb', marginLeft: '8px' }}>
                      {['Poor', 'Fair', 'Good', 'Very Good', 'Excellent!'][reviewRating - 1]}
                    </span>
                  </div>
                </div>

                {/* 2. Review Title */}
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                    Headline / Review Summary
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Perfect fit, fabric feels rich and comfortable!"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>

                {/* 3. Review Comment */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                    Detailed Feedback & Experience *
                  </label>
                  <textarea
                    rows="3"
                    required
                    placeholder="Share how the product fits, the fabric/material feel, packaging, and delivery experience..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', lineHeight: 1.5 }}
                  />
                </div>

                {/* 4. Customer Photo Upload (In-Hand Photos) */}
                <div style={{
                  backgroundColor: '#ffffff',
                  border: '1px dashed #2563eb',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  marginBottom: '18px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Camera size={18} style={{ color: '#2563eb' }} />
                      <span style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
                        Upload Photos of the Product in Hand (Up to 4 Photos)
                      </span>
                    </div>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>
                      Real unboxing photos help other buyers make verified choices
                    </span>
                  </div>

                  {/* Image Previews */}
                  {reviewPhotos.length > 0 && (
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '12px', flexWrap: 'wrap' }}>
                      {reviewPhotos.map((photo, i) => (
                        <div key={i} style={{ position: 'relative', width: '80px', height: '80px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #cbd5e1' }}>
                          <img src={photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(i)}
                            style={{
                              position: 'absolute',
                              top: '2px',
                              right: '2px',
                              width: '20px',
                              height: '20px',
                              borderRadius: '50%',
                              backgroundColor: 'rgba(239,68,68,0.9)',
                              color: '#ffffff',
                              border: 'none',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer'
                            }}
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*"
                      multiple
                      onChange={handlePhotoUpload}
                      style={{ display: 'none' }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '8px',
                        border: '1px solid #2563eb',
                        backgroundColor: '#eff6ff',
                        color: '#2563eb',
                        fontSize: '12px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <UploadCloud size={16} />
                      <span>Choose Files from Device</span>
                    </button>

                    <span style={{ fontSize: '11px', color: '#94a3b8' }}>or paste image URL:</span>

                    <input
                      type="url"
                      placeholder="https://images.unsplash.com/..."
                      value={reviewPhotoUrl}
                      onChange={(e) => setReviewPhotoUrl(e.target.value)}
                      style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', flex: 1, minWidth: '180px' }}
                    />
                    <button
                      type="button"
                      onClick={handleAddPhotoUrl}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#ffffff',
                        fontSize: '12px',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                {/* 5. Reviewer Name */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '14px', alignItems: 'flex-end' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                      Your Display Name
                    </label>
                    <input
                      type="text"
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      placeholder="e.g. Yatin Patel"
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setShowWriteReview(false)}
                      className="btn-secondary"
                      style={{ padding: '10px 18px', fontSize: '13px' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-primary"
                      style={{ padding: '10px 24px', fontSize: '13px' }}
                    >
                      Publish Verified Review
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* Review Filter Pills */}
          {totalReviewsCount > 0 && (
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '24px' }}>
              {[
                { id: 'all', label: `All Reviews (${totalReviewsCount})` },
                { id: 'photos', label: `With Customer Photos 📸 (${allCustomerPhotos.length})` },
                { id: '5', label: `5 Stars ★ (${starCounts[5] || 0})` },
                { id: '4', label: `4 Stars ★ (${starCounts[4] || 0})` },
                { id: '3', label: `3 Stars & Below (${(starCounts[3] || 0) + (starCounts[2] || 0) + (starCounts[1] || 0)})` }
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setReviewFilter(f.id)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: reviewFilter === f.id ? '800' : '600',
                    border: reviewFilter === f.id ? '1px solid #0f172a' : '1px solid #cbd5e1',
                    backgroundColor: reviewFilter === f.id ? '#0f172a' : '#ffffff',
                    color: reviewFilter === f.id ? '#ffffff' : '#475569',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          {/* Reviews List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {filteredReviews.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '40px 20px',
                backgroundColor: '#fafbfc',
                borderRadius: '16px',
                border: '1px dashed #cbd5e1'
              }}>
                <MessageSquare size={32} style={{ color: '#94a3b8', margin: '0 auto 10px' }} />
                <div style={{ fontSize: '15px', fontWeight: '800', color: '#1e293b' }}>
                  {totalReviewsCount === 0 ? 'No customer reviews published yet' : 'No reviews match this filter'}
                </div>
                <p style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                  {totalReviewsCount === 0
                    ? 'Your review and customer unboxing photos will appear right here once submitted.'
                    : 'Try selecting a different filter or "All Reviews" to view other customer feedback.'}
                </p>
              </div>
            ) : (
              filteredReviews.map((rev, idx) => (
                <div
                  key={rev.id || rev._id || idx}
                  style={{
                    padding: '20px',
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#ffffff',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}
                >
                  {/* Reviewer Header */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        backgroundColor: '#eff6ff',
                        color: '#2563eb',
                        fontWeight: '900',
                        fontSize: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '1px solid #bfdbfe'
                      }}>
                        {rev.userName ? rev.userName[0].toUpperCase() : 'U'}
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a' }}>
                            {rev.userName || 'Verified Buyer'}
                          </span>
                          <span style={{
                            fontSize: '11px',
                            color: '#059669',
                            fontWeight: '800',
                            backgroundColor: '#ecfdf5',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px'
                          }}>
                            <CheckCircle2 size={11} /> Verified Buyer
                          </span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                          Reviewed on {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently'}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '2px' }}>
                      {[1, 2, 3, 4, 5].map(s => (
                        <Star
                          key={s}
                          size={14}
                          fill={s <= Number(rev.rating) ? '#facc15' : 'none'}
                          color={s <= Number(rev.rating) ? '#facc15' : '#cbd5e1'}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Review Title & Body */}
                  <div>
                    {rev.title && (
                      <h5 style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', marginBottom: '4px' }}>
                        {rev.title}
                      </h5>
                    )}
                    <p style={{ fontSize: '13px', color: '#334155', lineHeight: 1.6, margin: 0 }}>
                      {rev.comment}
                    </p>
                  </div>

                  {/* Customer Uploaded Photos Thumbnails */}
                  {rev.photos && rev.photos.length > 0 && (
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
                      {rev.photos.map((pUrl, pIdx) => (
                        <div
                          key={pIdx}
                          onClick={() => setActiveLightboxImg({ url: pUrl, reviewer: rev.userName, rating: rev.rating, comment: rev.comment })}
                          style={{
                            width: '84px',
                            height: '84px',
                            borderRadius: '10px',
                            overflow: 'hidden',
                            cursor: 'pointer',
                            border: '1px solid #cbd5e1',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
                          }}
                        >
                          <img src={pUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Helpful Button */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', borderTop: '1px solid #f1f5f9', paddingTop: '10px' }}>
                    <button
                      type="button"
                      onClick={() => handleMarkReviewHelpful(selectedProduct.id || selectedProduct._id, rev.id || rev._id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#64748b',
                        fontSize: '12px',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        cursor: 'pointer'
                      }}
                    >
                      <ThumbsUp size={14} />
                      <span>Helpful ({rev.helpfulCount || 0})</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* ================= SECTION 4: RELATED PRODUCTS ================= */}
        {relatedProducts.length > 0 && (
          <section style={{ marginTop: '32px', marginBottom: '40px' }}>
            <div style={{ marginBottom: '18px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a', margin: 0, textTransform: 'capitalize' }}>
                Similar Products in {selectedProduct.category}
              </h3>
              <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 0' }}>
                Handpicked recommendations matching your current style
              </p>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(clamp(200px, 14vw, 260px), 1fr))',
              gap: 'clamp(16px, 1.8vw, 24px)'
            }}>
              {relatedProducts.map(prod => (
                <div 
                  key={prod.id || prod._id}
                  onClickCapture={() => {
                    setSelectedProduct(prod);
                    if (pdpContainerRef.current) {
                      pdpContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <ProductCard product={prod} />
                </div>
              ))}
            </div>
          </section>
        )}

      </main>

      {/* 3. REUSABLE RICH MARKETPLACE FOOTER */}
      <Footer />

      {/* 3. LIGHTBOX MODAL FOR REAL CUSTOMER PHOTOS */}
      {activeLightboxImg && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setActiveLightboxImg(null)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(0,0,0,0.88)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999999,
            padding: '24px',
            boxSizing: 'border-box'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              maxWidth: '720px',
              width: '100%',
              backgroundColor: '#0f172a',
              borderRadius: '20px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px rgba(0,0,0,0.5)'
            }}
          >
            <button
              onClick={() => setActiveLightboxImg(null)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: 'rgba(0,0,0,0.6)',
                color: '#ffffff',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                zIndex: 10
              }}
            >
              <X size={20} />
            </button>

            <div style={{ width: '100%', height: '460px', backgroundColor: '#000000' }}>
              <img
                src={activeLightboxImg.url}
                alt="Full size customer photo"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>

            <div style={{ padding: '18px 24px', backgroundColor: '#0f172a', color: '#ffffff' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '14px', fontWeight: '800' }}>
                  Photo by {activeLightboxImg.reviewer}
                </span>
                <span style={{ color: '#facc15', fontSize: '13px', fontWeight: '800' }}>
                  ★ {activeLightboxImg.rating} Stars
                </span>
              </div>
              {activeLightboxImg.comment && (
                <p style={{ fontSize: '12px', color: '#cbd5e1', margin: 0 }}>
                  "{activeLightboxImg.comment}"
                </p>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 4. SIZE GUIDE MODAL (Portalized to document.body) */}
      {showSizeGuide && typeof document !== 'undefined' && createPortal(
        <div 
          onClick={() => setShowSizeGuide(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999999,
            padding: '20px',
            boxSizing: 'border-box'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              maxWidth: '640px',
              width: '100%',
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: '28px',
              boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
              position: 'relative',
              margin: 'auto'
            }}
          >
            <button
              type="button"
              onClick={() => setShowSizeGuide(false)}
              style={{ position: 'absolute', top: '18px', right: '18px', color: '#64748b', cursor: 'pointer', border: 'none', background: 'none' }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a', marginBottom: '4px' }}>
              Standard Fit & Size Measurements
            </h3>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '18px' }}>
              Select your precise measurement for an accurate fit.
            </p>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
              <button
                type="button"
                onClick={() => setSizeGuideUnit('in')}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '800',
                  border: '1px solid #cbd5e1',
                  backgroundColor: sizeGuideUnit === 'in' ? '#0f172a' : '#ffffff',
                  color: sizeGuideUnit === 'in' ? '#ffffff' : '#475569',
                  cursor: 'pointer'
                }}
              >
                Inches (in)
              </button>
              <button
                type="button"
                onClick={() => setSizeGuideUnit('cm')}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '800',
                  border: '1px solid #cbd5e1',
                  backgroundColor: sizeGuideUnit === 'cm' ? '#0f172a' : '#ffffff',
                  color: sizeGuideUnit === 'cm' ? '#ffffff' : '#475569',
                  cursor: 'pointer'
                }}
              >
                Centimeters (cm)
              </button>
            </div>

            <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '10px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '10px 14px', textAlign: 'left' }}>Size</th>
                    <th style={{ padding: '10px 14px', textAlign: 'left' }}>Chest / Bust</th>
                    <th style={{ padding: '10px 14px', textAlign: 'left' }}>Length</th>
                    <th style={{ padding: '10px 14px', textAlign: 'left' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { sz: 'S', inC: '38 in', cmC: '96.5 cm', inL: '27.5 in', cmL: '70 cm' },
                    { sz: 'M', inC: '40 in', cmC: '101.6 cm', inL: '28.5 in', cmL: '72.4 cm' },
                    { sz: 'L', inC: '42 in', cmC: '106.7 cm', inL: '29.5 in', cmL: '75 cm' },
                    { sz: 'XL', inC: '44 in', cmC: '111.8 cm', inL: '30.5 in', cmL: '77.5 cm' },
                    { sz: 'XXL', inC: '46 in', cmC: '116.8 cm', inL: '31.5 in', cmL: '80 cm' }
                  ].map((row, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 14px', fontWeight: '800' }}>{row.sz}</td>
                      <td style={{ padding: '10px 14px' }}>{sizeGuideUnit === 'in' ? row.inC : row.cmC}</td>
                      <td style={{ padding: '10px 14px' }}>{sizeGuideUnit === 'in' ? row.inL : row.cmL}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSize(row.sz);
                            setSizeError(false);
                            setShowSizeGuide(false);
                            showToast(`Selected size ${row.sz}`, 'success');
                          }}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            border: '1px solid #ff3e6c',
                            backgroundColor: selectedSize === row.sz ? '#ff3e6c' : '#ffffff',
                            color: selectedSize === row.sz ? '#ffffff' : '#ff3e6c',
                            fontSize: '11px',
                            fontWeight: '800',
                            cursor: 'pointer'
                          }}
                        >
                          {selectedSize === row.sz ? 'Selected ✓' : 'Select'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>,
        document.body
      )}


      {/* 5. RETURN & EXCHANGE MORE INFO MODAL (Portalized to document.body to ensure perfect viewport centering) */}
      {showReturnInfoModal && typeof document !== 'undefined' && createPortal(
        <div 
          onClick={() => setShowReturnInfoModal(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999999,
            padding: '20px',
            boxSizing: 'border-box'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              maxWidth: '520px',
              width: '100%',
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: '28px',
              boxShadow: '0 25px 50px rgba(0,0,0,0.3)',
              position: 'relative',
              margin: 'auto'
            }}
          >
            <button
              type="button"
              onClick={() => setShowReturnInfoModal(false)}
              style={{
                position: 'absolute',
                top: '18px',
                right: '18px',
                color: '#64748b',
                cursor: 'pointer',
                border: 'none',
                background: 'none',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: '#ecfdf5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#059669',
                flexShrink: 0
              }}>
                <RotateCcw size={18} />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a', margin: 0 }}>
                14-Day Return & Exchange Policy
              </h3>
            </div>

            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '20px', lineHeight: 1.5 }}>
              Shop with complete peace of mind. We offer a hassle-free, zero-questions-asked return and exchange process.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <CheckCircle2 size={16} style={{ color: '#059669', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>Free Doorstep Reverse Pickup</div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                    Our courier executive picks up the package right from your doorstep at your preferred time.
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <CheckCircle2 size={16} style={{ color: '#059669', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>Instant Refunds & Fast Exchange</div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                    Refund is initiated instantly to your UPI or source account upon doorstep handover.
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <CheckCircle2 size={16} style={{ color: '#059669', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>Easy Eligibility</div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                    Item must be in original condition with brand tags and invoice intact.
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowReturnInfoModal(false)}
              className="btn-primary"
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '14px',
                borderRadius: '10px',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              Got It
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* 6. FULLSCREEN INTERACTIVE DETAIL ZOOM INSPECTION MODAL (Move Up / Down / Left / Right) */}
      {isZoomModalOpen && typeof document !== 'undefined' && createPortal(
        <div 
          onClick={() => setIsZoomModalOpen(false)}
          className="pdp-zoom-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(15, 23, 42, 0.88)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999999,
            padding: '24px',
            boxSizing: 'border-box'
          }}
        >
          {/* Main Inspection View Box: Vertical Thumbnails on Left + Central Canvas */}
          <div 
            onClick={(e) => e.stopPropagation()}
            className="pdp-zoom-wrapper"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              maxHeight: '92vh',
              maxWidth: '1240px',
              width: '100%',
              position: 'relative'
            }}
          >
            {/* Left Vertical Thumbnails Strip (Matching User Screenshot 1) */}
            {images.length > 1 && (
              <div 
                className="pdp-zoom-thumbnails-strip"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  maxHeight: '85vh',
                  overflowY: 'auto',
                  paddingRight: '14px',
                  scrollbarWidth: 'thin'
                }}
              >
                {images.map((img, idx) => (
                  <div 
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className="pdp-zoom-thumbnail-item"
                    style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      border: activeImageIndex === idx ? '2px solid #ff3e6c' : '1px solid rgba(255,255,255,0.4)',
                      boxShadow: activeImageIndex === idx ? '0 0 12px rgba(255,62,108,0.6)' : 'none',
                      backgroundColor: '#ffffff',
                      flexShrink: 0,
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <img 
                      src={img} 
                      alt="" 
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Central Stage Frame (Matching User Screenshot Layout) */}
            <div 
              className="pdp-zoom-stage-card"
              style={{
                position: 'relative',
                width: 'min(760px, 78vw)',
                height: '86vh',
                backgroundColor: '#eae5dc', // Matches neutral studio backdrop from user screenshot
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: '0 25px 60px rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              {/* Interactive Pan & Zoom Canvas */}
              <div 
                ref={zoomStageRef}
                className="pdp-zoom-canvas"
                onMouseMove={handleZoomMouseMove}
                onTouchMove={handleZoomMouseMove}
                onClick={() => setIsMagnified(prev => !prev)}
                style={{
                  width: '100%',
                  height: '100%',
                  overflow: 'hidden',
                  cursor: isMagnified ? 'crosshair' : 'zoom-in',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative'
                }}
              >
                <img 
                  src={images[activeImageIndex]}
                  alt={selectedProduct.title}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                    transform: isMagnified ? `scale(${zoomScale})` : 'scale(1)',
                    transition: isMagnified 
                      ? 'transform-origin 0.05s ease-out, transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)' 
                      : 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                    userSelect: 'none',
                    pointerEvents: 'none'
                  }}
                />
              </div>

              {/* Prev Arrow Button (Matching User Screenshot) */}
              {images.length > 1 && (
                <button
                  type="button"
                  className="pdp-zoom-nav-btn pdp-zoom-prev-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIndex(prev => (prev === 0 ? images.length - 1 : prev - 1));
                  }}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '16px',
                    transform: 'translateY(-50%)',
                    backgroundColor: 'rgba(255, 252, 245, 0.94)',
                    border: '1px solid rgba(0,0,0,0.1)',
                    borderRadius: '8px',
                    width: '42px',
                    height: '42px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
                    zIndex: 10
                  }}
                  title="Previous image"
                >
                  <ChevronLeft size={24} style={{ color: '#282c3f' }} />
                </button>
              )}

              {/* Next Arrow Button (Matching User Screenshot) */}
              {images.length > 1 && (
                <button
                  type="button"
                  className="pdp-zoom-nav-btn pdp-zoom-next-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIndex(prev => (prev + 1) % images.length);
                  }}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    right: '16px',
                    transform: 'translateY(-50%)',
                    backgroundColor: 'rgba(255, 252, 245, 0.94)',
                    border: '1px solid rgba(0,0,0,0.1)',
                    borderRadius: '8px',
                    width: '42px',
                    height: '42px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
                    zIndex: 10
                  }}
                  title="Next image"
                >
                  <ChevronRight size={24} style={{ color: '#282c3f' }} />
                </button>
              )}

              {/* Close Button X (Top-Right, Matching User Screenshot) */}
              <button
                type="button"
                className="pdp-zoom-close-btn"
                onClick={() => setIsZoomModalOpen(false)}
                style={{
                  position: 'absolute',
                  top: '16px',
                  right: '16px',
                  width: '42px',
                  height: '42px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(255, 255, 255, 0.92)',
                  border: '1px solid rgba(0,0,0,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  zIndex: 15,
                  boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
                  transition: 'all 0.15s ease'
                }}
                title="Close inspection view"
              >
                <X size={22} style={{ color: '#282c3f' }} />
              </button>

              {/* Bottom Instructions & Zoom Control Pill */}
              <div 
                className="pdp-zoom-pill"
                style={{
                  position: 'absolute',
                  bottom: '16px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  backgroundColor: 'rgba(15, 23, 42, 0.88)',
                  backdropFilter: 'blur(8px)',
                  color: '#ffffff',
                  padding: '7px 20px',
                  borderRadius: '30px',
                  fontSize: '12px',
                  fontWeight: '700',
                  letterSpacing: '0.3px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  zIndex: 10,
                  boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
                  pointerEvents: 'auto'
                }}
              >
                <span className="pdp-zoom-pill-desktop">{isMagnified ? '🔍 Move cursor to pan (Up / Down / Left / Right)' : '🔍 Click image to zoom in'}</span>
                <span className="pdp-zoom-pill-mobile">{isMagnified ? '🔍 Drag to pan' : '🔍 Tap to zoom'}</span>
                <span style={{ opacity: 0.4 }}>•</span>
                <button
                  type="button"
                  className="pdp-zoom-reset-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMagnified(prev => !prev);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ff3e6c',
                    fontWeight: '800',
                    fontSize: '12px',
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  {isMagnified ? 'Reset 1x' : 'Zoom 2.3x'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* =========================================================================
          MYNTRA-STYLE PORTRAIT VIDEO MODAL POPUP
          Matches user reference screenshot:
          - Centered portrait card with blurred dark backdrop
          - Top-right square white close [X] button
          - Bottom-left circular audio mute / unmute button
          - Bottom-right circular expand button (FourCornersExpandIcon)
          - Edge-to-edge portrait autoplay video
      ========================================================================= */}
      {isVideoModalOpen && productVideo && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Product video preview"
          onClick={handleCloseVideoModal}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.76)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            zIndex: 99999999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            animation: 'fadeIn 0.2s ease-out'
          }}
        >
          {/* Centered Portrait Video Box */}
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '430px',
              height: 'clamp(520px, 86vh, 760px)',
              backgroundColor: '#000000',
              borderRadius: '10px',
              overflow: 'hidden',
              boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.12)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center'
            }}
          >
            {/* Top-Right Square White Close Button (Matching Screenshot) */}
            <button
              type="button"
              onClick={handleCloseVideoModal}
              aria-label="Close video"
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                width: '36px',
                height: '36px',
                borderRadius: '6px',
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                zIndex: 25,
                boxShadow: '0 2px 10px rgba(0, 0, 0, 0.35)',
                transition: 'transform 0.15s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.08)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
            >
              <X size={20} color="#282c3f" strokeWidth={2.4} />
            </button>

            {/* Video Content */}
            {isYouTubeVideo(productVideo) ? (
              <iframe
                src={getEmbedVideoUrl(productVideo)}
                title={selectedProduct?.name || 'Product Video'}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none'
                }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video
                ref={modalVideoRef}
                key={productVideo}
                src={productVideo}
                autoPlay
                muted={isVideoMuted}
                loop
                playsInline
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block'
                }}
              />
            )}

            {/* Bottom Controls Bar (Cream circular buttons matching Image 3) */}
            {!isYouTubeVideo(productVideo) && (
              <>
                {/* Bottom-Left Audio Mute / Unmute Button */}
                <button
                  type="button"
                  onClick={toggleVideoMute}
                  aria-label={isVideoMuted ? 'Unmute video audio' : 'Mute video audio'}
                  title={isVideoMuted ? 'Unmute' : 'Mute'}
                  style={{
                    position: 'absolute',
                    bottom: '16px',
                    left: '16px',
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: '#fff0d4',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    zIndex: 25,
                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.3)',
                    transition: 'transform 0.15s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                  {isVideoMuted ? (
                    <VolumeX size={19} color="#222638" strokeWidth={2.2} />
                  ) : (
                    <Volume2 size={19} color="#222638" strokeWidth={2.2} />
                  )}
                </button>

                {/* Bottom-Right Fullscreen Expand Button with FourCornersExpandIcon */}
                <button
                  type="button"
                  onClick={toggleVideoFullscreen}
                  aria-label="Fullscreen video"
                  title="Fullscreen"
                  style={{
                    position: 'absolute',
                    bottom: '16px',
                    right: '16px',
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: '#fff0d4',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    zIndex: 25,
                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.3)',
                    transition: 'transform 0.15s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                  <FourCornersExpandIcon size={20} color="#222638" />
                </button>
              </>
            )}
          </div>
        </div>,
        document.body
      )}

    </div>
  );
};
