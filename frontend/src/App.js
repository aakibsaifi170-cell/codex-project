import React, { useState } from 'react';

// Major section: reusable inline styles for a simple, dependency-free UI.
const styles = {
  page: {
    fontFamily: 'Arial, sans-serif',
    maxWidth: '900px',
    margin: '2rem auto',
    padding: '0 1rem'
  },
  formRow: {
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '1rem'
  },
  input: {
    flex: 1,
    padding: '0.7rem',
    border: '1px solid #ccc',
    borderRadius: '4px'
  },
  button: {
    padding: '0.7rem 1rem',
    border: 'none',
    borderRadius: '4px',
    background: '#0d6efd',
    color: 'white',
    cursor: 'pointer'
  },
  card: {
    border: '1px solid #ddd',
    borderRadius: '6px',
    padding: '0.8rem',
    marginBottom: '0.8rem'
  },
  preview: {
    display: 'block',
    maxWidth: '180px',
    margin: '0.5rem 0'
  }
};

function App() {
  // Major section: component state.
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [images, setImages] = useState([]);

  // Major section: form submission handler that calls backend extraction endpoint.
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setImages([]);

    if (!url.trim()) {
      setError('Please provide a category page URL.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('http://localhost:3001/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to extract images.');
      }

      setImages(Array.isArray(data.images) ? data.images : []);
    } catch (requestError) {
      setError(requestError.message || 'Unexpected client error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={styles.page}>
      <h1>Category Image Extractor</h1>
      <p>Paste a category URL to extract and download converted PNG images.</p>

      <form onSubmit={handleSubmit}>
        <div style={styles.formRow}>
          <input
            type="url"
            placeholder="https://example.com/category"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            style={styles.input}
            required
          />
          <button type="submit" style={styles.button} disabled={loading}>
            {loading ? 'Extracting...' : 'Extract Images'}
          </button>
        </div>
      </form>

      {loading && <p>Loading... please wait while images are processed.</p>}
      {error && <p style={{ color: 'crimson' }}>Error: {error}</p>}

      {!loading && !error && images.length > 0 && (
        <section>
          <h2>Extracted Images ({images.length})</h2>
          {images.map((image, index) => (
            <article key={`${image.sourceUrl || 'image'}-${index}`} style={styles.card}>
              <p><strong>Source:</strong> {image.sourceUrl || 'Unknown'}</p>
              {image.error ? (
                <p style={{ color: 'crimson' }}>{image.error}</p>
              ) : (
                <>
                  <img src={image.pngBase64} alt={image.filename || `Extracted ${index + 1}`} style={styles.preview} />
                  <a href={image.pngBase64} download={image.filename || `image-${index + 1}.png`}>
                    Download PNG
                  </a>
                </>
              )}
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default App;
