import { useEffect, useState } from 'react';
import ShortenForm from './components/ShortenForm';
import RouteList from './components/RouteList';
import { useLocalLinks } from './hooks/useLocalLinks';
import { fetchStats } from './api';

export default function App() {
  const { codes, addCode, removeCode } = useLocalLinks();
  const [links, setLinks] = useState([]);

  // Rehydrate full link details for codes this browser created in past sessions.
  useEffect(() => {
    let cancelled = false;

    async function loadAll() {
      const results = await Promise.all(
        codes.map((code) =>
          fetchStats(code).catch(() => null)
        )
      );
      if (!cancelled) {
        setLinks(results.filter(Boolean));
      }
    }

    if (codes.length > 0) {
      loadAll();
    } else {
      setLinks([]);
    }

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleCreated(link) {
    addCode(link.shortCode);
    setLinks((prev) => [link, ...prev.filter((l) => l.shortCode !== link.shortCode)]);
  }

  function handleRemove(shortCode) {
    removeCode(shortCode);
    setLinks((prev) => prev.filter((l) => l.shortCode !== shortCode));
  }

  return (
    <div className="app-shell">
      <p className="eyebrow">Waypoint</p>
      <h1 className="headline">
        Turn long URLs
        <br />
        into short routes.
      </h1>
      <p className="subhead">
        Paste a link, get a short one back, and watch where its traffic goes. No account
        needed — your routes are remembered on this device.
      </p>

      <ShortenForm onCreated={handleCreated} />

      <p className="section-label">Your routes</p>
      <RouteList links={links} onRemove={handleRemove} />
    </div>
  );
}
