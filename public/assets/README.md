# RentSafe assets

- `photos/`: real photographs from Wikimedia Commons, used under the licence shown for each one (CC0, CC BY or CC BY-SA). Authors, licences and source pages are listed in `src/data/photoCredits.js` and shown in the app on `/photo-credits` and under each gallery photo. The photos illustrate the seeded sample listings; they are not photos of those properties, and the app labels the listings as samples. No AI-generated or rendered images are used; files tagged as computer-generated on Commons, and showroom or design renders, were left out.
- `walkthrough/`: the homepage product walkthrough, a screen recording of this app running on sample data and test accounts (H.264 MP4 plus a VP9 WebM fallback, 1280×720, about two minutes, no sound), its poster frame, and English captions in `walkthrough.en.vtt`. The pointer, the title cards and the scene labels were drawn over the recording; everything else is the app as it ran.
- `tours/`: one video tour per sample listing that has photos (`RS-….mp4`, H.264, 960×540, 8–16 s, no sound). Each is a slideshow of that listing's photos from `photos/`, with room labels, and says on screen that it is made from photos, not filmed. The photo credits above apply.
- `property-placeholder.svg`: shown when a listing has no photo; the app says so.

CC BY-SA photos are used unchanged apart from resizing to 960 px wide. Keep the credits if you replace or edit any photo.
