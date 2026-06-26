import RouteCard from './RouteCard';
import EmptyState from './EmptyState';

export default function RouteList({ links, onRemove }) {
  if (links.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="route-list">
      {links.map((link) => (
        <RouteCard key={link.shortCode} link={link} onRemove={onRemove} />
      ))}
    </div>
  );
}
