import ServiceListing from './ServiceListing';

export default function ResortSpa() {
  return (
    <ServiceListing
      kicker="Resort & Spa"
      title="Wellness Services"
      intro="Browse spa treatments, wellness activities, dining experiences, and coastal adventures — each designed for the solo traveler."
      endpoint="/experiences"
      categories={['Spa', 'Wellness', 'Dining', 'Activity']}
    />
  );
}
