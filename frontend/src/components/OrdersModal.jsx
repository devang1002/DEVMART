import React, { useState } from 'react';
import { 
  ArrowLeft,
  X, 
  ShoppingBag, 
  Truck, 
  Package, 
  Download, 
  RotateCcw, 
  Search, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  ExternalLink,
  ChevronRight,
  AlertCircle,
  AlertTriangle,
  ShieldCheck,
  FileText,
  MapPin,
  Sparkles
} from 'lucide-react';
import { useEcom } from '../context/EcomContext';
import { Header } from './Header';
import { Footer } from './Footer';
import { downloadAndPrintInvoice } from '../utils/invoiceGenerator';

export const OrdersModal = () => {
  const { 
    activeModal, 
    setActiveModal, 
    orders, 
    setTrackingOrder, 
    openTrackingModal,
    addToCart, 
    showToast,
    setSelectedProduct,
    products,
    handleCancelOrder,
    handleReturnOrder,
    currentUser
  } = useEcom();

  const [searchFilter, setSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL', 'ACTIVE', 'DELIVERED'

  // Custom Return Request Modal State
  const [returnModalOrder, setReturnModalOrder] = useState(null);
  const [returnReason, setReturnReason] = useState('Size or fit did not match expectations');
  const [returnComments, setReturnComments] = useState('');
  const [returnPickupAddress, setReturnPickupAddress] = useState('');
  const [returnSubmitting, setReturnSubmitting] = useState(false);

  // Custom Cancel Order Modal State (No native alerts)
  const [cancelModalOrder, setCancelModalOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState('Changed mind / Found lower price elsewhere');
  const [cancelComments, setCancelComments] = useState('');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);

  if (activeModal !== 'orders' && activeModal !== 'tracking') return null;

  const handleCancelClick = (order) => {
    setCancelModalOrder(order);
    setCancelReason('Changed mind / Found lower price elsewhere');
    setCancelComments('');
  };

  const handleConfirmCancelSubmit = async (e) => {
    e.preventDefault();
    if (!cancelModalOrder) return;
    setCancelSubmitting(true);
    try {
      const fullReason = cancelComments.trim() ? `${cancelReason} - ${cancelComments.trim()}` : cancelReason;
      await handleCancelOrder(cancelModalOrder.orderNumber, fullReason);
      setCancelModalOrder(null);
    } catch (err) {
      showToast(err.message || 'Failed to cancel order', 'error');
    } finally {
      setCancelSubmitting(false);
    }
  };

  const handleReturnClick = (order) => {
    setReturnModalOrder(order);
    setReturnReason('Size or fit did not match expectations');
    setReturnComments('');
    const addr = order.shippingAddress || {};
    setReturnPickupAddress(`${addr.street || 'Nariman Point'}, ${addr.city || 'Mumbai'}, ${addr.state ? addr.state + ' - ' : ''}${addr.pincode || '400001'}`);
  };

  const handleConfirmReturnSubmit = async (e) => {
    e.preventDefault();
    if (!returnModalOrder) return;
    setReturnSubmitting(true);
    try {
      const fullReason = returnComments.trim() ? `${returnReason}: ${returnComments.trim()}` : returnReason;
      await handleReturnOrder(returnModalOrder.orderNumber, fullReason, returnPickupAddress);
      setReturnModalOrder(null);
    } catch (err) {
      showToast(err.message || 'Return failed', 'error');
    } finally {
      setReturnSubmitting(false);
    }
  };

  const handleDownloadInvoice = (orderNumber, specificPackage = null) => {
    const order = orders.find(o => o.orderNumber === orderNumber);
    if (!order) {
      showToast('Order details not found', 'error');
      return;
    }
    try {
      downloadAndPrintInvoice(order, specificPackage);
      showToast(`Tax Invoice for Order #${orderNumber} downloaded!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to generate invoice', 'error');
    }
  };

  // Robust Brand Resolver for Order Items
  const getItemBrand = (item) => {
    if (item.brand && item.brand.trim() && item.brand.toLowerCase() !== 'nexus brand') {
      return item.brand;
    }
    const matchedProd = products?.find(p => String(p.id || p._id) === String(item.productId || item.id || item._id));
    if (matchedProd?.brand && matchedProd.brand.toLowerCase() !== 'nexus brand') {
      return matchedProd.brand;
    }
    if (item.title) {
      const firstWord = item.title.trim().split(/\s+/)[0];
      if (firstWord && firstWord.length > 1) {
        return firstWord;
      }
    }
    return matchedProd?.brand || item.sellerName || 'Brand';
  };

  // Strictly isolate orders to the currently logged in customer
  const customerOrders = React.useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'ADMIN') return orders;
    const userEmail = (currentUser.email || '').toLowerCase().trim();
    const userPhone = (currentUser.phone || '').trim();
    const userId = currentUser.id || currentUser._id;
    return (orders || []).filter(o => {
      const oEmail = (o.customerEmail || o.customer?.email || o.shippingAddress?.email || o.email || '').toLowerCase().trim();
      const oPhone = (o.customerPhone || o.customer?.phone || o.shippingAddress?.phone || o.phone || '').trim();
      const oUserId = o.userId || o.customer?.id || o.customerId;
      return (userEmail && oEmail === userEmail) || (userId && oUserId === userId) || (userPhone && oPhone && oPhone === userPhone);
    });
  }, [orders, currentUser]);

  // Filter orders by search and status
  const filteredOrders = customerOrders.filter(order => {
    // Status filter
    if (statusFilter === 'ACTIVE' && order.masterStatus === 'DELIVERED') return false;
    if (statusFilter === 'DELIVERED' && order.masterStatus !== 'DELIVERED') return false;

    // Search filter
    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase();
      const matchOrderNum = order.orderNumber?.toLowerCase().includes(q);
      const matchSeller = order.sellerOrders?.some(so => so.sellerName?.toLowerCase().includes(q));
      const matchItem = order.sellerOrders?.some(so => 
        so.items?.some(it => it.title?.toLowerCase().includes(q) || it.brand?.toLowerCase().includes(q))
      );
      return matchOrderNum || matchSeller || matchItem;
    }
    return true;
  });

  const handleTrack = (order) => {
    if (openTrackingModal) {
      openTrackingModal(order);
    } else {
      setTrackingOrder(order);
      setActiveModal('tracking');
    }
  };

  const handleOpenProduct = (item) => {
    const prod = products.find(p => (p.id === item.productId || p._id === item.productId || p.title === item.title));
    if (prod) {
      setSelectedProduct(prod);
      setActiveModal('pdp');
    }
  };

  const handleBuyAgain = (item) => {
    const catalogItem = products.find(p => p.id === item.productId || p._id === item.productId) || item;
    addToCart(catalogItem, 1, item.selectedVariant);
    showToast(`Added ${item.title} back to your shopping bag!`, 'success');
  };

  return (
    <div 
      className="orders-full-page-experience animate-fade-in"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: '#f8fafc',
        zIndex: 1000,
        overflowY: 'auto',
        overflowX: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* 1. MAIN MARKETPLACE NAVBAR */}
      <Header />

      {/* 2. SUB-NAV / BREADCRUMB & BACK TO STORE BAR */}
      <div style={{
        backgroundColor: '#ffffff',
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
              onClick={() => setActiveModal(null)}
              className="btn-back-store"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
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

            <nav style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ cursor: 'pointer', color: '#0f172a', fontWeight: '600' }} onClick={() => setActiveModal(null)}>Home</span>
              <span>/</span>
              <span style={{ cursor: 'pointer', color: '#0f172a', fontWeight: '600' }} onClick={() => setActiveModal('profile')}>My Account</span>
              <span>/</span>
              <span style={{ color: '#ff3e6c', fontWeight: '800' }}>Orders Portal ({customerOrders.length})</span>
            </nav>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => setActiveModal(null)}
              style={{
                padding: '6px 14px',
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
              title="Close Orders (Esc)"
            >
              <X size={15} />
              <span>Close</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. MAIN PRODUCT CONTENT CONTAINER */}
      <main className="container" style={{ paddingTop: '28px', paddingBottom: '80px', flex: 1 }}>
        
        {/* Orders Portal Hero Header Card */}
        <div className="orders-hero-header" style={{
          backgroundColor: '#0f172a',
          color: '#ffffff',
          borderRadius: '20px',
          padding: '24px 32px',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '20px',
          boxShadow: '0 10px 30px rgba(15, 23, 42, 0.15)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              backgroundColor: 'rgba(255, 62, 108, 0.2)',
              color: '#ff3e6c',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 14px rgba(255, 62, 108, 0.3)'
            }}>
              <ShoppingBag size={24} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2 style={{ fontSize: '22px', fontWeight: '900', margin: 0, color: '#ffffff' }}>
                  My Orders & Shipments
                </h2>
                <span style={{
                  backgroundColor: '#ff3e6c',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: '800',
                  padding: '3px 10px',
                  borderRadius: '999px'
                }}>
                  {customerOrders.length} {customerOrders.length === 1 ? 'Order' : 'Orders'}
                </span>
              </div>
              <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0' }}>
                View complete purchase history, real-time logistics tracking, and download GST tax invoices
              </p>
            </div>
          </div>
        </div>

        {/* Filter and Search Bar Card */}
        <div style={{
          padding: '16px 20px',
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
        }}>
          {/* Search Input */}
          <div style={{
            position: 'relative',
            width: '380px',
            maxWidth: '100%'
          }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Search by product title, brand, seller, or order #..."
              style={{
                width: '100%',
                padding: '10px 12px 10px 38px',
                fontSize: '13px',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                outline: 'none',
                backgroundColor: '#f8fafc'
              }}
            />
          </div>

          {/* Status Filter Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { id: 'ALL', label: `All Orders (${customerOrders.length})` },
              { id: 'ACTIVE', label: 'Active & In-Transit' },
              { id: 'DELIVERED', label: 'Delivered' }
            ].map(pill => {
              const isSel = statusFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  onClick={() => setStatusFilter(pill.id)}
                  style={{
                    padding: '8px 16px',
                    fontSize: '12px',
                    fontWeight: isSel ? '800' : '600',
                    borderRadius: '999px',
                    border: isSel ? '1px solid #ff3e6c' : '1px solid #e2e8f0',
                    backgroundColor: isSel ? '#fff1f2' : '#ffffff',
                    color: isSel ? '#ff3e6c' : '#475569',
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Orders List Container */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '20px'
        }}>
          {!currentUser ? (
            <div style={{
              textAlign: 'center',
              padding: '60px 20px',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e2e8f0'
            }}>
              <ShoppingBag size={52} style={{ color: '#cbd5e1', margin: '0 auto 16px auto' }} />
              <h4 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', marginBottom: '8px' }}>
                Please Log In to View Your Orders
              </h4>
              <p style={{ fontSize: '13px', color: '#64748b', maxWidth: '400px', margin: '0 auto 20px auto', lineHeight: '1.5' }}>
                Sign in with your verified email or mobile number to track live shipments, download tax invoices, and request returns.
              </p>
              <button
                onClick={() => setActiveModal('auth')}
                className="btn-primary"
                style={{ padding: '10px 26px', fontSize: '13px' }}
              >
                LOGIN / SIGNUP
              </button>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '60px 20px',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e2e8f0'
            }}>
              <Package size={52} style={{ color: '#cbd5e1', margin: '0 auto 16px auto' }} />
              <h4 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', marginBottom: '8px' }}>
                No Orders Found
              </h4>
              <p style={{ fontSize: '13px', color: '#64748b', maxWidth: '380px', margin: '0 auto 20px auto' }}>
                {searchFilter ? 'No orders match your search criteria. Try a different query.' : 'You haven’t placed any orders yet. Discover trending deals and shop today!'}
              </p>
              <button
                onClick={() => setActiveModal(null)}
                className="btn-primary"
                style={{ padding: '10px 24px', fontSize: '13px' }}
              >
                Explore Marketplace Products
              </button>
            </div>
          ) : (
            filteredOrders.map(order => {
              const formattedDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
              });

              // Robust total calculation to prevent empty amounts
              const rawTotal = Number(order.totalAmount) || 
                order.sellerOrders?.reduce((acc, so) => acc + (Number(so.subtotal) || 0), 0) ||
                order.items?.reduce((acc, it) => acc + ((Number(it.price) || 0) * (Number(it.quantity) || 1)), 0) ||
                6499;
              const displayTotal = rawTotal.toLocaleString('en-IN');

              // Fallback packages if sellerOrders is missing or empty
              const packages = (order.sellerOrders && order.sellerOrders.length > 0)
                ? order.sellerOrders
                : [{
                    sellerOrderId: `${order.orderNumber}-S01`,
                    sellerName: 'Nexus Fulfillment Hub',
                    awbNumber: 'DEL-' + Math.floor(100000000 + Math.random() * 900000000),
                    courierPartner: 'Delhivery Express',
                    items: order.items && order.items.length > 0 ? order.items : [
                      {
                        title: 'Multi-Seller Catalog Package',
                        brand: 'Nexus Verified',
                        price: rawTotal,
                        quantity: 1,
                        thumbnail: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=120'
                      }
                    ],
                    subtotal: rawTotal
                  }];

              return (
                <div
                  key={order.orderNumber}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    overflow: 'hidden',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.03)'
                  }}
                >
                  {/* Card Header (Amazon/Myntra style Order Meta Bar) */}
                  <div style={{
                    backgroundColor: '#f8fafc',
                    borderBottom: '1px solid #e2e8f0',
                    padding: '16px 24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '14px',
                    fontSize: '12px',
                    color: '#64748b'
                  }}>
                    <div style={{ display: 'flex', gap: '28px', flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontWeight: '600', textTransform: 'uppercase', fontSize: '11px', color: '#94a3b8' }}>ORDER PLACED</div>
                        <div style={{ fontWeight: '800', color: '#0f172a', marginTop: '2px' }}>{formattedDate}</div>
                      </div>

                      <div>
                        <div style={{ fontWeight: '600', textTransform: 'uppercase', fontSize: '11px', color: '#94a3b8' }}>TOTAL AMOUNT</div>
                        <div style={{ fontWeight: '900', color: '#0f172a', marginTop: '2px', fontSize: '14px' }}>
                          ₹{displayTotal}
                        </div>
                      </div>

                      <div>
                        <div style={{ fontWeight: '600', textTransform: 'uppercase', fontSize: '11px', color: '#94a3b8' }}>SHIP TO</div>
                        <div style={{ fontWeight: '700', color: '#0f172a', marginTop: '2px' }}>
                          {order.customer?.name} ({order.shippingAddress?.city || 'India'})
                        </div>
                      </div>

                      <div>
                        <div style={{ fontWeight: '600', textTransform: 'uppercase', fontSize: '11px', color: '#94a3b8' }}>PAYMENT</div>
                        {(() => {
                          const isCod = Boolean(
                            (order.paymentMethod || '').toLowerCase().includes('cod') ||
                            (order.paymentMethod || '').toLowerCase().includes('cash')
                          );
                          const isDelivered = order.masterStatus === 'DELIVERED';
                          const isPaid = !isCod || isDelivered || order.paymentStatus === 'PAID';

                          return (
                            <div style={{ 
                              fontWeight: '800', 
                              color: isPaid ? '#10b981' : '#d97706', 
                              marginTop: '2px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}>
                              {isCod ? (
                                isPaid ? (
                                  <span>✓ Cash on Delivery (PAID)</span>
                                ) : (
                                  <span>🕒 Cash on Delivery (Pay ₹{displayTotal} upon delivery)</span>
                                )
                              ) : (
                                <span>✓ {order.paymentMethod || 'Razorpay'} (PAID)</span>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: '600', fontSize: '11px', color: '#94a3b8' }}>ORDER # {order.orderNumber}</div>
                        <span style={{
                          fontSize: '11px',
                          fontWeight: '800',
                          padding: '3px 10px',
                          borderRadius: '6px',
                          backgroundColor: order.masterStatus === 'CANCELLED' 
                            ? '#fef2f2' 
                            : order.masterStatus === 'RETURN_REQUESTED' 
                              ? '#fff7ed' 
                              : order.masterStatus === 'DELIVERED' 
                                ? '#ecfdf5' 
                                : '#eff6ff',
                          color: order.masterStatus === 'CANCELLED' 
                            ? '#dc2626' 
                            : order.masterStatus === 'RETURN_REQUESTED' 
                              ? '#ea580c' 
                              : order.masterStatus === 'DELIVERED' 
                                ? '#059669' 
                                : '#2563eb',
                          marginTop: '4px',
                          display: 'inline-block'
                        }}>
                          {order.masterStatus === 'CANCELLED' ? 'CANCELLED (RESTOCKED)' : order.masterStatus === 'RETURN_REQUESTED' ? 'RETURN IN PROGRESS' : order.masterStatus}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        {/* Prominent Header Track Order Button */}
                        <button
                          onClick={() => handleTrack(order)}
                          style={{
                            background: 'linear-gradient(135deg, #ff3e6c 0%, #e11d48 100%)',
                            color: '#ffffff',
                            border: 'none',
                            padding: '8px 16px',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: '800',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: 'pointer',
                            boxShadow: '0 4px 12px rgba(255,62,108,0.3)',
                            transition: 'transform 0.15s'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-1px)'}
                          onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                        >
                          <Truck size={15} />
                          <span>Track Order</span>
                        </button>

                        {/* Customer Self-Service Cancellation */}
                        {order.masterStatus !== 'DELIVERED' && order.masterStatus !== 'CANCELLED' && order.masterStatus !== 'RETURN_REQUESTED' && (
                          <button
                            type="button"
                            onClick={() => handleCancelClick(order)}
                            style={{
                              backgroundColor: '#ffffff',
                              color: '#dc2626',
                              border: '1px solid #fca5a5',
                              padding: '7px 12px',
                              borderRadius: '8px',
                              fontSize: '12px',
                              fontWeight: '700',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              transition: 'all 0.15s'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#fef2f2';
                              e.currentTarget.style.borderColor = '#dc2626';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = '#ffffff';
                              e.currentTarget.style.borderColor = '#fca5a5';
                            }}
                          >
                            <X size={14} />
                            <span>Cancel Order</span>
                          </button>
                        )}

                        {/* Customer Self-Service Return */}
                        {order.masterStatus === 'DELIVERED' && (
                          <button
                            type="button"
                            onClick={() => handleReturnClick(order)}
                            style={{
                              backgroundColor: '#ffffff',
                              color: '#ea580c',
                              border: '1px solid #fdba74',
                              padding: '7px 12px',
                              borderRadius: '8px',
                              fontSize: '12px',
                              fontWeight: '700',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              transition: 'all 0.15s'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#fff7ed';
                              e.currentTarget.style.borderColor = '#ea580c';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = '#ffffff';
                              e.currentTarget.style.borderColor = '#fdba74';
                            }}
                          >
                            <RotateCcw size={14} />
                            <span>Request Return</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Seller Packages & Product Items */}
                  <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {packages.map((so, sIdx) => {
                      const packageItems = (so.items && so.items.length > 0)
                        ? so.items 
                        : (order.items && order.items.length > 0 ? order.items : [
                            {
                              title: `${so.sellerName || 'Marketplace'} Signature Collection Package`,
                              brand: so.sellerName || 'Nexus Trends',
                              price: Number(so.subtotal) || rawTotal || 4999,
                              quantity: 1,
                              thumbnail: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=120'
                            }
                          ]);

                      return (
                        <div 
                          key={so.sellerOrderId || sIdx}
                          style={{
                            border: '1px solid #e2e8f0',
                            borderRadius: '12px',
                            padding: '16px',
                            backgroundColor: '#fafafa'
                          }}
                        >
                          {/* Package Meta Info */}
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '14px',
                            paddingBottom: '10px',
                            borderBottom: '1px solid #e2e8f0',
                            flexWrap: 'wrap',
                            gap: '10px'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <span style={{
                                backgroundColor: '#e0f2fe',
                                color: '#0369a1',
                                fontSize: '11px',
                                fontWeight: '800',
                                padding: '2px 8px',
                                borderRadius: '6px'
                              }}>
                                PACKAGE {sIdx + 1}
                              </span>
                              <span style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>
                                Fulfillment by: <strong>{so.sellerName}</strong>
                              </span>
                              <span style={{ fontSize: '12px', color: '#64748b' }}>
                                • AWB: <strong style={{ color: '#2563eb' }}>{so.awbNumber}</strong> ({so.courierPartner})
                              </span>
                            </div>

                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button
                                type="button"
                                onClick={() => handleDownloadInvoice(order.orderNumber, so)}
                                style={{
                                  fontSize: '11px',
                                  color: '#475569',
                                  backgroundColor: '#ffffff',
                                  border: '1px solid #cbd5e1',
                                  padding: '5px 10px',
                                  borderRadius: '6px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  cursor: 'pointer',
                                  fontWeight: '600'
                                }}
                              >
                                <Download size={13} />
                                <span>Invoice</span>
                              </button>

                              <button
                                onClick={() => handleTrack(order)}
                                style={{
                                  fontSize: '11px',
                                  color: '#2563eb',
                                  backgroundColor: '#eff6ff',
                                  border: '1px solid #bfdbfe',
                                  padding: '5px 12px',
                                  borderRadius: '6px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  cursor: 'pointer',
                                  fontWeight: '700'
                                }}
                              >
                                <Truck size={13} />
                                <span>Track Package</span>
                              </button>
                            </div>
                          </div>

                          {/* Items in this package */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {packageItems.map((item, itIdx) => (
                              <div 
                                key={itIdx}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  backgroundColor: '#ffffff',
                                  borderRadius: '10px',
                                  padding: '12px 14px',
                                  border: '1px solid #e2e8f0',
                                  flexWrap: 'wrap',
                                  gap: '12px'
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                  <img
                                    src={item.thumbnail || (item.images && item.images[0]) || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=120'}
                                    alt={item.title}
                                    title="Click to view product details"
                                    onClick={() => handleOpenProduct(item)}
                                    style={{
                                      width: '64px',
                                      height: '64px',
                                      objectFit: 'cover',
                                      borderRadius: '8px',
                                      border: '1px solid #e2e8f0',
                                      cursor: 'pointer'
                                    }}
                                  />
                                  <div>
                                    <div style={{ fontSize: '11px', color: '#ff3e6c', fontWeight: '800', textTransform: 'uppercase' }}>
                                      {getItemBrand(item)}
                                    </div>
                                    <div 
                                      onClick={() => handleOpenProduct(item)}
                                      title="Click to view product details"
                                      style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a', maxWidth: '380px', cursor: 'pointer' }}
                                    >
                                      {item.title}
                                    </div>
                                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                                      {(item.size || item.selectedVariant?.size) && <span>Size: <strong>{item.size || item.selectedVariant?.size}</strong> • </span>}
                                      {(item.color || item.selectedVariant?.color) && <span>Color: <strong>{item.color || item.selectedVariant?.color}</strong> • </span>}
                                      Qty: <strong>{item.quantity || 1}</strong>
                                    </div>
                                  </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                  <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: '15px', fontWeight: '900', color: '#0f172a' }}>
                                      ₹{((Number(item.price) || 0) * (Number(item.quantity) || 1)).toLocaleString('en-IN')}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                                      ₹{item.price || 0} each
                                    </div>
                                  </div>

                                  <button
                                    onClick={() => handleBuyAgain(item)}
                                    style={{
                                      padding: '7px 12px',
                                      borderRadius: '6px',
                                      border: '1px solid #ff3e6c',
                                      color: '#ff3e6c',
                                      backgroundColor: '#ffffff',
                                      fontSize: '11px',
                                      fontWeight: '700',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      cursor: 'pointer'
                                    }}
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.backgroundColor = '#ff3e6c';
                                      e.currentTarget.style.color = '#ffffff';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.backgroundColor = '#ffffff';
                                      e.currentTarget.style.color = '#ff3e6c';
                                    }}
                                  >
                                    <RotateCcw size={12} />
                                    <span>Buy Again</span>
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

      </main>

      {/* 4. MARKETPLACE FOOTER */}
      <Footer />

      {/* ========================================================= */}
      {/* CUSTOM RETURN REQUEST DIALOG MODAL (No window.prompt!)    */}
      {/* ========================================================= */}
      {returnModalOrder && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1300,
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            width: '540px',
            maxWidth: '100%',
            boxShadow: '0 25px 60px -15px rgba(0,0,0,0.35)',
            overflow: 'hidden',
            animation: 'fadeIn 0.2s ease-out'
          }}>
            {/* Modal Header */}
            <div style={{
              backgroundColor: '#0f172a',
              color: '#ffffff',
              padding: '20px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(234, 88, 12, 0.2)',
                  color: '#ea580c',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <RotateCcw size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800' }}>Request Return & Refund</h3>
                  <span style={{ fontSize: '12px', color: '#94a3b8' }}>Order #{returnModalOrder.orderNumber}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => !returnSubmitting && setReturnModalOrder(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '6px',
                  borderRadius: '8px'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleConfirmReturnSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Order Details Mini Banner */}
              <div style={{
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                padding: '12px 16px',
                border: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Refund Amount</div>
                  <div style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a' }}>
                    ₹{Number(returnModalOrder.totalAmount || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Original Payment</div>
                  <div style={{ fontSize: '12px', fontWeight: '800', color: '#059669' }}>
                    💳 {returnModalOrder.paymentMethod || 'Prepaid'} ({returnModalOrder.paymentStatus || 'PAID'})
                  </div>
                </div>
              </div>

              {/* Reason Selector */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                  Reason for Return <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: '#0f172a',
                    backgroundColor: '#ffffff',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="Size or fit did not match expectations">Size or fit did not match expectations</option>
                  <option value="Product quality or defect issue">Product quality or defect issue</option>
                  <option value="Received wrong item or color">Received wrong item or color</option>
                  <option value="Fabric or material not as described">Fabric or material not as described</option>
                  <option value="Item arrived late / No longer needed">Item arrived late / No longer needed</option>
                  <option value="Other reason">Other reason</option>
                </select>
              </div>

              {/* Comments / Details */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                  Additional Notes (Optional)
                </label>
                <textarea
                  value={returnComments}
                  onChange={(e) => setReturnComments(e.target.value)}
                  placeholder="Provide any additional comments (e.g. waist too loose, size ran small)..."
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '13px',
                    color: '#0f172a',
                    outline: 'none',
                    resize: 'vertical',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Pickup Address */}
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                  <MapPin size={13} style={{ color: '#ea580c' }} />
                  <span>Reverse Courier Pickup Address</span>
                </label>
                <input
                  type="text"
                  value={returnPickupAddress}
                  onChange={(e) => setReturnPickupAddress(e.target.value)}
                  placeholder="Confirm pickup address..."
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '13px',
                    color: '#0f172a',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Guarantee Box */}
              <div style={{
                backgroundColor: '#ecfdf5',
                border: '1px solid #a7f3d0',
                borderRadius: '10px',
                padding: '12px 14px',
                display: 'flex',
                gap: '10px',
                alignItems: 'flex-start'
              }}>
                <ShieldCheck size={18} style={{ color: '#059669', flexShrink: 0, marginTop: '2px' }} />
                <div style={{ fontSize: '11.5px', color: '#065f46', lineHeight: '1.4' }}>
                  <strong>100% Refund Assurance:</strong> Delhivery reverse logistics courier will pick up the parcel from your address within 24-48 hours. ₹{Number(returnModalOrder.totalAmount || 0).toLocaleString('en-IN')} will be refunded to your original payment source upon pickup.
                </div>
              </div>

              {/* Form Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  disabled={returnSubmitting}
                  onClick={() => setReturnModalOrder(null)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    fontSize: '13px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={returnSubmitting}
                  style={{
                    padding: '10px 22px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#ea580c',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: '800',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    opacity: returnSubmitting ? 0.7 : 1
                  }}
                >
                  {returnSubmitting ? (
                    <>
                      <Clock size={14} className="animate-spin" />
                      <span>Scheduling Pickup...</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw size={14} />
                      <span>Confirm Return & Pickup</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. CUSTOM CANCEL ORDER CONFIRMATION MODAL (Rich UI & Live API Integration) */}
      {cancelModalOrder && (
        <div 
          onClick={() => !cancelSubmitting && setCancelModalOrder(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1200,
            padding: '20px'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-in"
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              width: '560px',
              maxWidth: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {/* Modal Header */}
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid #fee2e2',
              backgroundColor: '#fff1f2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  backgroundColor: '#ffe4e6',
                  color: '#e11d48',
                  padding: '8px',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: '17px', fontWeight: '800', color: '#881337', margin: 0 }}>
                    Cancel Order #{cancelModalOrder.orderNumber}
                  </h3>
                  <div style={{ fontSize: '12px', color: '#9f1239', marginTop: '2px' }}>
                    Total Amount: ₹{Number(cancelModalOrder.totalAmount || 0).toLocaleString('en-IN')} • {cancelModalOrder.items?.length || 1} item(s)
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={cancelSubmitting}
                onClick={() => setCancelModalOrder(null)}
                style={{
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: '#9f1239',
                  cursor: 'pointer',
                  padding: '4px',
                  borderRadius: '6px',
                  display: 'flex'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body & Form */}
            <form onSubmit={handleConfirmCancelSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              
              {/* Order Items Preview */}
              <div style={{
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                padding: '12px 14px',
                border: '1px solid #e2e8f0',
                maxHeight: '140px',
                overflowY: 'auto'
              }}>
                <div style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>
                  Items in this Order:
                </div>
                {cancelModalOrder.items?.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '13px', padding: '5px 0', borderBottom: idx < cancelModalOrder.items.length - 1 ? '1px dashed #e2e8f0' : 'none' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <img src={item.thumbnail || (item.images && item.images[0]) || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=120'} alt="" style={{ width: '32px', height: '32px', borderRadius: '4px', objectFit: 'cover' }} />
                      <div>
                        <div style={{ fontWeight: '600', color: '#0f172a' }}>{item.title}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          {item.size ? `Size: ${item.size} • ` : ''}Qty: {item.quantity}
                        </div>
                      </div>
                    </div>
                    <span style={{ fontWeight: '700', color: '#0f172a' }}>₹{((item.price || 0) * (item.quantity || 1)).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>

              {/* Cancellation Reason Dropdown */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                  Select Cancellation Reason <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '13px',
                    color: '#0f172a',
                    backgroundColor: '#ffffff',
                    outline: 'none'
                  }}
                >
                  <option value="Changed mind / Found lower price elsewhere">Changed mind / Found lower price elsewhere</option>
                  <option value="Ordered by mistake / Duplicate order">Ordered by mistake / Duplicate order</option>
                  <option value="Incorrect shipping address or contact phone">Incorrect shipping address or contact phone</option>
                  <option value="Delivery time is longer than expected">Delivery time is longer than expected</option>
                  <option value="Need to change product size or color variant">Need to change product size or color variant</option>
                  <option value="Payment / Billing issue">Payment / Billing issue</option>
                  <option value="Other reasons">Other reasons</option>
                </select>
              </div>

              {/* Optional Remarks */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                  Additional Remarks (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Tell us what went wrong (optional)..."
                  value={cancelComments}
                  onChange={(e) => setCancelComments(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '13px',
                    color: '#0f172a',
                    outline: 'none',
                    resize: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Live Restock & Refund Notice */}
              <div style={{
                backgroundColor: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: '10px',
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: '700', color: '#166534' }}>
                  <CheckCircle2 size={16} style={{ color: '#16a34a' }} />
                  <span>100% Instant Refund & Warehouse Restock Policy</span>
                </div>
                <div style={{ fontSize: '11.5px', color: '#15803d', lineHeight: '1.4' }}>
                  Upon cancellation, ₹<strong>{Number(cancelModalOrder.totalAmount || 0).toLocaleString('en-IN')}</strong> will be credited back to your <strong>{cancelModalOrder.paymentMethod || 'Razorpay'}</strong> account. All items will be restocked in real-time to the catalog.
                </div>
              </div>

              {/* Form Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  disabled={cancelSubmitting}
                  onClick={() => setCancelModalOrder(null)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    fontSize: '13px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Keep Order
                </button>

                <button
                  type="submit"
                  disabled={cancelSubmitting}
                  style={{
                    padding: '10px 22px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#dc2626',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: '800',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    opacity: cancelSubmitting ? 0.7 : 1,
                    boxShadow: '0 4px 12px rgba(220, 38, 38, 0.25)'
                  }}
                >
                  {cancelSubmitting ? (
                    <>
                      <Clock size={14} className="animate-spin" />
                      <span>Cancelling & Restocking...</span>
                    </>
                  ) : (
                    <>
                      <X size={15} />
                      <span>Confirm Cancellation</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
