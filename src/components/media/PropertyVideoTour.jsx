/**
 * A listing's video tour. Sample listings have a tour made from their own
 * photos, and it says so; a real listing shows the video its landlord uploaded.
 */
export default function PropertyVideoTour({ property }) {
  const video = (property?.media ?? []).find((item) => item.kind === 'video' && item.url);
  const title = property?.title || 'this property';

  if (!video) {
    return (
      <div className="media-placeholder" role="img" aria-label={`No video tour has been supplied for ${title}`}>
        <p><strong>Video tour</strong></p>
        <p className="form-note">The landlord has not supplied a video tour for this property.</p>
      </div>
    );
  }

  const photoTour = video.url.startsWith('/assets/tours/');
  const poster = property.images?.find((image) => image.src && !image.src.endsWith('.svg'))?.src;
  return (
    <figure className="video-tour">
      <video
        className="gallery__player"
        controls
        preload="metadata"
        playsInline
        poster={poster}
        aria-label={`Video tour of ${title}`}
        aria-describedby={`video-tour-note-${property.id}`}
      >
        <source src={video.url} type={video.mimeType || 'video/mp4'} />
        <p>Your browser cannot play this video. <a href={video.url}>Download the tour</a>.</p>
      </video>
      <figcaption id={`video-tour-note-${property.id}`} className="form-note">
        {photoTour
          ? 'Photo tour made from this sample listing\'s photos, not filmed footage. It has no sound. Book a viewing to see the home in person.'
          : 'Video supplied by the landlord. The inspector compares the premises with it on site.'}
      </figcaption>
    </figure>
  );
}
