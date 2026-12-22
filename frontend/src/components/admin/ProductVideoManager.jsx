import React, { useState, useRef } from 'react';
import { Video, Upload, Link, Trash2, CheckCircle2, Play, Film, AlertCircle, Loader2 } from 'lucide-react';

export const ProductVideoManager = ({
  videoUrl = '',
  onChangeVideo,
  label = 'Product Video / 360° Demo (Optional)'
}) => {
  const [tab, setTab] = useState('upload'); // 'upload' | 'url'
  const [inputUrl, setInputUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  // Helper to detect if a URL is YouTube
  const isYouTubeUrl = (url) => {
    return /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i.test(url || '');
  };

  const getYouTubeEmbedUrl = (url) => {
    const match = (url || '').match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
    return match ? `https://www.youtube.com/embed/${match[1]}?autoplay=0&rel=0` : url;
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    setError('');

    const validVideoTypes = [
      'video/mp4', 
      'video/webm', 
      'video/ogg', 
      'video/quicktime', // .mov
      'video/x-matroska' // .mkv
    ];

    if (!validVideoTypes.includes(file.type) && !/\.(mp4|webm|ogg|mov|mkv)$/i.test(file.name)) {
      setError(`"${file.name}" is not a supported video file (use MP4, WebM, MOV, or MKV).`);
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setError(`Video file is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed size is 50 MB.`);
      return;
    }

    setUploading(true);

    try {
      // Read file to Base64
      const reader = new FileReader();
      const base64Data = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read video file'));
        reader.readAsDataURL(file);
      });

      // Attempt upload to backend API
      let finalUrl = base64Data;
      try {
        const response = await fetch('/api/v1/upload/video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            data: base64Data,
            filename: file.name
          })
        });

        if (response.ok) {
          const result = await response.json();
          if (result && result.url) {
            finalUrl = result.url;
          }
        }
      } catch (err) {
        console.warn('[Video upload API fallback]: Using base64 data URL', err);
      }

      onChangeVideo(finalUrl);
      setError('');
    } catch (err) {
      setError(err.message || 'Error processing video file');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
      e.target.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleApplyUrl = () => {
    setError('');
    const trimmed = inputUrl.trim();
    if (!trimmed) {
      setError('Please enter a valid video URL');
      return;
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      setError('Video URL must start with http:// or https://');
      return;
    }

    onChangeVideo(trimmed);
    setInputUrl('');
  };

  const handleRemoveVideo = () => {
    onChangeVideo('');
    setError('');
    setInputUrl('');
  };

  return (
    <div style={{
      marginBottom: '20px',
      padding: '16px',
      backgroundColor: '#f8fafc',
      borderRadius: '12px',
      border: '1px solid #e2e8f0'
    }}>
      {/* Header Row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
        <label style={{ fontSize: '13px', fontWeight: '800', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Film size={18} style={{ color: '#ff3e6c' }} />
          <span>{label}</span>
          <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>
            (Customers will see a 🎬 VIDEO badge & playable demo)
          </span>
        </label>
        {videoUrl && (
          <span style={{
            fontSize: '11px',
            color: '#059669',
            backgroundColor: '#ecfdf5',
            padding: '3px 8px',
            borderRadius: '6px',
            fontWeight: '800',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}>
            <CheckCircle2 size={13} />
            <span>Video Attached</span>
          </span>
        )}
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex',
        gap: '6px',
        backgroundColor: '#f1f5f9',
        padding: '3px',
        borderRadius: '8px',
        marginBottom: '12px'
      }}>
        <button
          type="button"
          onClick={() => setTab('upload')}
          style={{
            flex: 1,
            padding: '8px 12px',
            fontSize: '12px',
            fontWeight: '700',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            backgroundColor: tab === 'upload' ? '#ffffff' : 'transparent',
            color: tab === 'upload' ? '#0f172a' : '#64748b',
            boxShadow: tab === 'upload' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px'
          }}
        >
          <Upload size={14} />
          <span>Upload Video File (MP4 / WebM)</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('url')}
          style={{
            flex: 1,
            padding: '8px 12px',
            fontSize: '12px',
            fontWeight: '700',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            backgroundColor: tab === 'url' ? '#ffffff' : 'transparent',
            color: tab === 'url' ? '#0f172a' : '#64748b',
            boxShadow: tab === 'url' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px'
          }}
        >
          <Link size={14} />
          <span>Paste Video Link / YouTube</span>
        </button>
      </div>

      {/* Tab 1: Upload File */}
      {tab === 'upload' && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: `2px dashed ${dragOver ? '#ff3e6c' : '#cbd5e1'}`,
            borderRadius: '10px',
            padding: '24px 16px',
            textAlign: 'center',
            backgroundColor: dragOver ? '#fff0f3' : '#ffffff',
            cursor: uploading ? 'wait' : 'pointer',
            transition: 'all 0.15s ease',
            marginBottom: '12px'
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/webm,video/ogg,video/quicktime,video/x-matroska,.mp4,.webm,.mov,.mkv"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />

          {uploading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', color: '#ff3e6c' }}>
              <Loader2 size={32} className="animate-spin" />
              <span style={{ fontSize: '13px', fontWeight: '800' }}>Processing & Uploading Video...</span>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Please wait, saving video to media storage</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
              <div style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                backgroundColor: '#fff0f3',
                color: '#ff3e6c',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '4px'
              }}>
                <Video size={22} />
              </div>
              <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
                Drag & Drop product video here, or <span style={{ color: '#ff3e6c', textDecoration: 'underline' }}>browse</span>
              </div>
              <div style={{ fontSize: '11px', color: '#64748b' }}>
                Supports MP4, WebM, MOV up to 50 MB (1080p / 720p 30-60s product demo)
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: URL Link */}
      {tab === 'url' && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
          <input
            type="url"
            placeholder="e.g. https://commondatastorage.googleapis.com/.../demo.mp4 or YouTube link"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleApplyUrl(); } }}
            style={{
              flex: 1,
              padding: '10px 14px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '13px',
              outline: 'none',
              backgroundColor: '#ffffff'
            }}
          />
          <button
            type="button"
            onClick={handleApplyUrl}
            style={{
              padding: '10px 20px',
              backgroundColor: '#0f172a',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '12.5px',
              fontWeight: '800',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            Attach Video Link
          </button>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 14px',
          backgroundColor: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: '8px',
          color: '#ef4444',
          fontSize: '12px',
          fontWeight: '600',
          marginBottom: '12px'
        }}>
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {/* Active Video Player Preview */}
      {videoUrl && (
        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '10px',
          border: '1.5px solid #10b981',
          padding: '14px',
          boxShadow: '0 4px 14px rgba(0,0,0,0.04)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '28px',
                height: '28px',
                borderRadius: '6px',
                backgroundColor: '#ecfdf5',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Play size={14} fill="#059669" />
              </div>
              <div>
                <span style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a', display: 'block' }}>
                  Video Preview Attached
                </span>
                <span style={{ fontSize: '10.5px', color: '#64748b', maxWidth: '350px', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
                  {videoUrl.slice(0, 70)}{videoUrl.length > 70 ? '...' : ''}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRemoveVideo}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                backgroundColor: '#fff1f2',
                color: '#e11d48',
                border: '1px solid #fecdd3',
                borderRadius: '6px',
                fontSize: '11.5px',
                fontWeight: '800',
                cursor: 'pointer'
              }}
              title="Remove this video"
            >
              <Trash2 size={13} />
              <span>Remove Video</span>
            </button>
          </div>

          {/* Embedded Player */}
          <div style={{
            width: '100%',
            maxHeight: '260px',
            borderRadius: '8px',
            overflow: 'hidden',
            backgroundColor: '#000000',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {isYouTubeUrl(videoUrl) ? (
              <iframe
                src={getYouTubeEmbedUrl(videoUrl)}
                title="Product video preview"
                style={{ width: '100%', height: '240px', border: 'none' }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video
                src={videoUrl}
                controls
                playsInline
                style={{
                  width: '100%',
                  maxHeight: '260px',
                  backgroundColor: '#000000',
                  borderRadius: '8px'
                }}
              >
                Your browser does not support HTML5 video preview.
              </video>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
