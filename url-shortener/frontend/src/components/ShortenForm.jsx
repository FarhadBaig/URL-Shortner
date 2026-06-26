import { useState } from 'react';
import { shortenUrl } from '../api';

export default function ShortenForm({ onCreated }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!value.trim()) {
      setError('Paste a URL first.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await shortenUrl(value.trim());
      onCreated(result);
      setValue('');
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <form className="shorten-form" onSubmit={handleSubmit}>
        <input
          className="shorten-input"
          type="text"
          placeholder="https://example.com/a-very-long-path-to-shorten"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="URL to shorten"
        />
        <button className="shorten-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Plotting…' : 'Shorten'}
        </button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
    </>
  );
}
