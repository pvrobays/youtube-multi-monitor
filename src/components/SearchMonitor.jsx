import React from 'react';

export default function SearchMonitor({
  searchInput,
  onSearchInputChange,
  onSearchSubmit,
  categories,
  activeCategory,
  onSelectCategory,
  activeQuery,
  videos,
  source,
  loading,
  error,
  selectedVideo,
  onSelectVideo,
  onPrevVideo,
  onNextVideo,
  onClearVideo,
  monitorCount,
  isBrowserPreview,
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSearchSubmit(searchInput);
  };

  return (
    <div className="search-monitor">
      <header className="top-bar">
        <div className="brand-row">
          <div className="brand">
            <span className="brand-icon" aria-hidden="true">
              ▶
            </span>
            <div>
              <h1 className="brand-title">YouTube Multi-Monitor</h1>
              <span className="brand-subtitle">
                Monitor 1 · Search &amp; Browse
              </span>
            </div>
          </div>

          <div className="status-pills">
            <span className="status-pill status-pill--connected">
              <span className="status-dot" />
              {isBrowserPreview
                ? 'Browser Split Preview'
                : `${monitorCount} Windows Linked`}
            </span>
          </div>
        </div>

        <form className="search-form" onSubmit={handleSubmit}>
          <div className="search-input-wrap">
            <input
              type="text"
              className="search-input"
              placeholder="Search YouTube videos (no API key required)…"
              value={searchInput}
              onChange={(e) => onSearchInputChange(e.target.value)}
              aria-label="Search YouTube videos"
            />
            {searchInput && (
              <button
                type="button"
                className="clear-input-btn"
                onClick={() => onSearchInputChange('')}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>
          <button type="submit" className="search-submit-btn" disabled={loading}>
            {loading ? 'Searching…' : 'Search'}
          </button>
        </form>

        <div className="category-bar">
          {categories.map((cat) => (
            <button
              key={cat.label}
              type="button"
              className={`category-chip ${
                activeCategory === cat.label ? 'category-chip--active' : ''
              }`}
              onClick={() => onSelectCategory(cat)}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </header>

      {selectedVideo && (
        <div className="now-playing-dock">
          <img
            src={selectedVideo.thumbnail}
            alt=""
            className="dock-thumb"
          />
          <div className="dock-info">
            <span className="dock-label">Now playing on Monitor 2</span>
            <strong className="dock-title">{selectedVideo.title}</strong>
            <span className="dock-channel">{selectedVideo.channel}</span>
          </div>
          <div className="dock-actions">
            <button
              type="button"
              className="ghost-btn"
              onClick={onPrevVideo}
              disabled={videos.length === 0}
              title="Previous video"
            >
              ‹ Prev
            </button>
            <button
              type="button"
              className="ghost-btn"
              onClick={onNextVideo}
              disabled={videos.length === 0}
              title="Next video"
            >
              Next ›
            </button>
            <button
              type="button"
              className="ghost-btn ghost-btn--danger"
              onClick={onClearVideo}
              title="Stop playback on Monitor 2"
            >
              Stop
            </button>
          </div>
        </div>
      )}

      <main className="video-catalog">
        <div className="catalog-meta">
          <span>
            {activeQuery
              ? `Results for "${activeQuery}"`
              : 'Featured Videos'}
            {!loading && ` · ${videos.length} videos`}
          </span>
          {source === 'fallback' && (
            <span className="fallback-badge">
              Offline / Fallback Catalog
            </span>
          )}
        </div>

        {error && (
          <div className="error-banner">
            <strong>Search error:</strong> {error}
          </div>
        )}

        {loading ? (
          <div className="video-grid">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="video-card video-card--skeleton">
                <div className="skeleton-thumb" />
                <div className="skeleton-line skeleton-line--title" />
                <div className="skeleton-line skeleton-line--meta" />
              </div>
            ))}
          </div>
        ) : videos.length === 0 ? (
          <div className="empty-state">
            <p>No videos found. Try another search term.</p>
          </div>
        ) : (
          <div className="video-grid">
            {videos.map((video) => {
              const isSelected = selectedVideo?.id === video.id;
              return (
                <button
                  key={video.id}
                  type="button"
                  className={`video-card ${
                    isSelected ? 'video-card--selected' : ''
                  }`}
                  onClick={() => onSelectVideo(video)}
                >
                  <div className="thumb-wrap">
                    <img
                      src={video.thumbnail}
                      alt={video.title}
                      className="video-thumb"
                      loading="lazy"
                    />
                    {video.duration && (
                      <span
                        className={`duration-badge ${
                          video.isLive ? 'duration-badge--live' : ''
                        }`}
                      >
                        {video.duration}
                      </span>
                    )}
                    {isSelected && (
                      <span className="playing-overlay-badge">
                        Playing on Monitor 2
                      </span>
                    )}
                  </div>
                  <div className="video-meta">
                    <h2 className="video-title">{video.title}</h2>
                    <div className="video-channel">{video.channel}</div>
                    {(video.views || video.publishedAt) && (
                      <div className="video-stats">
                        {[video.views, video.publishedAt]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
