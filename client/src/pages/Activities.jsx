import ServiceListing from './ServiceListing';

export default function Activities() {
  return (
    <ServiceListing
      kicker="Activities & Experiences"
      title="Days worth remembering"
      intro="Guided walks, coastal paddles, cooking mornings and mindful dinners — chosen for curiosity rather than a checklist."
      endpoint="/activities"
      categories={['Activity', 'Wellness', 'Dining', 'Outdoor']}
    />
  );
}
