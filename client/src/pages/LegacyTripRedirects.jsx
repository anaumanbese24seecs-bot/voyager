import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { getDestinationForCatalogue } from '../data/destinations';

// Keeps older /trips links working after the move to My Voyages.
export function LegacyTripsRedirect() {
  const [searchParams] = useSearchParams();
  if (searchParams.get('new') === '1') {
    const catalogueSlug = searchParams.get('destination');
    const local = catalogueSlug ? getDestinationForCatalogue({ slug: catalogueSlug }) : null;
    const slug = local?.slug || catalogueSlug;
    return <Navigate to={`/my-voyages/new${slug ? `?destination=${slug}` : ''}`} replace />;
  }
  return <Navigate to="/my-voyages" replace />;
}

export function LegacyTripRedirect() {
  const { id } = useParams();
  return <Navigate to={`/my-voyages/trips/${id}`} replace />;
}
