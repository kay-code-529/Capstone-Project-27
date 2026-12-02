export default function PropertyVideoTour({ property }) {
  const video = (property?.media ?? []).find((item) => item.kind === 'video' && item.url);
  if (video) {
    return (
      <video className="gallery__player" controls preload="metadata" src={video.url}>
        <track kind="captions" />
      </video>
    );
  }
  return (
    <div className="media-placeholder" role="img" aria-label={`No video tour has been supplied for ${property?.title || 'this property'}`}>
      <p><strong>Video tour</strong></p>
      <p className="form-note">The landlord has not supplied a video tour for this property.</p>
    </div>
  );
}
