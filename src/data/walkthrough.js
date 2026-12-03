// The walkthrough video's scenes. The captions file (public/assets/walkthrough/
// walkthrough.en.vtt) and the on-page transcript are both made from this text,
// so each caption describes what is on screen at that point in the recording.
// `start` is where the scene begins in the video, in seconds.
export const WALKTHROUGH_SCENES = [
  {
    start: 4.3,
    title: 'The problem',
    caption: 'Finding a rental can be risky. Fake listings, unverified agents and duplicate adverts can cost renters money before they see a home.',
  },
  {
    start: 12.5,
    title: 'Discover rentals',
    caption: 'Renters browse listings. Each card shows whether the home was inspected and how much advance the landlord asks for.',
  },
  {
    start: 19.2,
    title: 'Search and filter',
    caption: 'Filters narrow the results by area, price, property type, bedrooms, verification status and risk level.',
  },
  {
    start: 29.4,
    title: 'Examine a property',
    caption: 'A listing shows its photos, also in full screen, and a video tour, with the rent, the advance requested and the amenities. The map shows the neighbourhood, not the exact address.',
  },
  {
    start: 55.9,
    title: 'Understand verification',
    caption: 'The trust report explains the score, and every deduction has a visible reason. The score is not a guarantee of safety.',
  },
  {
    start: 61.9,
    title: 'Review the landlord',
    caption: "Renters see whether an inspector checked the landlord's identity in person, with ratings and tenant feedback.",
  },
  {
    start: 68.2,
    title: 'Request a viewing',
    caption: 'A signed-in renter sends a viewing request with a preferred date and a message. RentSafe does not take payments or hold money.',
  },
  {
    start: 81.8,
    title: 'Inspect and verify',
    caption: "An inspector ticks the five on-site checks, confirms the landlord's Ghana Card in person and writes notes. An administrator then makes the final decision.",
  },
  {
    start: 119.2,
    title: 'RentSafe Ghana',
    caption: 'RentSafe Ghana: inspected rentals with a clear record of what was checked. This recording uses sample data.',
  },
];

export const WALKTHROUGH_DURATION_SECONDS = 124.6;

export const WALKTHROUGH_VIDEO = {
  mp4: '/assets/walkthrough/walkthrough.mp4',
  webm: '/assets/walkthrough/walkthrough.webm',
  poster: '/assets/walkthrough/walkthrough-poster.jpg',
  captions: '/assets/walkthrough/walkthrough.en.vtt',
};
