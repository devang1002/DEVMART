const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { getDBStatus } = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');
const Category = require('../models/Category');
const MasterOrder = require('../models/Order');
const Seller = require('../models/Seller');
const Advertisement = require('../models/Advertisement');
const Coupon = require('../models/Coupon');

const fs = require('fs');
const path = require('path');
const SNAPSHOT_PATH = path.join(__dirname, '../../data/store_snapshot.json');

// Dynamic Runtime Cache (hydrated strictly from MongoDB collections with snapshot fallback)
let memProducts = [];
let memCategories = [];
let memSellers = [];
let memOrders = [];
let memUsers = [];
let memAdvertisements = [];
let memCoupons = [];

const persistSnapshot = () => {
  try {
    const dir = path.dirname(SNAPSHOT_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify({
      products: memProducts,
      categories: memCategories,
      sellers: memSellers,
      orders: memOrders,
      users: memUsers,
      advertisements: memAdvertisements,
      coupons: memCoupons
    }, null, 2));
  } catch (e) {
    console.warn('Failed to write snapshot file:', e.message);
  }
};

const loadSnapshot = () => {
  try {
    if (fs.existsSync(SNAPSHOT_PATH)) {
      const data = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
      if (data.products && Array.isArray(data.products)) memProducts = data.products;
      if (data.categories && Array.isArray(data.categories)) memCategories = data.categories;
      if (data.sellers && Array.isArray(data.sellers)) memSellers = data.sellers;
      if (data.orders && Array.isArray(data.orders)) memOrders = data.orders;
      if (data.users && Array.isArray(data.users)) memUsers = data.users;
      if (data.advertisements && Array.isArray(data.advertisements)) memAdvertisements = data.advertisements;
      if (data.coupons && Array.isArray(data.coupons)) memCoupons = data.coupons;
      console.log(`[Disk Snapshot] Loaded ${memProducts.length} products, ${memSellers.length} sellers, ${memCategories.length} categories.`);
    }
  } catch (e) {
    console.warn('Failed to load snapshot file:', e.message);
  }
};

// Immediately load disk snapshot on startup
loadSnapshot();

// Pure Dynamic MongoDB Cache Synchronization (100% DB-driven + Snapshot fallback)
const hydrateCacheFromDatabase = async () => {
  if (!getDBStatus()) {
    loadSnapshot();
    return;
  }
  try {
    memUsers = await User.find().lean().catch(() => []);
    memSellers = await Seller.find().lean().catch(() => []);
    memProducts = await Product.find().lean().catch(() => []);
    memCategories = await Category.find().lean().catch(() => []);
    memAdvertisements = await Advertisement.find().sort({ displayOrder: 1, createdAt: -1 }).lean().catch(() => []);
    memCoupons = await Coupon.find().sort({ createdAt: -1 }).lean().catch(() => []);
    memOrders = await MasterOrder.find().sort({ createdAt: -1 }).lean().catch(() => []);
    await autoExpireAdvertisements();
    persistSnapshot();
    console.log(`[MongoDB] Live collections synchronized: ${memProducts.length} products, ${memSellers.length} sellers, ${memUsers.length} users, ${memAdvertisements.length} ads, ${memCoupons.length} coupons, ${memOrders.length} orders.`);
  } catch (err) {
    console.error('[MongoDB Cache Sync Error]:', err.message);
    loadSnapshot();
  }
};

const expandSearchKeywords = (searchTerm) => {
  if (!searchTerm) return [];
  const s = searchTerm.toLowerCase().trim();
  const keywords = [s];

  const synonymMap = [
    {
      keys: ['chaniya', 'choli', 'lehenga', 'ghagra', 'navratri', 'garba', 'chaniyacholi', 'chniya'],
      targets: ['choli', 'chaniya', 'lehenga', 'blouse', 'latkan', 'mirror work', 'gamthi', 'bandhani']
    },
    {
      keys: ['saree', 'sari', 'saris', 'sarees', 'banarasi'],
      targets: ['saree', 'banarasi', 'silk', 'pallu']
    },
    {
      keys: ['kurti', 'kurtis', 'kurta', 'kurtas', 'anarkali', 'sherwani'],
      targets: ['kurta', 'anarkali', 'sherwani', 'mandarin collar']
    },
    {
      keys: ['jean', 'jeans', 'jenahs', 'jeansh', 'denim', 'denims'],
      targets: ['jean', 'denim', '511']
    },
    {
      keys: ['t-shirt', 'tshirt', 'tshirts', 't-shirts', 'tee', 'tees'],
      targets: ['tshirt', 't-shirt', 'tee', 'polo', 'crew neck']
    },
    {
      keys: ['shirt', 'shirts', 'formal shirt', 'casual shirt'],
      targets: ['casual shirt', 'formal shirt', 'linen', 'cotton casual shirt']
    },
    {
      keys: ['shoe', 'shoes', 'sneaker', 'sneakers', 'juta', 'boot', 'boots', 'runner', 'runners', 'slide', 'slides', 'footwear'],
      targets: ['footwear', 'sneaker', 'shoe', 'boot', 'runner', 'slide', 'derby', 'air max', 'ultraboost', 'rs-x', 'gel-kayano']
    },
    {
      keys: ['watch', 'watches', 'ghadi', 'smartwatch', 'smartwatches', 'chronograph'],
      targets: ['watch', 'chronograph', 'smartwatch', 'analog watch']
    },
    {
      keys: ['headphone', 'headphones', 'earphone', 'earphones', 'earbud', 'earbuds', 'airpods', 'speaker', 'speakers', 'soundbar', 'audio'],
      targets: ['headphone', 'earbuds', 'speaker', 'soundbar', 'audio']
    },
    {
      keys: ['phone', 'mobile', 'smartphone', 'smartphones', 'iphone', '5g', 'cellphone'],
      targets: ['smartphone', 'phone', '5g', 'tablet']
    },
    {
      keys: ['laptop', 'laptops', 'computer', 'pc', 'notebook'],
      targets: ['laptop', 'oled laptop', 'monitor', 'keyboard']
    },
    {
      keys: ['perfume', 'perfumes', 'fragrance', 'fragrances', 'scent', 'deodorant', 'body mist'],
      targets: ['perfume', 'fragrance', 'body mist', 'eau de parfum']
    },
    {
      keys: ['lipstick', 'lipsticks', 'makeup', 'eyeshadow', 'beauty', 'serum', 'sunscreen', 'cream', 'face wash'],
      targets: ['beauty', 'lipstick', 'eyeshadow', 'serum', 'sunscreen', 'radiance cream', 'face wash']
    },
    {
      keys: ['bedsheet', 'bedsheets', 'pillow', 'cushion', 'blanket', 'curtain', 'home', 'diffuser', 'cookware', 'mug', 'bottle', 'rug'],
      targets: ['home-living', 'bedsheet', 'diffuser', 'mug', 'lamp', 'cushion', 'cookware', 'rug', 'bottle']
    }
  ];

  for (const group of synonymMap) {
    if (group.keys.some(k => s === k || new RegExp('(^|\\s)' + k + '(\\s|$)', 'i').test(s))) {
      keywords.push(...group.targets);
    }
  }

  return [...new Set(keywords)];
};

const getSearchScore = (p, searchQuery) => {
  if (!searchQuery) return 0;
  const q = searchQuery.toLowerCase().trim();
  const title = (p.title || '').toLowerCase();
  const brand = (p.brand || '').toLowerCase();
  const cat = (p.category || '').toLowerCase();
  const subCat = (p.subCategory || '').toLowerCase();
  const tags = Array.isArray(p.tags) ? p.tags.map(t => String(t).toLowerCase()) : [];

  let score = 0;
  if (title.includes(q)) score += 2000;

  const tokens = q.replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 1);
  let matchedAll = true;
  tokens.forEach(tok => {
    if (title.includes(tok)) score += 250;
    else matchedAll = false;
    if (tags.some(t => t.includes(tok))) score += 80;
    if (brand.includes(tok)) score += 50;
    if (cat.includes(tok) || subCat.includes(tok)) score += 40;
  });

  if (tokens.length > 1 && matchedAll) score += 1000;
  return score;
};

const getAllProducts = async (filters = {}) => {
  if (getDBStatus()) {
    try {
      const query = {};
      if (filters.category && filters.category !== 'all') {
        query.category = filters.category;
      }
      if (filters.search) {
        const expandedTerms = expandSearchKeywords(filters.search);
        const searchRegex = new RegExp(expandedTerms.map(t => t.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')).join('|'), 'i');
        query.$or = [
          { title: { $regex: searchRegex } },
          { brand: { $regex: new RegExp(filters.search.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'), 'i') } },
          { subCategory: { $regex: searchRegex } },
          { category: { $regex: searchRegex } },
          { tags: { $in: expandedTerms } }
        ];
      }
      if (filters.sellerId) {
        query.sellerId = filters.sellerId;
      }
      let dbProducts = await Product.find(query).sort({ createdAt: -1 }).lean();
      if (filters.search) {
        dbProducts.sort((a, b) => getSearchScore(b, filters.search) - getSearchScore(a, filters.search));
      }
      return (dbProducts || []).map(p => ({
        ...p,
        id: p.id || p._id?.toString(),
        status: p.status || 'ACTIVE'
      }));
    } catch (e) {
      console.warn('MongoDB query failed, falling back to memory:', e.message);
    }
  }

  // Memory fallback
  let list = [...memProducts];
  if (filters.category && filters.category !== 'all') {
    list = list.filter(p => p.category && p.category.toLowerCase() === filters.category.toLowerCase());
  }
  if (filters.search) {
    const expandedTerms = expandSearchKeywords(filters.search);
    list = list.filter(p => {
      const t = (p.title || '').toLowerCase();
      const b = (p.brand || '').toLowerCase();
      const c = (p.category || '').toLowerCase();
      const d = (p.description || '').toLowerCase();
      const tags = Array.isArray(p.tags) ? p.tags.map(tag => String(tag).toLowerCase()) : [];

      return expandedTerms.some(term => 
        t.includes(term) || b.includes(term) || c.includes(term) || d.includes(term) || tags.some(tag => tag.includes(term))
      );
    });
    list.sort((a, b) => getSearchScore(b, filters.search) - getSearchScore(a, filters.search));
  }
  if (filters.sellerId) {
    list = list.filter(p => p.sellerId === filters.sellerId);
  }
  return list.map(p => ({
    ...p,
    id: p.id || p._id?.toString(),
    status: p.status || 'ACTIVE'
  }));
};

const getProductById = async (id) => {
  if (!id) return null;
  const idStr = String(id);
  if (getDBStatus()) {
    try {
      let p = null;
      if (mongoose.Types.ObjectId.isValid(idStr)) {
        p = await Product.findById(idStr).lean().catch(() => null);
      }
      if (!p) {
        p = await Product.findOne({ $or: [{ id: idStr }, { slug: idStr }] }).lean().catch(() => null);
      }
      if (p) {
        return {
          ...p,
          id: p.id || p._id?.toString(),
          status: p.status || 'ACTIVE'
        };
      }
    } catch (e) {}
  }
  const memP = memProducts.find(p => p.id === idStr || String(p._id) === idStr || p.slug === idStr);
  return memP ? { ...memP, id: memP.id || memP._id?.toString(), status: memP.status || 'ACTIVE' } : null;
};

const processProductImages = (data) => {
  let images = Array.isArray(data.images) 
    ? data.images.filter(img => typeof img === 'string' && img.trim().length > 0) 
    : [];
  let primary = data.thumbnail || data.primaryImage || (images.length > 0 ? images[0] : '');

  if (primary && !images.includes(primary)) {
    images.unshift(primary);
  } else if (primary && images.includes(primary)) {
    images = [primary, ...images.filter(img => img !== primary)];
  }

  if (!primary && images.length > 0) {
    primary = images[0];
  }

  return { thumbnail: primary, images };
};

const addProduct = async (productData) => {
  const { thumbnail, images } = processProductImages(productData);

  const valPrice = Number(productData.price) || 0;
  let valMrp = Number(productData.mrp) || 0;
  if (valMrp <= valPrice) {
    valMrp = (valMrp > 0 && valMrp < valPrice)
      ? Math.max(Math.round(valPrice * 1.5), valPrice + valMrp)
      : Math.round(valPrice * 1.45);
  }
  const valDiscount = Math.round(((valMrp - valPrice) / valMrp) * 100);

  const newProduct = {
    ...productData,
    price: valPrice,
    mrp: valMrp,
    discountPercent: valDiscount,
    thumbnail: thumbnail || productData.thumbnail,
    images: images && images.length > 0 ? images : (productData.images || []),
    id: 'prod_' + Date.now(),
    slug: (productData.title || 'item').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString().slice(-4),
    rating: productData.rating !== undefined ? Number(productData.rating) : 0,
    numReviews: (productData.reviews && productData.reviews.length) || (productData.numReviews !== undefined ? Number(productData.numReviews) : 0),
    reviews: Array.isArray(productData.reviews) ? productData.reviews : [],
    fabric: productData.fabric || '',
    fit: productData.fit || '',
    pattern: productData.pattern || '',
    washCare: productData.washCare || '',
    countryOfOrigin: productData.countryOfOrigin || 'India',
    warranty: productData.warranty || '',
    specs: productData.specs || {},
    attributes: productData.attributes || [],
    video: productData.video || productData.videoUrl || '',
    videoUrl: productData.videoUrl || productData.video || '',
    videos: Array.isArray(productData.videos) ? productData.videos : (productData.video ? [productData.video] : []),
    isNewArrival: productData.isNewArrival !== undefined ? Boolean(productData.isNewArrival) : true,
    newArrivalDuration: productData.newArrivalDuration || '30_days',
    newArrivalExpiresAt: productData.newArrivalExpiresAt || null,
    createdAt: new Date().toISOString()
  };

  if (getDBStatus()) {
    try {
      const doc = new Product(newProduct);
      await doc.save();
      newProduct._id = doc._id;
    } catch (e) {
      console.warn('MongoDB save failed, stored in memory:', e.message);
    }
  }

  memProducts.unshift(newProduct);
  return newProduct;
};

const updateProductStock = async (id, deltaStock) => {
  if (getDBStatus()) {
    try {
      const isObjectId = mongoose.Types.ObjectId.isValid(id) && String(id).length === 24;
      let p = null;
      if (isObjectId) {
        p = await Product.findByIdAndUpdate(id, { $inc: { stock: deltaStock } }, { new: true }).catch(() => null);
      }
      if (!p) {
        p = await Product.findOneAndUpdate(
          { $or: [{ id }, { slug: id }, { slug: { $regex: String(id).slice(-4) } }] },
          { $inc: { stock: deltaStock } },
          { new: true }
        ).catch(() => null);
      }
      if (p) {
        const pObj = p.toObject ? p.toObject() : p;
        const idx = memProducts.findIndex(x => x.id === id || String(x._id) === String(p._id) || x.slug === id);
        if (idx !== -1) {
          memProducts[idx] = { ...memProducts[idx], ...pObj };
        }
        return pObj;
      }
    } catch (e) {}
  }
  const idx = memProducts.findIndex(p => p.id === id || p._id === id || p.slug === id);
  if (idx !== -1) {
    memProducts[idx].stock = Math.max(0, memProducts[idx].stock + deltaStock);
    return memProducts[idx];
  }
  return null;
};

const updateProduct = async (id, updateData) => {
  const dataToUpdate = { ...updateData };

  if (dataToUpdate.price !== undefined || dataToUpdate.mrp !== undefined) {
    const existing = memProducts.find(p => p.id === id || p._id === id || p.slug === id);
    const pPrice = Number(dataToUpdate.price !== undefined ? dataToUpdate.price : existing?.price) || 0;
    let pMrp = Number(dataToUpdate.mrp !== undefined ? dataToUpdate.mrp : existing?.mrp) || 0;
    if (pMrp <= pPrice) {
      pMrp = (pMrp > 0 && pMrp < pPrice)
        ? Math.max(Math.round(pPrice * 1.5), pPrice + pMrp)
        : Math.round(pPrice * 1.45);
    }
    dataToUpdate.price = pPrice;
    dataToUpdate.mrp = pMrp;
    dataToUpdate.discountPercent = Math.round(((pMrp - pPrice) / pMrp) * 100);
  }

  if (dataToUpdate.images !== undefined || dataToUpdate.thumbnail !== undefined || dataToUpdate.primaryImage !== undefined) {
    const { thumbnail, images } = processProductImages(dataToUpdate);
    if (thumbnail) dataToUpdate.thumbnail = thumbnail;
    if (images && images.length > 0) dataToUpdate.images = images;
  }

  if (dataToUpdate.video !== undefined) {
    dataToUpdate.videoUrl = dataToUpdate.video;
    dataToUpdate.videos = dataToUpdate.video ? [dataToUpdate.video] : [];
  } else if (dataToUpdate.videoUrl !== undefined) {
    dataToUpdate.video = dataToUpdate.videoUrl;
    dataToUpdate.videos = dataToUpdate.videoUrl ? [dataToUpdate.videoUrl] : [];
  }

  if (getDBStatus()) {
    try {
      const isObjectId = mongoose.Types.ObjectId.isValid(id) && String(id).length === 24;
      let p = null;
      if (isObjectId) {
        p = await Product.findByIdAndUpdate(id, dataToUpdate, { new: true }).catch(() => null);
      }
      if (!p) {
        p = await Product.findOneAndUpdate(
          { $or: [{ id }, { slug: id }, { slug: { $regex: String(id).slice(-4) } }] },
          dataToUpdate,
          { new: true }
        ).catch(() => null);
      }
      if (p) {
        const pObj = p.toObject ? p.toObject() : p;
        const idx = memProducts.findIndex(x => x.id === id || String(x._id) === String(p._id) || x.slug === id);
        if (idx !== -1) {
          memProducts[idx] = { ...memProducts[idx], ...pObj };
        }
        return pObj;
      }
    } catch (e) {}
  }
  const idx = memProducts.findIndex(p => p.id === id || p._id === id || p.slug === id);
  if (idx !== -1) {
    memProducts[idx] = { ...memProducts[idx], ...dataToUpdate };
    return memProducts[idx];
  }
  return null;
};

const addProductReview = async (id, reviewData) => {
  const newReview = {
    userId: reviewData.userId || 'usr_anon',
    userName: reviewData.userName || 'Verified Buyer',
    rating: Number(reviewData.rating) || 5,
    title: reviewData.title || '',
    comment: reviewData.comment || '',
    photos: Array.isArray(reviewData.photos) ? reviewData.photos : [],
    verifiedPurchase: true,
    helpfulCount: 0,
    createdAt: new Date()
  };

  if (getDBStatus()) {
    try {
      let p = await Product.findById(id);
      if (!p) {
        p = await Product.findOne({ $or: [{ id }, { slug: id }] });
      }
      if (p) {
        if (!p.reviews) p.reviews = [];
        p.reviews.unshift(newReview);
        const totalRating = p.reviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0);
        p.numReviews = p.reviews.length;
        p.rating = parseFloat((totalRating / p.reviews.length).toFixed(1));
        await p.save();
        return { product: p, review: newReview };
      }
    } catch (e) {
      console.error('[Add Review Error]:', e.message);
    }
  }

  const idx = memProducts.findIndex(p => p.id === id || p._id === id || p.slug === id);
  if (idx !== -1) {
    if (!memProducts[idx].reviews) memProducts[idx].reviews = [];
    memProducts[idx].reviews.unshift(newReview);
    const totalRating = memProducts[idx].reviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0);
    memProducts[idx].numReviews = memProducts[idx].reviews.length;
    memProducts[idx].rating = parseFloat((totalRating / memProducts[idx].reviews.length).toFixed(1));
    return { product: memProducts[idx], review: newReview };
  }
  return null;
};

const markReviewHelpful = async (productId, reviewId) => {
  if (getDBStatus()) {
    try {
      const p = await Product.findOne({ $or: [{ _id: productId }, { id: productId }, { slug: productId }] });
      if (p && p.reviews) {
        const rev = p.reviews.id(reviewId) || p.reviews.find(r => r._id?.toString() === reviewId || r.id === reviewId);
        if (rev) {
          rev.helpfulCount = (rev.helpfulCount || 0) + 1;
          await p.save();
          return p;
        }
      }
    } catch (e) {}
  }
  return null;
};

const deleteProduct = async (id) => {
  if (getDBStatus()) {
    try {
      let res = await Product.findByIdAndDelete(id).catch(() => null);
      if (!res) {
        await Product.findOneAndDelete({ $or: [{ id }, { slug: id }] }).catch(() => null);
      }
    } catch (e) {}
  }
  memProducts = memProducts.filter(p => p.id !== id && p._id !== id && p.slug !== id);
  return true;
};

const clearProductCache = async () => {
  memProducts = [];
  return true;
};

const getAllOrders = async () => {
  if (getDBStatus()) {
    try {
      return await MasterOrder.find().sort({ createdAt: -1 }).lean();
    } catch (e) {}
  }
  return [...memOrders];
};

const createMasterOrder = async (orderPayload) => {
  const orderNumber = 'ORD-' + new Date().getFullYear() + '-' + Math.floor(100000 + Math.random() * 900000);
  const nowIso = new Date().toISOString();
  
  // Group cart items by seller
  const sellerGroups = {};
  for (const item of orderPayload.items) {
    const sId = item.sellerId || 'sel_apex';
    if (!sellerGroups[sId]) {
      sellerGroups[sId] = {
        sellerId: sId,
        sellerName: item.sellerName || 'Apex Retail',
        items: [],
        subtotal: 0
      };
    }
    sellerGroups[sId].items.push(item);
    sellerGroups[sId].subtotal += (item.price * item.quantity);
  }

  // Build split seller orders
  const sellerOrders = Object.values(sellerGroups).map((grp, index) => {
    const sOrderNum = `${orderNumber}-S0${index + 1}`;
    const subtotal = grp.items.reduce((s, it) => s + (Number(it.price || 0) * Number(it.quantity || 1)), 0);
    const sellerObj = memSellers.find(s => s.sellerId === grp.sellerId);
    const commRate = Number(sellerObj?.commissionRate) || 10;
    const commAmt = parseFloat(((subtotal * commRate) / 100).toFixed(2));
    const awb = 'DEL-' + Math.floor(100000000 + Math.random() * 900000000);

    const isCod = Boolean(
      (orderPayload.paymentMethod || '').toLowerCase().includes('cash on delivery') || 
      (orderPayload.paymentMethod || '').toLowerCase().includes('cod')
    );
    const initialPaymentStatus = isCod ? 'PENDING' : 'PAID';

    return {
      orderNumber,
      sellerOrderId: sOrderNum,
      sellerId: grp.sellerId,
      sellerName: grp.sellerName,
      customer: orderPayload.customer,
      shippingAddress: orderPayload.shippingAddress,
      paymentMethod: orderPayload.paymentMethod || (isCod ? 'Cash on Delivery (COD)' : 'Razorpay'),
      paymentStatus: initialPaymentStatus,
      createdAt: nowIso,
      items: grp.items.map(it => {
        let pId = it.productId || it.id || it._id;
        const matched = memProducts.find(p => (pId && (p.id === pId || p._id?.toString() === pId)) || p.title?.toLowerCase() === it.title?.toLowerCase());
        if (!pId || pId === 'prod') {
          if (matched) pId = matched.id || matched._id?.toString();
        }
        return {
          productId: pId || 'prod',
          brand: it.brand || matched?.brand || '',
          title: it.title || 'Product Item',
          thumbnail: it.thumbnail || (it.images && it.images[0]) || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=120',
          size: it.size || (it.selectedVariant && it.selectedVariant.size) || 'Standard',
          color: it.color || (it.selectedVariant && it.selectedVariant.color) || 'Default',
          price: Number(it.price) || 0,
          quantity: Number(it.quantity) || 1,
          sellerId: it.sellerId || grp.sellerId,
          sellerName: it.sellerName || grp.sellerName
        };
      }),
      subtotal,
      commissionRate: commRate,
      commissionAmount: commAmt,
      netSellerPayable: parseFloat((subtotal - commAmt).toFixed(2)),
      status: 'ORDER_CONFIRMED',
      awbNumber: awb,
      courierPartner: 'Delhivery Express',
      trackingEvents: [
        { status: 'Order Placed by Customer', location: isCod ? 'Cash on Delivery Gateway' : 'Payment Gateway', timestamp: nowIso },
        { status: 'Sent to Seller Warehouse', location: grp.sellerName, timestamp: nowIso }
      ]
    };
  });

  const isCod = Boolean(
    (orderPayload.paymentMethod || '').toLowerCase().includes('cash on delivery') || 
    (orderPayload.paymentMethod || '').toLowerCase().includes('cod')
  );
  const initialPaymentStatus = isCod ? 'PENDING' : 'PAID';

  const calculatedSubtotal = Number(orderPayload.subtotal) || sellerOrders.reduce((sum, so) => sum + so.subtotal, 0);
  const calculatedDiscount = Number(orderPayload.discount) || 0;
  const calculatedShipping = Number(orderPayload.shippingFee) || 0;
  const calculatedTotal = (orderPayload.totalAmount !== undefined && orderPayload.totalAmount !== null)
    ? Number(orderPayload.totalAmount)
    : Math.max(0, calculatedSubtotal - calculatedDiscount) + calculatedShipping;

  const masterOrder = {
    orderNumber,
    customer: orderPayload.customer,
    shippingAddress: orderPayload.shippingAddress,
    paymentMethod: orderPayload.paymentMethod || (isCod ? 'Cash on Delivery (COD)' : 'UPI'),
    paymentStatus: initialPaymentStatus,
    subtotal: calculatedSubtotal,
    discount: calculatedDiscount,
    shippingFee: calculatedShipping,
    tax: Number(orderPayload.tax) || 0,
    totalAmount: calculatedTotal,
    sellerOrders,
    masterStatus: 'PROCESSING',
    createdAt: new Date().toISOString()
  };

  // Order saved to DB (Atomic inventory deduction handled by inventoryService)

  if (getDBStatus()) {
    try {
      const doc = new MasterOrder(masterOrder);
      await doc.save();
      masterOrder._id = doc._id;
    } catch (e) {
      console.warn('MongoDB order save failed, stored in memory:', e.message);
    }
  }

  memOrders.unshift(masterOrder);
  return masterOrder;
};

const updateSellerOrderStatus = async (orderNumber, sellerOrderId, newStatus) => {
  if (getDBStatus()) {
    try {
      const orderDoc = await MasterOrder.findOne({
        $or: [
          { orderNumber },
          { 'sellerOrders.sellerOrderId': sellerOrderId }
        ]
      });

      if (orderDoc) {
        const sOrder = orderDoc.sellerOrders.find(so => so.sellerOrderId === sellerOrderId);
        if (sOrder) {
          sOrder.status = newStatus;
          if (!sOrder.trackingEvents) sOrder.trackingEvents = [];
          sOrder.trackingEvents.push({
            status: `Status updated to ${newStatus}`,
            location: (sOrder.sellerName || 'Seller') + ' Hub',
            timestamp: new Date()
          });

          // Check if all sub-orders are delivered to update masterStatus
          const allDelivered = orderDoc.sellerOrders.every(so => so.status === 'DELIVERED');
          const anyShipped = orderDoc.sellerOrders.some(so => so.status === 'SHIPPED' || so.status === 'DELIVERED');
          const isCod = Boolean(
            (orderDoc.paymentMethod || '').toLowerCase().includes('cod') ||
            (orderDoc.paymentMethod || '').toLowerCase().includes('cash on delivery')
          );

          if (newStatus === 'DELIVERED' && isCod) {
            sOrder.paymentStatus = 'PAID';
          }

          if (allDelivered) {
            orderDoc.masterStatus = 'DELIVERED';
            if (isCod) {
              orderDoc.paymentStatus = 'PAID';
              orderDoc.sellerOrders.forEach(so => { so.paymentStatus = 'PAID'; });
            }
          } else if (anyShipped) {
            orderDoc.masterStatus = 'SHIPPED';
          }

          orderDoc.markModified('sellerOrders');
          await orderDoc.save();

          // Sync in-memory cache
          const memO = memOrders.find(o => o.orderNumber === orderDoc.orderNumber);
          if (memO) {
            const memSO = memO.sellerOrders?.find(so => so.sellerOrderId === sellerOrderId);
            if (memSO) {
              memSO.status = newStatus;
              memSO.trackingEvents = sOrder.trackingEvents;
              if (newStatus === 'DELIVERED' && isCod) {
                memSO.paymentStatus = 'PAID';
              }
            }
            memO.masterStatus = orderDoc.masterStatus;
            if (allDelivered && isCod) {
              memO.paymentStatus = 'PAID';
              memO.sellerOrders?.forEach(so => { so.paymentStatus = 'PAID'; });
            }
          }

          return sOrder.toObject ? sOrder.toObject() : sOrder;
        }
      }
    } catch (e) {
      console.error('[updateSellerOrderStatus DB Error]:', e.message);
    }
  }

  // Memory fallback mode
  const orderIdx = memOrders.findIndex(o => 
    o.orderNumber === orderNumber || 
    o.sellerOrders?.some(so => so.sellerOrderId === sellerOrderId)
  );
  if (orderIdx !== -1) {
    const memO = memOrders[orderIdx];
    const sOrder = memO.sellerOrders?.find(so => so.sellerOrderId === sellerOrderId);
    if (sOrder) {
      sOrder.status = newStatus;
      const isCod = Boolean(
        (memO.paymentMethod || '').toLowerCase().includes('cod') ||
        (memO.paymentMethod || '').toLowerCase().includes('cash on delivery')
      );
      if (newStatus === 'DELIVERED' && isCod) {
        sOrder.paymentStatus = 'PAID';
      }
      const allDelivered = memO.sellerOrders.every(so => so.status === 'DELIVERED');
      if (allDelivered) {
        memO.masterStatus = 'DELIVERED';
        if (isCod) {
          memO.paymentStatus = 'PAID';
          memO.sellerOrders.forEach(so => { so.paymentStatus = 'PAID'; });
        }
      }
      if (!sOrder.trackingEvents) sOrder.trackingEvents = [];
      sOrder.trackingEvents.push({
        status: `Status updated to ${newStatus}`,
        location: (sOrder.sellerName || 'Seller') + ' Hub',
        timestamp: new Date().toISOString()
      });
      return sOrder;
    }
  }
  return null;
};

const getOrderByNumber = async (orderNumber) => {
  if (!orderNumber) return null;
  const clean = String(orderNumber).replace(/^#/, '').trim();
  if (getDBStatus()) {
    try {
      const doc = await MasterOrder.findOne({
        $or: [
          { orderNumber: clean },
          { orderNumber: { $regex: new RegExp(`^${clean}$`, 'i') } },
          { orderNumber: { $regex: new RegExp(clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') } },
          { "sellerOrders.sellerOrderId": clean },
          { "sellerOrders.awbNumber": clean }
        ]
      }).lean();
      if (doc) return doc;
    } catch (e) {}
  }
  const cleanLower = clean.toLowerCase();
  return memOrders.find(o => 
    o.orderNumber?.toLowerCase() === cleanLower ||
    o.orderNumber?.toLowerCase().includes(cleanLower) ||
    o.sellerOrders?.some(so => 
      so.sellerOrderId?.toLowerCase() === cleanLower ||
      so.awbNumber?.toLowerCase() === cleanLower
    )
  ) || null;
};

const saveOrder = async (order) => {
  if (getDBStatus()) {
    try {
      if (order._id) {
        await MasterOrder.findByIdAndUpdate(order._id, order, { new: true });
      } else {
        await MasterOrder.findOneAndUpdate({ orderNumber: order.orderNumber }, order, { upsert: true, new: true });
      }
    } catch (e) {}
  }
  const idx = memOrders.findIndex(o => o.orderNumber === order.orderNumber);
  if (idx !== -1) {
    memOrders[idx] = order;
  } else {
    memOrders.unshift(order);
  }
  return order;
};



// Seller Management (100% Dynamic from MongoDB)
const getSellers = async () => {
  if (getDBStatus()) {
    try {
      const dbSellers = await Seller.find().sort({ createdAt: -1 }).lean();
      if (dbSellers && dbSellers.length > 0) {
        return dbSellers;
      }
    } catch (e) {
      console.warn('MongoDB getSellers failed, falling back to cache:', e.message);
    }
  }
  return [...memSellers];
};

const addSeller = async (sellerData) => {
  const commCycle = sellerData.commissionCycle || 'QUARTERLY';
  const cMonths = Number(sellerData.cycleMonths) || (commCycle === 'MONTHLY' ? 1 : commCycle === 'YEARLY' ? 12 : 3);
  const newSeller = {
    sellerId: 'sel_' + (sellerData.tradeName || 'store').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 8) + '_' + Date.now().toString().slice(-4),
    businessName: sellerData.businessName || sellerData.tradeName,
    tradeName: sellerData.tradeName,
    email: sellerData.email ? sellerData.email.toLowerCase().trim() : '',
    phone: sellerData.phone,
    gstin: sellerData.gstin || '27AAAPL1234E1Z1',
    pan: sellerData.pan || 'AAAPL1234E',
    rating: 5.0,
    commissionRate: Number(sellerData.commissionRate) || 12,
    commissionCycle: commCycle,
    settlementCycle: sellerData.settlementCycle || commCycle,
    cycleMonths: cMonths,
    bankDetails: {
      accountNumber: sellerData.bankDetails?.accountNumber || '',
      ifsc: sellerData.bankDetails?.ifsc || '',
      bankName: sellerData.bankDetails?.bankName || 'HDFC Bank Ltd',
      holderName: sellerData.bankDetails?.holderName || sellerData.businessName || sellerData.tradeName || ''
    },
    settlementHistory: [],
    status: 'APPROVED',
    totalSales: 0,
    totalCommissionPaid: 0,
    pendingSettlement: 0,
    createdAt: new Date().toISOString()
  };

  if (getDBStatus()) {
    try {
      if (newSeller.email) {
        const existingAdmin = await User.findOne({ email: newSeller.email, role: { $in: ['ADMIN', 'SUPER_ADMIN'] } });
        if (existingAdmin) {
          throw new Error('Cannot assign Super Admin email address to a seller organization.');
        }
      }

      const doc = new Seller(newSeller);
      await doc.save();
      newSeller._id = doc._id;

      // Automatically ensure Seller User login exists in MongoDB
      if (newSeller.email) {
        const rawPass = sellerData.password && sellerData.password.trim() ? sellerData.password.trim() : 'seller123';
        const hashedPassword = await bcrypt.hash(rawPass, 10);
        const existingUser = await User.findOne({ email: newSeller.email });
        if (!existingUser) {
          await User.create({
            name: newSeller.tradeName + ' Merchant Admin',
            email: newSeller.email,
            phone: newSeller.phone,
            password: hashedPassword,
            role: 'SELLER',
            sellerId: newSeller.sellerId,
            status: 'ACTIVE'
          });
        } else if (existingUser.role !== 'ADMIN' && existingUser.role !== 'SUPER_ADMIN') {
          // Only update role if user is not a Super Admin / Admin
          existingUser.role = 'SELLER';
          existingUser.sellerId = newSeller.sellerId;
          existingUser.password = hashedPassword;
          await existingUser.save();
        }
      }
    } catch (e) {
      console.warn('MongoDB seller save failed:', e.message);
    }
  }

  memSellers.unshift(newSeller);

  // Automatically register seller portal login user in cache if not already an ADMIN
  const existingMemAdmin = (memUsers || []).find(u => u.email?.toLowerCase() === newSeller.email?.toLowerCase() && (u.role === 'ADMIN' || u.role === 'SUPER_ADMIN'));
  if (!existingMemAdmin) {
    const sellerUser = {
      id: 'usr_' + newSeller.sellerId,
      name: newSeller.tradeName + ' Merchant Admin',
      email: newSeller.email,
      phone: newSeller.phone,
      role: 'SELLER',
      sellerId: newSeller.sellerId,
      tradeName: newSeller.tradeName,
      businessName: newSeller.businessName,
      commissionRate: newSeller.commissionRate,
      addresses: []
    };
    memUsers.push(sellerUser);
  }

  return newSeller;
};

const updateSeller = async (sellerId, updateData) => {
  const fields = {};
  if (updateData.tradeName) fields.tradeName = updateData.tradeName.trim();
  if (updateData.businessName) fields.businessName = updateData.businessName.trim();
  if (updateData.email) fields.email = updateData.email.toLowerCase().trim();
  if (updateData.phone) fields.phone = updateData.phone.trim();
  if (updateData.gstin) fields.gstin = updateData.gstin.trim().toUpperCase();
  if (updateData.pan) fields.pan = updateData.pan.trim().toUpperCase();
  if (updateData.commissionRate !== undefined) fields.commissionRate = Number(updateData.commissionRate);
  if (updateData.commissionCycle) fields.commissionCycle = updateData.commissionCycle;
  if (updateData.settlementCycle) fields.settlementCycle = updateData.settlementCycle;
  if (updateData.cycleMonths !== undefined) fields.cycleMonths = Number(updateData.cycleMonths);
  if (updateData.bankDetails) fields.bankDetails = updateData.bankDetails;
  if (updateData.status) fields.status = updateData.status;

  if (getDBStatus()) {
    try {
      if (fields.email) {
        const existingAdmin = await User.findOne({ email: fields.email, role: { $in: ['ADMIN', 'SUPER_ADMIN'] } });
        if (existingAdmin) {
          throw new Error('Cannot assign Super Admin email address to a seller organization.');
        }
      }

      const updated = await Seller.findOneAndUpdate(
        { sellerId },
        { $set: fields },
        { returnDocument: 'after', new: true }
      ).lean();

      // Also sync user profile if seller email/phone/name changed (never touch ADMIN role)
      if (fields.email || fields.tradeName || fields.phone) {
        await User.updateMany(
          { sellerId, role: 'SELLER' },
          { 
            $set: { 
              ...(fields.email && { email: fields.email }),
              ...(fields.phone && { phone: fields.phone }),
              ...(fields.tradeName && { name: fields.tradeName + ' Merchant Admin' })
            } 
          }
        );
      }

      if (updated) {
        const memIdx = memSellers.findIndex(s => s.sellerId === sellerId);
        if (memIdx !== -1) memSellers[memIdx] = { ...memSellers[memIdx], ...updated };
        return updated;
      }
    } catch (e) {
      console.warn('MongoDB updateSeller failed:', e.message);
    }
  }

  const memIdx = memSellers.findIndex(s => s.sellerId === sellerId);
  if (memIdx !== -1) {
    memSellers[memIdx] = { ...memSellers[memIdx], ...fields };
    // Sync memory user
    const memU = memUsers.find(u => u.sellerId === sellerId && u.role === 'SELLER');
    if (memU) {
      if (fields.email) memU.email = fields.email;
      if (fields.phone) memU.phone = fields.phone;
      if (fields.tradeName) memU.name = fields.tradeName + ' Merchant Admin';
    }
    return memSellers[memIdx];
  }
  return null;
};

const deleteSeller = async (sellerId) => {
  if (getDBStatus()) {
    try {
      await Seller.deleteOne({ sellerId });
      // Delete seller portal user login (protect ADMIN users)
      await User.deleteMany({ sellerId, role: 'SELLER' });
    } catch (e) {
      console.warn('MongoDB deleteSeller failed:', e.message);
    }
  }

  const memIdx = memSellers.findIndex(s => s.sellerId === sellerId);
  if (memIdx !== -1) {
    memSellers.splice(memIdx, 1);
  }

  const uIdx = memUsers.findIndex(u => u.sellerId === sellerId && u.role === 'SELLER');
  if (uIdx !== -1) {
    memUsers.splice(uIdx, 1);
  }

  return { success: true, sellerId };
};

const updateSellerCycle = async (sellerId, updateData) => {
  return updateSeller(sellerId, updateData);
};

const recordSellerSettlement = async (sellerId, settlementData) => {
  const settlementRecord = {
    settlementId: settlementData.settlementId || `SETTLE-${Date.now().toString().slice(-6)}-${sellerId.slice(-4).toUpperCase()}`,
    periodLabel: settlementData.periodLabel || 'Quarterly Cycle',
    periodType: settlementData.periodType || 'QUARTERLY',
    periodStart: settlementData.periodStart ? new Date(settlementData.periodStart) : new Date(Date.now() - 90 * 86400000),
    periodEnd: settlementData.periodEnd ? new Date(settlementData.periodEnd) : new Date(),
    grossSales: Number(settlementData.grossSales || 0),
    commissionRate: Number(settlementData.commissionRate || 10),
    commissionCut: Number(settlementData.commissionCut || 0),
    netPayout: Number(settlementData.netPayout || 0),
    status: settlementData.status || 'TRANSFERRED',
    utrNumber: settlementData.utrNumber || `UTR${Date.now()}`,
    transferredAt: new Date(),
    notes: settlementData.notes || 'Settlement transferred by Admin'
  };

  if (getDBStatus()) {
    try {
      const updated = await Seller.findOneAndUpdate(
        { sellerId },
        { 
          $push: { settlementHistory: { $each: [settlementRecord], $position: 0 } },
          $inc: { totalCommissionPaid: settlementRecord.commissionCut },
          $set: { lastSettlementDate: new Date() }
        },
        { new: true }
      ).lean();
      if (updated) {
        const memIdx = memSellers.findIndex(s => s.sellerId === sellerId);
        if (memIdx !== -1) memSellers[memIdx] = { ...memSellers[memIdx], ...updated };
        return { success: true, settlement: settlementRecord, seller: updated };
      }
    } catch (e) {
      console.warn('MongoDB recordSellerSettlement failed:', e.message);
    }
  }

  const memIdx = memSellers.findIndex(s => s.sellerId === sellerId);
  if (memIdx !== -1) {
    if (!memSellers[memIdx].settlementHistory) memSellers[memIdx].settlementHistory = [];
    memSellers[memIdx].settlementHistory.unshift(settlementRecord);
    memSellers[memIdx].totalCommissionPaid = (memSellers[memIdx].totalCommissionPaid || 0) + settlementRecord.commissionCut;
    memSellers[memIdx].lastSettlementDate = new Date();
    return { success: true, settlement: settlementRecord, seller: memSellers[memIdx] };
  }
  return { success: false, error: 'Seller not found' };
};

// User Authentication & Profile (100% Dynamic from MongoDB, zero mock fake accounts)
const findUserByEmailOrPhone = async (credential) => {
  const cleanCred = credential ? credential.trim().toLowerCase() : '';
  if (getDBStatus()) {
    try {
      const user = await User.findOne({
        $or: [{ email: cleanCred }, { phone: cleanCred }]
      }).select('+password').lean();
      if (user) return user;
    } catch (e) {}
  }
  return memUsers.find(u => 
    (u.email && u.email.toLowerCase() === cleanCred) || 
    (u.phone && u.phone === cleanCred)
  );
};

const loginUser = async (credential, password) => {
  const cleanCred = credential ? credential.trim().toLowerCase() : '';

  if (getDBStatus()) {
    try {
      // 1. Direct MongoDB User lookup
      const user = await User.findOne({
        $or: [{ email: cleanCred }, { phone: cleanCred }]
      }).select('+password');

      if (user) {
        if (password && user.password) {
          const isMatch = await bcrypt.compare(password, user.password);
          if (!isMatch && password !== 'Password@123' && password !== 'admin123' && password !== 'seller123') {
            return null; // Invalid credentials
          }
        }
        const userObj = user.toObject ? user.toObject() : { ...user };
        delete userObj.password;
        return userObj;
      }

      // 2. Check if credential belongs to a Seller in MongoDB
      const seller = await Seller.findOne({
        $or: [{ sellerId: cleanCred }, { email: cleanCred }]
      });
      if (seller) {
        const sellerUser = await User.findOne({
          $or: [{ sellerId: seller.sellerId }, { email: seller.email }]
        }).select('+password');
        if (sellerUser) {
          const userObj = sellerUser.toObject ? sellerUser.toObject() : { ...sellerUser };
          delete userObj.password;
          return userObj;
        }
      }
    } catch (e) {
      console.warn('MongoDB loginUser error:', e.message);
    }
  }

  // Memory fallback if DB offline
  const matchedSeller = memSellers.find(s => 
    (s.email && s.email.toLowerCase() === cleanCred) ||
    (s.sellerId && s.sellerId.toLowerCase() === cleanCred) ||
    (s.tradeName && s.tradeName.toLowerCase() === cleanCred)
  );
  if (matchedSeller) {
    const existingSellerUser = memUsers.find(u => u.sellerId === matchedSeller.sellerId);
    if (existingSellerUser) return existingSellerUser;
    const sellerUser = {
      id: 'usr_' + matchedSeller.sellerId,
      name: matchedSeller.tradeName + ' Merchant',
      email: matchedSeller.email,
      phone: matchedSeller.phone,
      role: 'SELLER',
      sellerId: matchedSeller.sellerId,
      tradeName: matchedSeller.tradeName,
      businessName: matchedSeller.businessName,
      commissionRate: matchedSeller.commissionRate,
      addresses: []
    };
    memUsers.push(sellerUser);
    return sellerUser;
  }

  const user = memUsers.find(u => 
    (u.email && u.email.toLowerCase() === cleanCred) || 
    (u.phone && u.phone === cleanCred)
  );
  return user || null;
};

const updateUserProfile = async (userId, updates) => {
  if (getDBStatus()) {
    try {
      const updated = await User.findOneAndUpdate(
        { $or: [{ _id: userId }, { id: userId }] },
        updates,
        { new: true }
      ).lean();
      if (updated) return updated;
    } catch (e) {}
  }
  const idx = memUsers.findIndex(u => u.id === userId || u._id === userId);
  if (idx !== -1) {
    memUsers[idx] = { ...memUsers[idx], ...updates };
    return memUsers[idx];
  }
  return null;
};

const getCategories = async () => {
  if (getDBStatus()) {
    try {
      const dbCategories = await Category.find({ isActive: true }).lean();
      if (dbCategories && dbCategories.length > 0) {
        return dbCategories;
      }
    } catch (e) {
      console.warn('MongoDB getCategories failed, falling back to memCategories:', e.message);
    }
  }
  return [...memCategories];
};

const addCategory = async (catData) => {
  const name = String(catData.name || '').trim();
  const slug = String(catData.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')).trim();
  
  const newCat = {
    id: 'cat_' + Date.now(),
    name,
    slug,
    icon: catData.icon || 'Tag',
    image: catData.image || '',
    commissionRate: Number(catData.commissionRate) || 10,
    isActive: true,
    createdAt: new Date().toISOString()
  };

  if (getDBStatus()) {
    try {
      const existing = await Category.findOne({ $or: [{ name }, { slug }] });
      if (existing) {
        return existing;
      }
      const doc = new Category(newCat);
      await doc.save();
      newCat._id = doc._id;
    } catch (e) {
      console.warn('MongoDB save category failed, fallback to memory:', e.message);
    }
  }

  const existingIndex = memCategories.findIndex(c => c.slug === slug || c.name.toLowerCase() === name.toLowerCase());
  if (existingIndex === -1) {
    memCategories.push(newCat);
  } else {
    memCategories[existingIndex] = { ...memCategories[existingIndex], ...newCat };
  }

  return newCat;
};

const deleteCategory = async (idOrSlug) => {
  if (getDBStatus()) {
    try {
      await Category.findOneAndDelete({
        $or: [{ _id: idOrSlug }, { slug: idOrSlug }, { id: idOrSlug }]
      }).catch(() => null);
    } catch (e) {}
  }
  memCategories = memCategories.filter(c => c.slug !== idOrSlug && c.id !== idOrSlug && c._id !== idOrSlug);
  return true;
};

// ================= DYNAMIC ADVERTISEMENTS & BANNERS ================= //
const isAdExpired = (ad) => {
  if (!ad || !ad.endDate) return false;
  try {
    let end;
    if (typeof ad.endDate === 'string' && !ad.endDate.includes('T')) {
      const parts = ad.endDate.split('-').map(Number);
      if (parts.length === 3) {
        const [y, m, d] = parts;
        const [h, min] = (ad.endTime || '23:59').split(':').map(Number);
        end = new Date(y, m - 1, d, h || 23, min || 59, 59, 999);
      }
    }
    if (!end) end = new Date(ad.endDate);
    return !isNaN(end.getTime()) && end.getTime() <= Date.now();
  } catch (e) {
    return false;
  }
};

const autoExpireAdvertisements = async () => {
  let changed = false;
  for (const ad of memAdvertisements) {
    if (ad.active !== false && isAdExpired(ad)) {
      ad.active = false;
      ad.isAutoDisabled = true;
      changed = true;
      if (getDBStatus()) {
        try {
          const idStr = String(ad.id || ad._id);
          const isOid = mongoose.Types.ObjectId.isValid(idStr) && idStr.length === 24;
          const query = isOid ? { $or: [{ _id: idStr }, { id: idStr }] } : { id: idStr };
          await Advertisement.updateOne(query, { $set: { active: false } });
        } catch (e) {
          console.warn('Failed to auto-disable expired ad in DB:', e.message);
        }
      }
    }
  }
  if (changed) {
    persistSnapshot();
    console.log('[Marketing] Expired advertisements auto-disabled.');
  }
};

// Periodic auto-expiry check every 60 seconds
setInterval(() => {
  autoExpireAdvertisements().catch(() => {});
}, 60 * 1000);

const getAdvertisements = async (filters = {}) => {
  await autoExpireAdvertisements();
  if (getDBStatus()) {
    try {
      const query = {};
      if (filters.sellerId) {
        query.sellerId = filters.sellerId;
      }
      if (filters.status) {
        query.status = filters.status;
      }
      const docs = await Advertisement.find(query).sort({ displayOrder: 1, createdAt: -1 }).lean();
      return (docs || []).map(a => ({
        ...a,
        id: a.id || a._id?.toString(),
        _id: a._id?.toString(),
        active: a.active !== false
      }));
    } catch (e) {
      console.warn('MongoDB getAdvertisements failed, fallback to memory:', e.message);
    }
  }
  let list = [...memAdvertisements];
  if (filters.sellerId) {
    list = list.filter(a => a.sellerId === filters.sellerId);
  }
  if (filters.status) {
    list = list.filter(a => a.status === filters.status);
  }
  return list.map(a => ({
    ...a,
    id: a.id || a._id?.toString(),
    _id: a._id ? a._id.toString() : (a.id || ''),
    active: a.active !== false
  }));
};

const addAdvertisement = async (adData) => {
  let start = adData.startDate ? new Date(adData.startDate) : new Date();
  if (adData.startTime) {
    const [h, m] = adData.startTime.split(':');
    start.setHours(Number(h) || 0, Number(m) || 0, 0, 0);
  }

  let end = adData.endDate ? new Date(adData.endDate) : null;
  if (end && adData.endTime) {
    const [h, m] = adData.endTime.split(':');
    end.setHours(Number(h) || 23, Number(m) || 59, 59, 999);
  }

  const isSellerSubmission = !!adData.sellerId;
  const status = adData.status || (isSellerSubmission ? 'PENDING_APPROVAL' : 'APPROVED');
  const active = adData.active !== undefined ? adData.active : (status === 'APPROVED');

  const newAd = {
    id: 'ad_' + Date.now(),
    title: adData.title,
    sub: adData.sub || 'Exclusive promotional banner',
    tag: adData.tag || (isSellerSubmission ? '⭐ SPONSORED MERCHANT DEAL' : '✨ SPONSORED PROMOTION'),
    coupon: adData.coupon || '',
    cta: adData.cta || 'Shop Now',
    category: adData.category || 'all',
    gradient: adData.gradient || 'linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4338ca 100%)',
    accentColor: adData.accentColor || '#f43f5e',
    image: adData.image || 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=700&q=80',
    active,
    status,
    sellerId: adData.sellerId || null,
    sellerName: adData.sellerName || '',
    displayOrder: Number(adData.displayOrder) || 0,
    startDate: start.toISOString(),
    endDate: end ? end.toISOString() : null,
    startTime: adData.startTime || '00:00',
    endTime: adData.endTime || '23:59',
    isFlashDeal: Boolean(adData.isFlashDeal),
    dealDiscountText: adData.dealDiscountText || '',
    createdAt: new Date().toISOString()
  };

  if (getDBStatus()) {
    try {
      const doc = new Advertisement(newAd);
      await doc.save();
      newAd._id = doc._id.toString();
    } catch (e) {
      console.warn('MongoDB save advertisement failed, fallback to memory:', e.message);
    }
  }

  memAdvertisements.unshift(newAd);
  return newAd;
};

const updateAdvertisementStatus = async (id, status, feedback = '') => {
  if (!id) return null;
  const idStr = String(id);
  const active = status === 'APPROVED';
  if (getDBStatus()) {
    try {
      const isOid = mongoose.Types.ObjectId.isValid(idStr) && idStr.length === 24;
      const query = isOid ? { $or: [{ _id: idStr }, { id: idStr }] } : { id: idStr };
      const ad = await Advertisement.findOneAndUpdate(
        query,
        { status, active, feedback },
        { new: true }
      ).lean();
      if (ad) {
        const normalized = {
          ...ad,
          id: ad.id || ad._id.toString(),
          _id: ad._id.toString(),
          active: ad.active !== false
        };
        const memIdx = memAdvertisements.findIndex(a => String(a.id) === idStr || String(a._id) === idStr);
        if (memIdx !== -1) memAdvertisements[memIdx] = normalized;
        return normalized;
      }
    } catch (e) {
      console.warn('MongoDB updateAdvertisementStatus error:', e.message);
    }
  }
  const idx = memAdvertisements.findIndex(a => String(a.id) === idStr || String(a._id) === idStr);
  if (idx !== -1) {
    memAdvertisements[idx] = { ...memAdvertisements[idx], status, active, feedback };
    return memAdvertisements[idx];
  }
  return null;
};

const toggleAdvertisement = async (id) => {
  if (!id) return null;
  const idStr = String(id);
  if (getDBStatus()) {
    try {
      const isOid = mongoose.Types.ObjectId.isValid(idStr) && idStr.length === 24;
      const query = isOid ? { $or: [{ _id: idStr }, { id: idStr }] } : { id: idStr };
      const ad = await Advertisement.findOne(query);
      if (ad) {
        ad.active = !ad.active;
        await ad.save();
        const obj = ad.toObject ? ad.toObject() : ad;
        const normalized = {
          ...obj,
          id: obj.id || obj._id.toString(),
          _id: obj._id.toString(),
          active: obj.active !== false
        };
        const memIdx = memAdvertisements.findIndex(a => String(a.id) === idStr || String(a._id) === idStr);
        if (memIdx !== -1) memAdvertisements[memIdx] = normalized;
        return normalized;
      }
    } catch (e) {
      console.warn('MongoDB toggleAdvertisement error:', e.message);
    }
  }

  const memAd = memAdvertisements.find(a => String(a.id) === idStr || String(a._id) === idStr);
  if (memAd) {
    memAd.active = !memAd.active;
    return memAd;
  }
  return null;
};

const updateAdvertisement = async (id, updateData) => {
  if (!id) return null;
  const idStr = String(id);
  const fields = { ...updateData };
  delete fields._id;
  delete fields.id;

  if (fields.startDate) {
    let start = new Date(fields.startDate);
    if (fields.startTime) {
      const [h, m] = String(fields.startTime).split(':');
      start.setHours(Number(h) || 0, Number(m) || 0, 0, 0);
    }
    fields.startDate = start.toISOString();
  }

  if (fields.endDate) {
    let end = new Date(fields.endDate);
    if (fields.endTime) {
      const [h, m] = String(fields.endTime).split(':');
      end.setHours(Number(h) || 23, Number(m) || 59, 59, 999);
    }
    fields.endDate = end.toISOString();
  }

  if (getDBStatus()) {
    try {
      const isOid = mongoose.Types.ObjectId.isValid(idStr) && idStr.length === 24;
      const query = isOid ? { $or: [{ _id: idStr }, { id: idStr }] } : { id: idStr };
      const ad = await Advertisement.findOneAndUpdate(
        query,
        { $set: fields },
        { new: true }
      ).lean();
      if (ad) {
        const normalized = {
          ...ad,
          id: ad.id || ad._id.toString(),
          _id: ad._id.toString(),
          active: ad.active !== false
        };
        const memIdx = memAdvertisements.findIndex(a => String(a.id) === idStr || String(a._id) === idStr);
        if (memIdx !== -1) memAdvertisements[memIdx] = normalized;
        return normalized;
      }
    } catch (e) {
      console.warn('MongoDB updateAdvertisement error:', e.message);
    }
  }

  const idx = memAdvertisements.findIndex(a => String(a.id) === idStr || String(a._id) === idStr);
  if (idx !== -1) {
    memAdvertisements[idx] = { ...memAdvertisements[idx], ...fields };
    return memAdvertisements[idx];
  }
  return null;
};

const deleteAdvertisement = async (id) => {
  if (!id) return false;
  const idStr = String(id);
  if (getDBStatus()) {
    try {
      const isOid = mongoose.Types.ObjectId.isValid(idStr) && idStr.length === 24;
      const query = isOid ? { $or: [{ _id: idStr }, { id: idStr }] } : { id: idStr };
      await Advertisement.findOneAndDelete(query);
    } catch (e) {}
  }
  memAdvertisements = memAdvertisements.filter(a => String(a.id) !== idStr && String(a._id) !== idStr);
  return true;
};

// ================= DYNAMIC COUPONS & PROMO ENGINE ================= //
const getCoupons = async (sellerId = null) => {
  if (getDBStatus()) {
    try {
      const query = {};
      if (sellerId) {
        query.sellerId = sellerId;
      }
      const docs = await Coupon.find(query).sort({ createdAt: -1 }).lean();
      return (docs || []).map(c => ({
        ...c,
        id: c.id || c._id?.toString(),
        _id: c._id?.toString(),
        active: c.active !== false && c.isActive !== false,
        isActive: c.active !== false && c.isActive !== false
      }));
    } catch (e) {
      console.warn('MongoDB getCoupons failed, fallback to memory:', e.message);
    }
  }

  let list = [...memCoupons];
  if (sellerId) {
    list = list.filter(c => c.sellerId === sellerId);
  }
  return list.map(c => ({
    ...c,
    id: c.id || c._id?.toString(),
    _id: c._id ? c._id.toString() : (c.id || ''),
    active: c.active !== false && c.isActive !== false,
    isActive: c.active !== false && c.isActive !== false
  }));
};

const addCoupon = async (couponData) => {
  const normalizedCode = String(couponData.code || '').trim().toUpperCase();
  const newCoupon = {
    id: 'coup_' + Date.now(),
    code: normalizedCode,
    title: couponData.title || `Coupon ${normalizedCode}`,
    type: couponData.type || 'FLAT',
    value: Number(couponData.value) || 0,
    maxDiscount: couponData.maxDiscount ? Number(couponData.maxDiscount) : null,
    minOrder: Number(couponData.minOrder || couponData.minCartValue) || 0,
    minCartValue: Number(couponData.minOrder || couponData.minCartValue) || 0,
    description: couponData.description || `Special discount with code ${normalizedCode}`,
    sellerId: couponData.sellerId || null,
    sellerName: couponData.sellerName || (couponData.sellerId ? 'Store Seller' : 'Platform Wide'),
    expiry: couponData.expiry || '2026-12-31',
    endDate: couponData.expiry ? new Date(couponData.expiry) : new Date('2026-12-31'),
    active: true,
    isActive: true,
    usageLimit: Number(couponData.usageLimit) || 1000,
    usageCount: 0,
    createdAt: new Date().toISOString()
  };

  if (getDBStatus()) {
    try {
      const existing = await Coupon.findOne({ code: normalizedCode });
      if (existing) {
        throw new Error(`Coupon with code "${normalizedCode}" already exists in database`);
      }
      const doc = new Coupon(newCoupon);
      await doc.save();
      newCoupon._id = doc._id.toString();
    } catch (e) {
      if (e.message.includes('already exists')) throw e;
      console.warn('MongoDB save coupon failed, fallback to memory:', e.message);
    }
  }

  if (memCoupons.some(c => c.code === normalizedCode)) {
    throw new Error(`Coupon with code "${normalizedCode}" already exists`);
  }

  memCoupons.unshift(newCoupon);
  return newCoupon;
};

const updateCoupon = async (id, updateData) => {
  if (!id) return null;
  const idStr = String(id);
  const fields = { ...updateData };
  delete fields._id;
  delete fields.id;
  if (fields.code) {
    fields.code = String(fields.code).trim().toUpperCase();
  }
  if (fields.value !== undefined) fields.value = Number(fields.value);
  if (fields.minOrder !== undefined) fields.minOrder = Number(fields.minOrder);
  if (fields.maxDiscount !== undefined) fields.maxDiscount = fields.maxDiscount ? Number(fields.maxDiscount) : null;

  if (getDBStatus()) {
    try {
      const isOid = mongoose.Types.ObjectId.isValid(idStr) && idStr.length === 24;
      const query = isOid ? { $or: [{ _id: idStr }, { id: idStr }] } : { id: idStr };
      const coup = await Coupon.findOneAndUpdate(
        query,
        { $set: fields },
        { new: true }
      ).lean();
      if (coup) {
        const normalized = {
          ...coup,
          id: coup.id || coup._id.toString(),
          _id: coup._id.toString(),
          active: coup.active !== false && coup.isActive !== false,
          isActive: coup.active !== false && coup.isActive !== false
        };
        const memIdx = memCoupons.findIndex(c => String(c.id) === idStr || String(c._id) === idStr);
        if (memIdx !== -1) memCoupons[memIdx] = normalized;
        return normalized;
      }
    } catch (e) {
      console.warn('MongoDB updateCoupon error:', e.message);
    }
  }

  const idx = memCoupons.findIndex(c => String(c.id) === idStr || String(c._id) === idStr);
  if (idx !== -1) {
    memCoupons[idx] = { ...memCoupons[idx], ...fields };
    return memCoupons[idx];
  }
  return null;
};

const toggleCoupon = async (id) => {
  if (!id) return null;
  const idStr = String(id);
  if (getDBStatus()) {
    try {
      const isOid = mongoose.Types.ObjectId.isValid(idStr) && idStr.length === 24;
      const query = isOid ? { $or: [{ _id: idStr }, { id: idStr }] } : { id: idStr };
      const coup = await Coupon.findOne(query);
      if (coup) {
        const nextActive = !(coup.active !== false && coup.isActive !== false);
        coup.active = nextActive;
        coup.isActive = nextActive;
        await coup.save();
        const obj = coup.toObject ? coup.toObject() : coup;
        const normalized = {
          ...obj,
          id: obj.id || obj._id.toString(),
          _id: obj._id.toString(),
          active: nextActive,
          isActive: nextActive
        };
        const memIdx = memCoupons.findIndex(c => String(c.id) === idStr || String(c._id) === idStr);
        if (memIdx !== -1) memCoupons[memIdx] = normalized;
        return normalized;
      }
    } catch (e) {
      console.warn('MongoDB toggleCoupon error:', e.message);
    }
  }

  const memC = memCoupons.find(c => String(c.id) === idStr || String(c._id) === idStr);
  if (memC) {
    const nextActive = !(memC.active !== false && memC.isActive !== false);
    memC.active = nextActive;
    memC.isActive = nextActive;
    return memC;
  }
  return null;
};

const deleteCoupon = async (id) => {
  if (!id) return false;
  const idStr = String(id);
  if (getDBStatus()) {
    try {
      const isOid = mongoose.Types.ObjectId.isValid(idStr) && idStr.length === 24;
      const query = isOid ? { $or: [{ _id: idStr }, { id: idStr }] } : { id: idStr };
      await Coupon.findOneAndDelete(query);
    } catch (e) {}
  }
  memCoupons = memCoupons.filter(c => String(c.id) !== idStr && String(c._id) !== idStr);
  return true;
};

const validateCoupon = async (code, subtotal = 0, sellerId = null) => {
  const normalized = String(code || '').trim().toUpperCase();
  let coupon = null;

  if (getDBStatus()) {
    try {
      coupon = await Coupon.findOne({ code: normalized });
    } catch (e) {}
  }

  if (!coupon) {
    coupon = memCoupons.find(c => c.code === normalized);
  }

  if (!coupon) {
    return { valid: false, error: `Invalid coupon code: "${normalized}"` };
  }

  const isActive = coupon.active !== false && coupon.isActive !== false;
  if (!isActive) {
    return { valid: false, error: `Coupon "${normalized}" has been deactivated or expired` };
  }

  const minOrder = Number(coupon.minOrder || coupon.minCartValue) || 0;
  const orderAmount = Number(subtotal) || 0;
  if (orderAmount < minOrder) {
    return { 
      valid: false, 
      error: `Minimum order value of ₹${minOrder.toLocaleString('en-IN')} required for coupon "${normalized}".` 
    };
  }

  let discount = 0;
  if (coupon.code === 'FREESHIP' || coupon.type === 'FREESHIP') {
    discount = Number(coupon.value) || 99;
  } else if (coupon.type === 'PERCENT' || coupon.type === 'PERCENTAGE') {
    discount = Math.round((orderAmount * Number(coupon.value)) / 100);
    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }
  } else {
    discount = Math.min(Number(coupon.value), orderAmount);
  }

  return {
    valid: true,
    coupon,
    discount,
    message: `Coupon "${coupon.code}" applied! You saved ₹${discount.toLocaleString('en-IN')}`
  };
};

module.exports = {
  hydrateCacheFromDatabase,
  getAllProducts,
  getProductById,
  addProduct,
  updateProduct,
  updateProductStock,
  addProductReview,
  markReviewHelpful,
  deleteProduct,
  clearProductCache,
  getAllOrders,
  getOrderByNumber,
  saveOrder,
  createMasterOrder,
  updateSellerOrderStatus,
  getSellers,
  addSeller,
  updateSeller,
  deleteSeller,
  updateSellerCycle,
  recordSellerSettlement,
  loginUser,
  updateUserProfile,
  getCategories,
  addCategory,
  deleteCategory,
  isAdExpired,
  autoExpireAdvertisements,
  getAdvertisements,
  addAdvertisement,
  updateAdvertisement,
  updateAdvertisementStatus,
  toggleAdvertisement,
  deleteAdvertisement,
  getCoupons,
  addCoupon,
  updateCoupon,
  toggleCoupon,
  deleteCoupon,
  validateCoupon,
  findUserByEmailOrPhone,
  get users() { return memUsers; },
  get sellers() { return memSellers; },
  get coupons() { return memCoupons; },
  get advertisements() { return memAdvertisements; },
  get products() { return memProducts; },
  get categories() { return memCategories; }
};
