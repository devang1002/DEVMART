import React, { useState, useRef } from 'react';
import { Image, Star, Trash2, Plus, CheckCircle2, Upload, Link } from 'lucide-react';

export const ProductImageManager = ({
  images = [],
  primaryIndex = 0,
  onChangeImages,
  onChangePrimaryIndex,
  category = 'fashion'
}) => {
  const [inputUrl, setInputUrl] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState('upload'); // 'upload' | 'url'
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  // Convert local file to base64 data URL
  const processFiles = (files) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError('');
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
    const promises = Array.from(files).map(file => {
      if (!validTypes.includes(file.type)) {
        return Promise.reject(`"${file.name}" is not a valid image type.`);
      }
      if (file.size > 10 * 1024 * 1024) {
        return Promise.reject(`"${file.name}" is too large (max 10 MB).`);
      }
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = () => reject(`Failed to read "${file.name}"`);
        reader.readAsDataURL(file);
      });
    });

    Promise.allSettled(promises).then(results => {
      const successful = results
        .filter(r => r.status === 'fulfilled')
        .map(r => r.value)
        .filter(dataUrl => !images.includes(dataUrl));

      const failed = results
        .filter(r => r.status === 'rejected')
        .map(r => r.reason);

      if (successful.length > 0) {
        onChangeImages([...images, ...successful]);
      }
      if (failed.length > 0) {
        setError(failed.join(', '));
      }
      setUploading(false);
    });
  };

  const handleFileChange = (e) => {
    processFiles(e.target.files);
    e.target.value = ''; // reset input so same file can be re-selected
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    processFiles(e.dataTransfer.files);
  };

  const handleAddUrl = () => {
    setError('');
    const trimmed = inputUrl.trim();
    if (!trimmed) { setError('Please enter a valid image URL'); return; }
    if (!/^https?:\/\//i.test(trimmed)) { setError('URL must start with http:// or https://'); return; }
    if (images.includes(trimmed)) { setError('This image URL is already in the gallery'); return; }
    onChangeImages([...images, trimmed]);
    setInputUrl('');
  };

  const handleRemove = (idxToRemove) => {
    const updated = images.filter((_, idx) => idx !== idxToRemove);
    onChangeImages(updated);
    if (updated.length === 0) {
      onChangePrimaryIndex(0);
    } else if (primaryIndex === idxToRemove) {
      onChangePrimaryIndex(0);
    } else if (primaryIndex > idxToRemove) {
      onChangePrimaryIndex(primaryIndex - 1);
    }
  };

  const handleSelectPrimary = (idx) => { onChangePrimaryIndex(idx); setError(''); };

  const tabStyle = (active) => ({
    flex: 1,
    padding: '8px 12px',
    fontSize: '12px',
    fontWeight: '700',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    backgroundColor: active ? '#0f172a' : 'transparent',
    color: active ? '#ffffff' : '#64748b',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '5px',
    transition: 'all 0.15s ease'
  });

  return (
    <div style={{
      backgroundColor: '#f8fafc',
      border: '1px solid #e2e8f0',
      borderRadius: '12px',
      padding: '16px',
      marginBottom: '16px'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Image size={16} style={{ color: '#2563eb' }} />
          <label style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
            Product Images & Gallery ({images.length} added)
          </label>
        </div>
        <span style={{ fontSize: '11px', color: '#059669', fontWeight: '700', backgroundColor: '#ecfdf5', padding: '3px 8px', borderRadius: '4px' }}>
          ★ Primary Image Shows First
        </span>
      </div>

      <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '14px', lineHeight: '1.4' }}>
        Upload from your device or paste an image URL. Click <strong>"Set as Primary"</strong> to choose the main cover photo.
      </p>

      {/* Tab switcher */}
      <div style={{
        display: 'flex',
        gap: '4px',
        backgroundColor: '#e2e8f0',
        borderRadius: '10px',
        padding: '4px',
        marginBottom: '14px'
      }}>
        <button type="button" style={tabStyle(tab === 'upload')} onClick={() => { setTab('upload'); setError(''); }}>
          <Upload size={13} /> Upload from Device
        </button>
        <button type="button" style={tabStyle(tab === 'url')} onClick={() => { setTab('url'); setError(''); }}>
          <Link size={13} /> Paste Image URL
        </button>
      </div>

      {/* Tab: Device Upload */}
      {tab === 'upload' && (
        <div>
          {/* Drag & Drop Zone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            style={{
              border: `2px dashed ${dragOver ? '#ff3e6c' : '#cbd5e1'}`,
              borderRadius: '10px',
              backgroundColor: dragOver ? '#fff0f3' : '#ffffff',
              padding: '28px 16px',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              marginBottom: '10px'
            }}
          >
            <Upload size={28} style={{ color: dragOver ? '#ff3e6c' : '#94a3b8', margin: '0 auto 10px auto' }} />
            <p style={{ fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
              {uploading ? 'Processing...' : 'Click to upload or drag & drop images here'}
            </p>
            <p style={{ fontSize: '11px', color: '#94a3b8' }}>
              JPG, PNG, WEBP, GIF — max 10 MB per image • Multiple files allowed
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
        </div>
      )}

      {/* Tab: URL Paste */}
      {tab === 'url' && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
          <input
            type="url"
            placeholder="Paste high-res image URL (https://...)"
            value={inputUrl}
            onChange={(e) => { setInputUrl(e.target.value); setError(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddUrl(); } }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '8px',
              border: error ? '1px solid #ef4444' : '1px solid #cbd5e1',
              fontSize: '12px',
              backgroundColor: '#ffffff'
            }}
          />
          <button
            type="button"
            onClick={handleAddUrl}
            style={{
              padding: '8px 16px',
              backgroundColor: '#0f172a',
              color: '#ffffff',
              borderRadius: '8px',
              border: 'none',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '5px'
            }}
          >
            <Plus size={14} /> Add
          </button>
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{ fontSize: '11px', color: '#ef4444', fontWeight: '700', marginBottom: '8px' }}>
          {error}
        </div>
      )}

      {/* Images Preview Grid */}
      {images.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
          gap: '10px',
          marginTop: '12px'
        }}>
          {images.map((imgUrl, idx) => {
            const isPrimary = idx === primaryIndex;
            return (
              <div
                key={idx}
                style={{
                  backgroundColor: '#ffffff',
                  border: isPrimary ? '2px solid #059669' : '1px solid #cbd5e1',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  position: 'relative',
                  boxShadow: isPrimary ? '0 4px 12px rgba(5,150,105,0.2)' : '0 1px 3px rgba(0,0,0,0.05)',
                  transition: 'all 0.2s ease'
                }}
              >
                {/* Image */}
                <div style={{ position: 'relative', width: '100%', height: '105px', backgroundColor: '#f1f5f9' }}>
                  <img
                    src={imgUrl}
                    alt={`Product Angle ${idx + 1}`}
                    onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600'; }}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />

                  {/* Primary Badge */}
                  {isPrimary ? (
                    <div style={{
                      position: 'absolute', top: '6px', left: '6px',
                      backgroundColor: '#059669', color: '#ffffff',
                      fontSize: '9px', fontWeight: '900', padding: '2px 6px',
                      borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '3px',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
                    }}>
                      <Star size={10} fill="#ffffff" /> PRIMARY
                    </div>
                  ) : (
                    <div style={{
                      position: 'absolute', top: '6px', left: '6px',
                      backgroundColor: 'rgba(15,23,42,0.7)', color: '#ffffff',
                      fontSize: '9px', fontWeight: '700', padding: '2px 5px', borderRadius: '4px'
                    }}>#{idx + 1}</div>
                  )}

                  {/* Delete */}
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    title="Remove image"
                    style={{
                      position: 'absolute', top: '6px', right: '6px',
                      backgroundColor: 'rgba(239,68,68,0.9)', color: '#ffffff',
                      border: 'none', borderRadius: '50%',
                      width: '22px', height: '22px',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                    }}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>

                {/* Action bar */}
                <div style={{ padding: '6px 8px', textAlign: 'center' }}>
                  {isPrimary ? (
                    <div style={{
                      fontSize: '10px', fontWeight: '800', color: '#059669',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '4px 0'
                    }}>
                      <CheckCircle2 size={12} /> Main Cover
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSelectPrimary(idx)}
                      style={{
                        width: '100%', padding: '4px 6px',
                        fontSize: '10px', fontWeight: '700', borderRadius: '6px',
                        border: '1px solid #cbd5e1', backgroundColor: '#ffffff',
                        color: '#334155', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px'
                      }}
                    >
                      <Star size={11} /> Set as Primary
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
