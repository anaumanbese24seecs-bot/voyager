import { Link } from 'react-router-dom';
import Img from '../Img';
import DestinationPostcard from './DestinationPostcard';
import { getDestinationBySlug } from '../../data/destinations';

export default function AuthLayout({ eyebrow, title, intro, children, image = '/images/amalfi-coast.jpg', postcardSlug = 'amalfi-coast' }) {
  const postcardDestination = getDestinationBySlug(postcardSlug);
  return (
    <div className="vx-auth">
      <aside className="vx-auth-visual">
        <Img src={image} alt="" />
        <div className="vx-auth-visual-shade" aria-hidden="true" />
        <Link to="/" className="vx-auth-brand">
          Voyager
        </Link>
        {postcardDestination && (
          <DestinationPostcard destination={postcardDestination} compact className="vx-auth-postcard" />
        )}
        <span className="vx-hand vx-auth-hand">your journal is waiting</span>
      </aside>
      <div className="vx-auth-panel">
        <div className="vx-auth-card">
          <span className="vx-eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          {intro && <p className="vx-auth-intro">{intro}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
