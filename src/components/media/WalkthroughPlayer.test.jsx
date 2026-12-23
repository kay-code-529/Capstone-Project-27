import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import WalkthroughPlayer, { SCENES } from './WalkthroughPlayer.jsx';
import PropertyVideoTour from './PropertyVideoTour.jsx';
import AreaMap from './AreaMap.jsx';

describe('media components', () => {
  test('a sample photo tour plays and says it is made from photos, not filmed', () => {
    const { container } = render(<PropertyVideoTour property={{ id: 'RS-1', title: 'Demo', images: [{ src: '/assets/photos/a.jpg' }], media: [{ kind: 'video', url: '/assets/tours/RS-1.mp4', mimeType: 'video/mp4' }] }} />);
    expect(container.querySelector('source')).toHaveAttribute('src', '/assets/tours/RS-1.mp4');
    expect(container.querySelector('video')).toHaveAttribute('poster', '/assets/photos/a.jpg');
    expect(screen.getByText(/made from this sample listing's photos, not filmed footage/i)).toBeInTheDocument();
  });

  test('property video tour says when no footage was supplied', () => {
    render(<PropertyVideoTour property={{ title: 'Demo', media: [{ kind: 'video', url: null }] }} />);
    expect(screen.getByText(/has not supplied a video tour/i)).toBeInTheDocument();
  });

  test('area map names the area and links out without the address', () => {
    render(<AreaMap area="East Legon" />);
    expect(screen.getByRole('link', { name: /openstreetmap/i })).toHaveAttribute('href', expect.stringContaining('East%20Legon'));
    expect(screen.getByText(/not the exact location/i)).toBeInTheDocument();
  });
});

describe('walkthrough video', () => {
  test('has twelve scenes in order, from the problem to the brand line', () => {
    expect(SCENES).toHaveLength(12);
    expect(SCENES.map((scene) => scene.start)).toEqual([...SCENES.map((scene) => scene.start)].sort((a, b) => a - b));
    expect(SCENES[0].title).toBe('The problem');
    expect(SCENES[1].title).toBe('Walk into a verified home');
    expect(SCENES[11].caption).toMatch(/clear record of what was checked/i);
  });

  test('is a real narrated video with optional captions, controls and no autoplay', () => {
    const { container } = render(<WalkthroughPlayer />);
    const video = container.querySelector('video');
    expect(video).toHaveAttribute('controls');
    expect(video).not.toHaveAttribute('autoplay');
    expect(video).toHaveAttribute('poster', '/assets/walkthrough/walkthrough-poster.jpg');
    const sources = [...container.querySelectorAll('source')];
    expect(sources.map((source) => source.getAttribute('type'))).toEqual(['video/mp4', 'video/webm']);
    expect(sources[0]).toHaveAttribute('src', '/assets/walkthrough/walkthrough.mp4');
    const track = container.querySelector('track');
    expect(track).toHaveAttribute('kind', 'captions');
    expect(track).toHaveAttribute('srclang', 'en');
    expect(track).not.toHaveAttribute('default');
    expect(video).toHaveAttribute('aria-label', expect.stringMatching(/screen recording using sample listings, with spoken narration/i));
    expect(screen.queryByText(/captions are on by default/i)).not.toBeInTheDocument();
  });

  test('has no scene list or transcript beside the video', () => {
    render(<WalkthroughPlayer />);
    expect(screen.queryByRole('list', { name: /walkthrough scenes/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/read the transcript/i)).not.toBeInTheDocument();
  });

  test('replay restarts the video', () => {
    const play = vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const { container } = render(<WalkthroughPlayer />);
    const video = container.querySelector('video');
    video.currentTime = 40;
    fireEvent.click(screen.getByRole('button', { name: /replay/i }));
    expect(video.currentTime).toBe(0);
    expect(play).toHaveBeenCalled();
    play.mockRestore();
  });

  test('offers a download link if the video cannot play', () => {
    const { container } = render(<WalkthroughPlayer />);
    fireEvent.error(container.querySelector('video'));
    expect(screen.getByText(/could not be played/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /download it as mp4/i })).toHaveAttribute('href', '/assets/walkthrough/walkthrough.mp4');
  });
});
