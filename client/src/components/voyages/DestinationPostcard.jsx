import Img from '../Img';

export default function DestinationPostcard({ destination, compact = false, className = '' }) {
  const from = destination.postcard?.from || destination.name;
  return (
    <div className={`vx-postcard-shadow ${className}`.trim()}>
      <article className={`vx-postcard ${compact ? 'is-compact' : ''}`.trim()}>
        <div className="vx-postcard-head">
          <h3>
            <span>Postcard</span>
            <span>from</span>
            <strong>{from}</strong>
          </h3>
          <div className="vx-postcard-photo">
            <Img src={destination.heroImage} alt="" />
            <span className="vx-postmark" aria-hidden="true">
              <span>Voyager</span>
              <small>{destination.country}</small>
            </span>
          </div>
        </div>
        {!compact && (
          <>
            <span className="vx-postcard-waves" aria-hidden="true" />
            <dl className="vx-postcard-lines">
              <div>
                <dt>From</dt>
                <dd>Me</dd>
              </div>
              <div>
                <dt>To</dt>
                <dd>You &lt;3</dd>
              </div>
            </dl>
            <p className="vx-postcard-message">
              <span>Hello from {from},</span>
              {destination.postcard?.message}
            </p>
          </>
        )}
      </article>
    </div>
  );
}
