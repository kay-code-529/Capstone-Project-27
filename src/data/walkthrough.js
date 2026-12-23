// The walkthrough video's scenes. The narration, the captions file
// (public/assets/walkthrough/walkthrough.en.vtt) and these captions are the same
// words, so each one describes what is on screen at that point in the recording.
// `start` is where the scene begins in the video, in seconds.
export const WALKTHROUGH_SCENES = [
  {
    start: 4.0,
    title: 'The problem',
    caption: 'Finding a rental in Accra can be risky. Fake listings, unverified agents and duplicate adverts can cost renters money before they ever see a home.',
  },
  {
    start: 17.7,
    title: 'Walk into a verified home',
    caption: 'On the homepage, scroll to walk into a sample home. At each stop, from the street to the bedroom, you see what a RentSafe inspector confirmed there.',
  },
  {
    start: 33.5,
    title: 'Explore by area',
    caption: 'Explore by area opens each neighbourhood with verified homes. Each panel shows how many homes are listed there and the lowest monthly rent, and links straight to them.',
  },
  {
    start: 47.8,
    title: 'Discover rentals',
    caption: 'On Browse, each card shows whether the home was inspected, its trust score, and how much advance the landlord asks for. Cards tilt toward the pointer as you compare homes.',
  },
  {
    start: 61.1,
    title: 'Search and filter',
    caption: 'Filters narrow the results by area, price, property type, bedrooms, verification status and risk level.',
  },
  {
    start: 71.3,
    title: 'Examine a property',
    caption: "Opening a listing, the renter steps through the photos, views them in full screen, and plays the listing's own video tour. The page shows the rent, the advance requested and the amenities. The map shows the neighbourhood, not the exact address.",
  },
  {
    start: 97.6,
    title: 'Understand verification',
    caption: 'The trust report explains the score, and every deduction has a visible reason. The score is not a guarantee of safety.',
  },
  {
    start: 107.1,
    title: 'Review the landlord',
    caption: "Renters see whether an inspector checked the landlord's identity in person, with ratings and tenant feedback.",
  },
  {
    start: 116.0,
    title: 'Request a viewing',
    caption: 'A signed-in renter sends a viewing request with a preferred date and a message. RentSafe does not take payments or hold money.',
  },
  {
    start: 128.7,
    title: 'Inspect on site',
    caption: "An inspector opens a listing from the queue, ticks the five on-site checks, confirms the landlord's Ghana Card in person, and writes notes before sending it on.",
  },
  {
    start: 149.2,
    title: 'Final decision',
    caption: 'An administrator then reviews the evidence and any policy alerts, and makes the final decision on whether the listing is verified.',
  },
  {
    start: 160.3,
    title: 'RentSafe Ghana',
    caption: 'RentSafe Ghana. Inspected rentals, with a clear record of what was checked. This recording uses sample data.',
  },
];

export const WALKTHROUGH_DURATION_SECONDS = 171.8;

export const WALKTHROUGH_VIDEO = {
  mp4: '/assets/walkthrough/walkthrough.mp4',
  webm: '/assets/walkthrough/walkthrough.webm',
  poster: '/assets/walkthrough/walkthrough-poster.jpg',
  captions: '/assets/walkthrough/walkthrough.en.vtt',
};
