import { useState } from 'react';
import { fetchStats } from '../api';
import ClicksChart from './ClicksChart';

function hostnameOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export default function RouteCard({ link, onRemove }) {
  const [isOpen, setIsOpen] = useState(false);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleToggle() {
    const next = !isOpen;
    setIsOpen(next);
    if (next && !stats) {
      setIsLoading(true);
      try {
        const result = await fetchStats(link.shortCode);
        setStats(result);
      } catch {
        // Leave stats null; panel will show a quiet fallback.
      } finally {
        setIsLoading(false);
      }
    }
  }

  function handleCopy(e) {
    e.stopPropagation();
    navigator.clipboard.writeText(link.shortUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  function handleRemove(e) {
    e.stopPropagation();
    onRemove(link.shortCode);
  }

  const clickCount = stats?.clickCount ?? link.clickCount ?? 0;

  return (
    <div
      className={`route-card${isOpen ? ' is-open' : ''}`}
      onClick={handleToggle}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleToggle()}
    >
      <div className="route-top">
        <span className="route-clicks">
          <strong>{clickCount}</strong> visit{clickCount === 1 ? '' : 's'}
        </span>
        <div className="route-actions">
          <button className="icon-btn" onClick={handleCopy}>
            {copied ? 'copied' : 'copy'}
          </button>
          <button className="icon-btn" onClick={handleRemove}>
            remove
          </button>
        </div>
      </div>

      <div className="route-track">
        <div className="route-stop">
          <span className="stop-label">stop</span>
          <span className="stop-value">/{link.shortCode}</span>
        </div>
        <div className="track-line" />
        <div className="route-stop is-destination">
          <span className="stop-label">destination</span>
          <span className="stop-value is-url" title={link.originalUrl}>
            {hostnameOf(link.originalUrl)}
          </span>
        </div>
      </div>

      {isOpen && (
        <div className="analytics-panel" onClick={(e) => e.stopPropagation()}>
          {isLoading ? (
            <p className="chart-empty">Loading analytics…</p>
          ) : (
            <>
              <div className="analytics-meta">
                <div>
                  <div className="meta-item-label">total visits</div>
                  <div className="meta-item-value">{clickCount}</div>
                </div>
                <div>
                  <div className="meta-item-label">created</div>
                  <div className="meta-item-value">
                    {new Date(stats?.createdAt ?? link.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <ClicksChart clicksByDay={stats?.clicksByDay} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
