export default function PropertyVideoTour({ property }) {
  const label = property?.videoTour?.label || 'Demonstration footage placeholder';
  return (
    <section className="card stack" aria-label="Property video tour">
      <h2>Video tour</h2>
      <div className="media-placeholder" role="img" aria-label={`${label} for ${property?.title || 'this property'}`}>
        <p><strong>{label}</strong></p>
        <p className="form-note">No real video footage is included in this prototype.</p>
      </div>
      <p className="form-note">Sample tour for {property?.title || 'this listing'}.</p>
    </section>
  );
}
