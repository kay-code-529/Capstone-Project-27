import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import WalkthroughPlayer, { SCENES, sceneAt } from './WalkthroughPlayer.jsx';
import PropertyVideoTour from './PropertyVideoTour.jsx';
import AreaMap from './AreaMap.jsx';

describe('media components', () => {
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
  test('has nine scenes in order, from the problem to the brand line', () => {
    expect(SCENES).toHaveLength(9);
    expect(SCENES.map((scene) => scene.start)).toEqual([...SCENES.map((scene) => scene.start)].sort((a, b) => a - b));
    expect(SCENES[0].title).toBe('The problem');
    expect(SCENES[8].caption).toMatch(/clear record of what was checked/i);
  });

  test('is a real video with captions, controls and no autoplay', () => {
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
    expect(screen.getByText(/screen recording of RentSafe Ghana using sample listings/i)).toBeInTheDocument();
  });

  test('the scene list sits beside the video and jumps to a scene', () => {
    const play = vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const { container } = render(<WalkthroughPlayer />);
    const list = screen.getByRole('list', { name: /walkthrough scenes/i });
    expect(within(list).getAllByRole('listitem')).toHaveLength(9);
    expect(within(screen.getByRole('list', { name: /walkthrough transcript/i })).getAllByRole('listitem')).toHaveLength(9);
    fireEvent.click(screen.getByRole('button', { name: /play from request a viewing/i }));
    expect(container.querySelector('video').currentTime).toBeCloseTo(SCENES[6].start);
    expect(play).toHaveBeenCalled();
    play.mockRestore();
  });

  test('shows the scene that is playing', () => {
    const { container } = render(<WalkthroughPlayer />);
    expect(sceneAt(0)).toBe(0);
    expect(sceneAt(SCENES[7].start + 1)).toBe(7);
    const video = container.querySelector('video');
    video.currentTime = SCENES[3].start + 0.5;
    fireEvent.timeUpdate(video);
    expect(screen.getByRole('button', { name: /play from examine a property/i }).closest('li')).toHaveAttribute('aria-current', 'step');
  });

  test('falls back to the transcript and a download link if the video cannot play', () => {
    const { container } = render(<WalkthroughPlayer />);
    fireEvent.error(container.querySelector('video'));
    expect(screen.getByText(/could not be played/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /download it as mp4/i })).toHaveAttribute('href', '/assets/walkthrough/walkthrough.mp4');
    expect(container.querySelector('details')).toHaveAttribute('open');
  });
});
