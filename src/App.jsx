import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Monitors } from 'electron-multi-monitor-react';
import SearchMonitor from './components/SearchMonitor';
import PlayerMonitor from './components/PlayerMonitor';

const QUICK_CATEGORIES = [
  { label: 'Featured', query: '' },
  { label: 'Lofi Beats', query: 'lofi hip hop beats' },
  { label: '4K Nature', query: '4k nature documentary wildlife' },
  { label: 'Science', query: 'veritasium kurzgesagt science' },
  { label: 'Coding', query: 'fireship web development' },
  { label: 'Space', query: 'nasa 4k earth space' },
  { label: 'Blender Films', query: 'blender studio open movie' },
];

function syncStylesToSecondaryWindows() {
  const emm = window.electronMultiMonitor;
  if (!emm || !Array.isArray(emm.otherMonitors)) return;

  const styleNodes = Array.from(
    document.querySelectorAll('style, link[rel="stylesheet"]')
  );

  for (const monitor of emm.otherMonitors) {
    const targetDoc = monitor?.window?.document;
    if (!targetDoc || !targetDoc.head) continue;

    // Remove previously cloned nodes before syncing fresh ones
    targetDoc
      .querySelectorAll('[data-mm-synced-style="true"]')
      .forEach((node) => node.remove());

    const existingHrefs = new Set(
      Array.from(targetDoc.querySelectorAll('link[rel="stylesheet"]')).map(
        (el) => el.getAttribute('href')
      )
    );

    for (const node of styleNodes) {
      if (node.tagName === 'LINK') {
        const href = node.getAttribute('href');
        if (href && existingHrefs.has(href)) continue;
      }
      const clone = targetDoc.importNode(node, true);
      clone.setAttribute('data-mm-synced-style', 'true');
      targetDoc.head.appendChild(clone);
    }
  }
}

function useMonitorsReady(isElectronMode) {
  const [ready, setReady] = useState(!isElectronMode);
  const [monitorCount, setMonitorCount] = useState(isElectronMode ? 1 : 2);

  useEffect(() => {
    if (!isElectronMode) return undefined;

    const emm = window.electronMultiMonitor;
    if (!emm) {
      setReady(true);
      return undefined;
    }

    const expectedOthers = Math.max(0, (emm.numberOfMonitors || 1) - 1);

    const checkReady = () => {
      const currentOthers = emm.otherMonitors ? emm.otherMonitors.length : 0;
      setMonitorCount(1 + currentOthers);
      if (currentOthers >= expectedOthers) {
        syncStylesToSecondaryWindows();
        setReady(true);
        return true;
      }
      return false;
    };

    if (checkReady()) return undefined;

    let elapsed = 0;
    const interval = setInterval(() => {
      elapsed += 50;
      if (checkReady() || elapsed >= 5000) {
        syncStylesToSecondaryWindows();
        setReady(true);
        clearInterval(interval);
      }
    }, 50);

    return () => clearInterval(interval);
  }, [isElectronMode]);

  return { ready, monitorCount };
}

export default function App({ mode }) {
  const isElectron = mode === 'electron';
  const { ready, monitorCount } = useMonitorsReady(isElectron);

  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('Featured');
  const [videos, setVideos] = useState([]);
  const [source, setSource] = useState('youtube');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [autoplay, setAutoplay] = useState(true);

  const abortControllerRef = useRef(null);
  const requestSeqRef = useRef(0);

  const fetchVideos = useCallback(async (queryText) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const seq = requestSeqRef.current + 1;
    requestSeqRef.current = seq;

    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(queryText || '')}`,
        { signal: controller.signal }
      );
      if (!res.ok) {
        throw new Error(`Search failed (${res.status})`);
      }
      const data = await res.json();
      if (requestSeqRef.current !== seq) return;
      setVideos(Array.isArray(data.videos) ? data.videos : []);
      setSource(data.source || 'youtube');
      setActiveQuery(queryText || '');
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      if (requestSeqRef.current !== seq) return;
      setError(err.message || 'Unable to load videos');
    } finally {
      if (requestSeqRef.current === seq) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchVideos('');
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchVideos]);

  const handleSearchSubmit = useCallback(
    (queryText) => {
      setActiveCategory('');
      fetchVideos(queryText);
    },
    [fetchVideos]
  );

  const handleSelectCategory = useCallback(
    (category) => {
      setActiveCategory(category.label);
      setSearchInput(category.query);
      fetchVideos(category.query);
    },
    [fetchVideos]
  );

  const selectedIndex = useMemo(() => {
    if (!selectedVideo) return -1;
    return videos.findIndex((v) => v.id === selectedVideo.id);
  }, [videos, selectedVideo]);

  const handlePrevVideo = useCallback(() => {
    if (videos.length === 0) return;
    if (selectedIndex <= 0) {
      setSelectedVideo(videos[videos.length - 1]);
    } else {
      setSelectedVideo(videos[selectedIndex - 1]);
    }
  }, [videos, selectedIndex]);

  const handleNextVideo = useCallback(() => {
    if (videos.length === 0) return;
    if (selectedIndex < 0 || selectedIndex >= videos.length - 1) {
      setSelectedVideo(videos[0]);
    } else {
      setSelectedVideo(videos[selectedIndex + 1]);
    }
  }, [videos, selectedIndex]);

  const handleClearVideo = useCallback(() => {
    setSelectedVideo(null);
  }, []);

  const searchProps = {
    searchInput,
    onSearchInputChange: setSearchInput,
    onSearchSubmit: handleSearchSubmit,
    categories: QUICK_CATEGORIES,
    activeCategory,
    onSelectCategory: handleSelectCategory,
    activeQuery,
    videos,
    source,
    loading,
    error,
    selectedVideo,
    onSelectVideo: setSelectedVideo,
    onPrevVideo: handlePrevVideo,
    onNextVideo: handleNextVideo,
    onClearVideo: handleClearVideo,
    monitorCount,
    isBrowserPreview: !isElectron,
  };

  const playerProps = {
    video: selectedVideo,
    videos,
    selectedIndex,
    autoplay,
    onToggleAutoplay: () => setAutoplay((prev) => !prev),
    onSelectVideo: setSelectedVideo,
    onPrevVideo: handlePrevVideo,
    onNextVideo: handleNextVideo,
    onClearVideo: handleClearVideo,
    monitorCount,
  };

  if (!isElectron) {
    return (
      <div className="preview-split">
        <div className="preview-pane">
          <SearchMonitor {...searchProps} />
        </div>
        <div className="preview-pane">
          <PlayerMonitor {...playerProps} />
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="boot-screen">
        <div className="boot-spinner" />
        <p>Linking multi-monitor windows…</p>
      </div>
    );
  }

  return (
    <Monitors
      monitorRenderer={({ monitorRank }) => {
        if (monitorRank === 1) {
          return <SearchMonitor key="monitor-1" {...searchProps} />;
        }
        return <PlayerMonitor key={`monitor-${monitorRank}`} {...playerProps} />;
      }}
    />
  );
}
