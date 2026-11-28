import { Link, useParams } from 'react-router-dom';
import Img from '../components/Img';
import { ErrorPanel, Loader } from '../components/UI';
import { useApi } from '../hooks/useApi';
import { formatDate } from '../utils/format';

export default function GuideDetail() {
  const { slug } = useParams();
  const { data, loading, error, refetch } = useApi(`/guides/${slug}`);

  if (loading) {
    return (
      <div className="container page-shell">
        <Loader label="Turning to that page…" />
      </div>
    );
  }
  if (error || !data?.guide) {
    return (
      <div className="container page-shell">
        <ErrorPanel message={error?.message || 'Guide not found.'} onRetry={refetch} />
        <Link to="/guides" className="btn btn-outline">
          Back to the journal
        </Link>
      </div>
    );
  }

  const { guide, more } = data;
  const paragraphs = (guide.content || '').split('\n').filter((paragraph) => paragraph.trim());

  return (
    <article className="guide-detail page-shell">
      <div className="container">
        <Link to="/guides" className="back-link">
          ← The journal
        </Link>
        <header className="guide-detail-header">
          <span className="kicker">
            {guide.destination?.name || 'Voyager journal'} · {guide.readMinutes} min read
          </span>
          <h1>{guide.title}</h1>
          <p className="guide-deck">{guide.excerpt}</p>
          <div className="guide-byline">
            <span>Words by {guide.author}</span>
            <span>·</span>
            <span>{formatDate(guide.publishedAt)}</span>
          </div>
        </header>

        <div className="guide-detail-cover">
          <Img src={guide.coverImage} alt={guide.title} />
        </div>

        <div className="guide-body">
          <aside className="guide-aside">
            <span className="kicker">In this entry</span>
            <ul className="guide-tags">
              {(guide.tags || []).map((tag) => (
                <li key={tag}>#{tag.replace(/\s+/g, '')}</li>
              ))}
            </ul>
            {guide.destination?.slug && (
              <Link to={`/destinations/${guide.destination.slug}`} className="btn btn-outline btn-small">
                Explore {guide.destination.name}
                <span>→</span>
              </Link>
            )}
            <span className="handwritten guide-aside-note">take the scenic route</span>
          </aside>
          <div className="guide-prose">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
            <div className="guide-endmark">✦</div>
          </div>
        </div>

        {more?.length > 0 && (
          <section className="detail-section">
            <div className="section-header section-header-left">
              <span className="kicker">Keep reading</span>
              <h2>More from the journal</h2>
            </div>
            <div className="guides-grid">
              {more.map((entry) => (
                <article className="guide-card" key={entry._id}>
                  <Link to={`/guides/${entry.slug}`} className="guide-card-link">
                    <div className="guide-image">
                      <Img src={entry.coverImage} alt={entry.title} />
                    </div>
                    <div className="guide-content">
                      <span className="value-tag">{entry.readMinutes} min read</span>
                      <h3>{entry.title}</h3>
                      <p>{entry.excerpt}</p>
                      <span className="view-destination">Read →</span>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
