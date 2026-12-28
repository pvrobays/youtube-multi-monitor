import React, { useMemo, useRef } from 'react';

export default function PlayerMonitor({
  video,
  videos,
  selectedIndex,
  autoplay,
  onToggleAutoplay,
  onSelectVideo,
  onPrevVideo,
  onNextVideo,
  onClearVideo,
}) {
  // Capture the autoplay preference when switching videos so toggling Autoplay
  // does not reload or interrupt the currently playing video.
  const autoplayRef = useRef(autoplay);
  autoplayRef.current = autoplay;

  const videoId = video ? video.id : null;
  const embedUrl = useMemo(() => {
    if (!videoId) return '';
    return `https://www.youtube.com/embed/${encodeURIComponent(
      videoId
    )}?autoplay=${autoplayRef.current ? 1 : 0}&rel=0&modestbranding=1`;
  }, [videoId]);

  if (!video) {
    const firstVideo = videos && videos.length > 0 ? videos[0] : null;
    return (
      <div className="player-monitor player-monitor--idle">
        <div className="idle-card">
          <div className="monitor-diagram" aria-hidden="true">
            <div className="diagram-screen diagram-screen--one">
              <span>1</span>
              <small>Search</small>
            </div>
            <div className="diagram-arrow">⇄</div>
            <div className="diagram-screen diagram-screen--two">
              <span>2</span>
              <small>Player</small>
            </div>
          </div>

          <span className="monitor-tag">Monitor 2 · Video Display</span>
          <h2 className="idle-title">Ready for Playback</h2>
          <p className="idle-description">
            Select any video in <strong>Monitor 1</strong> to play it full-screen
            here. State is synced directly through{' '}
            <code>electron-multi-monitor</code> without custom IPC.
          </p>

          {firstVideo && (
            <button
              type="button"
              className="primary-btn"
              onClick={() => onSelectVideo(firstVideo)}
            >
              ▶ Play &ldquo;{firstVideo.title.slice(0, 42)}
              {firstVideo.title.length > 42 ? '…' : ''}&rdquo;
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="player-monitor">
      <header className="player-header">
        <div className="player-title-group">
          <span className="monitor-tag monitor-tag--live">
            Monitor 2 · Now Playing
          </span>
          <h1 className="player-video-title" title={video.title}>
            {video.title}
          </h1>
          <div className="player-video-sub">
            <span>{video.channel}</span>
            {video.views && <span>· {video.views}</span>}
            {selectedIndex >= 0 && videos.length > 0 && (
              <span>
                · Video {selectedIndex + 1} of {videos.length}
              </span>
            )}
          </div>
        </div>

        <div className="player-controls">
          <button
            type="button"
            className={`ghost-btn ${autoplay ? 'ghost-btn--active' : ''}`}
            onClick={onToggleAutoplay}
            title="Toggle autoplay when switching videos"
          >
            Autoplay: {autoplay ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            className="ghost-btn"
            onClick={onPrevVideo}
            disabled={videos.length === 0}
          >
            ‹ Prev
          </button>
          <button
            type="button"
            className="ghost-btn"
            onClick={onNextVideo}
            disabled={videos.length === 0}
          >
            Next ›
          </button>
          <button
            type="button"
            className="ghost-btn ghost-btn--danger"
            onClick={onClearVideo}
          >
            ✕ Close
          </button>
        </div>
      </header>

      <div className="player-stage">
        <iframe
          key={video.id}
          className="player-iframe"
          src={embedUrl}
          title={video.title}
          frameBorder="0"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        />
      </div>
    </div>
  );
}
