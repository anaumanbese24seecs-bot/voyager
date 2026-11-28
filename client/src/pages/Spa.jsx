import ServiceListing from './ServiceListing';

export default function Spa() {
  return (
    <ServiceListing
      kicker="Spa & Wellness"
      title="A quieter hour"
      intro="Treatments and movement sessions built around rest, recovery and the simple pleasure of doing one thing at a time."
      endpoint="/spa-services"
      categories={['Spa', 'Wellness']}
    />
  );
}
