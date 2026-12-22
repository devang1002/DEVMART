import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { ArrowRight, Sparkles, Flame, Tag, ShieldCheck, Truck, Timer } from 'lucide-react';
import { useEcom } from '../context/EcomContext';
import { isAdLive, getAdRemainingTime } from '../utils/adScheduleUtils';

export const HeroBanner = () => {
  const { setSelectedCategory, advertisements: contextAds, setActiveAdSlideIndex } = useEcom();
  const reduxAds = useSelector((state) => state.marketing?.advertisements);
  const advertisements = (reduxAds && reduxAds.length > 0) ? reduxAds : contextAds;

  const [currentSlide, setCurrentSlide] = useState(0);
  const [, setScheduleTick] = useState(0);

  // Auto-filter: Only show banners that are currently live (approved, active, not expired, start date arrived)
  const activeBanners = (advertisements || []).filter(a => isAdLive(a));

  useEffect(() => {
    // Re-check schedule every 5 seconds to auto-remove banner if its end time passes while viewing
    const scheduleInterval = setInterval(() => {
      setScheduleTick(t => t + 1);
    }, 5000);
    return () => clearInterval(scheduleInterval);
  }, []);

  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide(prev => {
        const next = (prev + 1) % activeBanners.length;
        if (setActiveAdSlideIndex) setActiveAdSlideIndex(next);
        return next;
      });
    }, 6000);
    return () => clearInterval(timer);
  }, [activeBanners.length, setActiveAdSlideIndex]);

  const handleSlideChange = (idx) => {
    setCurrentSlide(idx);
    if (setActiveAdSlideIndex) setActiveAdSlideIndex(idx);
  };

  const banner = activeBanners[currentSlide % (activeBanners.length || 1)] || activeBanners[0];

  const [slideTime, setSlideTime] = useState(() => getAdRemainingTime(banner));

  useEffect(() => {
    if (!banner) return;
    setSlideTime(getAdRemainingTime(banner));
    const timer = setInterval(() => {
      const remaining = getAdRemainingTime(banner);
      setSlideTime(remaining);
      // If banner just expired, trigger re-render to auto-remove it from storefront
      if (remaining.isExpired) {
        setScheduleTick(t => t + 1);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [banner?.id, banner?._id, banner?.endDate, banner?.endTime]);

  if (activeBanners.length === 0) return null;

  return (
    <section style={{ padding: '20px 0 10px 0' }}>
      <div className="container">
        <div className="hero-banner-card" style={{
          background: banner.gradient,
          borderRadius: '20px',
          overflow: 'hidden',
          color: '#ffffff',
          position: 'relative',
          boxShadow: '0 20px 40px -15px rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          minHeight: 'clamp(320px, 22vw, 400px)',
          padding: 'clamp(28px, 3vw, 48px)',
          transition: 'all 0.5s ease'
        }}>
          {/* Decorative Background Glows */}
          <div style={{
            position: 'absolute',
            top: '-50px',
            right: '25%',
            width: '250px',
            height: '250px',
            borderRadius: '50%',
            background: banner.accentColor,
            opacity: 0.25,
            filter: 'blur(70px)',
            pointerEvents: 'none'
          }} />

          {/* Left Text Content */}
          <div className="hero-banner-content" style={{ maxWidth: 'clamp(520px, 50vw, 760px)', zIndex: 2, display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Top Status & Live Countdown Row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: 'rgba(255, 255, 255, 0.18)',
                backdropFilter: 'blur(10px)',
                padding: '6px 14px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: '800',
                letterSpacing: '0.8px',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.25)'
              }}>
                <Flame size={14} style={{ color: banner.accentColor || '#f97316' }} />
                <span>{banner.tag}</span>
              </div>

              {banner.dealDiscountText && (
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: '#fee2e2',
                  border: '1px solid #f87171',
                  padding: '5px 12px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: '900',
                  color: '#dc2626',
                  boxShadow: '0 2px 8px rgba(220, 38, 38, 0.2)'
                }}>
                  <Sparkles size={12} style={{ color: '#ef4444' }} />
                  <span>⚡ {banner.dealDiscountText}</span>
                </div>
              )}

              {/* Dynamic Live Countdown Pill - Only shown when active schedule end date is present */}
              {banner.endDate && !slideTime.isExpired && (
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 12px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(0, 0, 0, 0.4)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  backdropFilter: 'blur(8px)',
                  fontSize: '11px',
                  fontWeight: '800',
                  color: '#ffffff'
                }}>
                  <Timer size={13} style={{ color: '#fbbf24' }} />
                  <span style={{ color: 'rgba(255,255,255,0.8)' }}>ENDS IN:</span>
                  <span style={{
                    color: '#fef08a',
                    fontFamily: 'monospace',
                    fontSize: '12px',
                    fontWeight: '900',
                    letterSpacing: '0.8px'
                  }}>
                    {slideTime.days > 0 ? `${String(slideTime.days).padStart(2, '0')}d ` : ''}
                    {String(slideTime.hours).padStart(2, '0')}h : {String(slideTime.minutes).padStart(2, '0')}m : {String(slideTime.seconds).padStart(2, '0')}s
                  </span>
                </div>
              )}
            </div>

            {/* Headline */}
            <h1 style={{
              fontSize: 'clamp(26px, 2.4vw, 38px)',
              fontWeight: '900',
              lineHeight: 1.15,
              color: '#ffffff',
              margin: '0',
              letterSpacing: '-0.5px'
            }}>
              {banner.title}
            </h1>

            {/* Subtitle */}
            <p style={{
              fontSize: '15px',
              color: 'rgba(255,255,255,0.9)',
              margin: '0',
              lineHeight: 1.5,
              maxWidth: '560px'
            }}>
              {banner.sub}
            </p>

            {/* CTA & Coupon Row */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              marginTop: '6px'
            }}>
              <button
                onClick={() => setSelectedCategory(banner.category)}
                style={{
                  backgroundColor: '#ffffff',
                  color: '#0f172a',
                  padding: '11px 22px',
                  borderRadius: '12px',
                  fontWeight: '800',
                  fontSize: '13px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 8px 16px rgba(0,0,0,0.2)',
                  cursor: 'pointer',
                  border: 'none',
                  transition: 'all 0.2s ease'
                }}
              >
                <span>{banner.cta}</span>
                <ArrowRight size={15} />
              </button>

              {banner.coupon && (
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 14px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(0,0,0,0.3)',
                  border: '1px dashed rgba(255,255,255,0.4)',
                  fontSize: '12px',
                  fontWeight: '700',
                  color: '#fef08a'
                }}>
                  <Tag size={13} />
                  <span>{banner.coupon}</span>
                </div>
              )}
            </div>

            {/* Trust Pill Bar */}
            <div style={{ display: 'flex', gap: '18px', fontSize: '11px', color: 'rgba(255,255,255,0.8)', marginTop: '4px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Truck size={13} style={{ color: '#38bdf8' }} /> Free Express Delivery
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <ShieldCheck size={13} style={{ color: '#4ade80' }} /> 7-Day Easy Returns
              </span>
            </div>
          </div>

          {/* Right Product Image Showcase */}
          <div className="hero-banner-image-container" style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            paddingRight: '12px'
          }}>
            <div className="hero-banner-image-box" style={{
              width: 'clamp(280px, 22vw, 380px)',
              height: 'clamp(200px, 16vw, 280px)',
              borderRadius: '16px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
              border: '3px solid rgba(255,255,255,0.2)'
            }}>
              <img
                src={banner.image}
                alt={banner.title}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transition: 'transform 0.5s ease'
                }}
              />
            </div>
          </div>

          {/* Slide Indicator Dots */}
          <div style={{
            position: 'absolute',
            bottom: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: '8px',
            zIndex: 3
          }}>
            {activeBanners.map((_, i) => (
              <button
                key={i}
                onClick={() => handleSlideChange(i)}
                style={{
                  width: i === currentSlide ? '24px' : '8px',
                  height: '8px',
                  borderRadius: '4px',
                  backgroundColor: i === currentSlide ? '#ffffff' : 'rgba(255,255,255,0.3)',
                  transition: 'all 0.3s ease'
                }}
              />
            ))}
          </div>

        </div>
      </div>
    </section>
  );
};
