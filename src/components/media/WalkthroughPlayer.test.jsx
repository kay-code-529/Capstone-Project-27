import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import WalkthroughPlayer, { SCENES, SCENE_DURATION_MS } from './WalkthroughPlayer.jsx';
import PropertyVideoTour from './PropertyVideoTour.jsx';
import AreaMap from './AreaMap.jsx';

describe('media components', () => {
  test('property video tour renders a placeholder label, not real footage claims', () => {
    render(<PropertyVideoTour property={{ title: 'Demo', videoTour: { label: 'Demonstration footage placeholder' } }} />);
    expect(screen.getByText(/video tour/i)).toBeInTheDocument();
    expect(screen.getByText(/demonstration footage|placeholder/i)).toBeInTheDocument();
  });

  test('area map renders a non-claiming placeholder', () => {
    render(<AreaMap area="East Legon" />);
    expect(screen.getByText(/Sample map placeholder/i)).toBeInTheDocument();
    expect(screen.getByText(/not exact location/i)).toBeInTheDocument();
  });
});

describe('nine-scene walkthrough', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = originalMatchMedia;
  });

  const click = (name) => fireEvent.click(screen.getByRole('button', { name }));
  const advance = (ms) => act(() => { vi.advanceTimersByTime(ms); });
  const expectScene = (n) =>
    expect(screen.getByRole('heading', { name: new RegExp(`^scene ${n} `, 'i') })).toBeInTheDocument();

  function reduceMotion() {
    window.matchMedia = (query) => ({
      matches: query.includes('reduce'),
      media: query,
      addEventListener() {},
      removeEventListener() {},
    });
  }

  test('has nine scenes from the fraud problem to the brand line', () => {
    expect(SCENES).toHaveLength(9);
    expect(SCENES[0].caption).toMatch(/rental fraud/i);
    expect(SCENES[8].caption).toMatch(/A verified rental platform prototype\. Sample data for a student project\.$/);
  });

  test('is labelled a storyboard, not finished video', () => {
    render(<WalkthroughPlayer />);
    expect(screen.getByText(/demonstration storyboard — not finished video/i)).toBeInTheDocument();
  });

  test('play, pause and replay update the scene', () => {
    render(<WalkthroughPlayer />);
    expectScene(1);
    advance(SCENE_DURATION_MS * 2);
    expectScene(1);
    click(/play walkthrough/i);
    advance(SCENE_DURATION_MS);
    expectScene(2);
    click(/pause walkthrough/i);
    advance(SCENE_DURATION_MS * 3);
    expectScene(2);
    click(/replay/i);
    expectScene(1);
    advance(SCENE_DURATION_MS);
    expectScene(2);
  });

  test('stops on scene nine and can play again from the start', () => {
    render(<WalkthroughPlayer />);
    click(/play walkthrough/i);
    for (let i = 0; i < 12; i += 1) advance(SCENE_DURATION_MS);
    expectScene(9);
    click(/play walkthrough/i);
    expectScene(1);
  });

  test('previous, next and arrow keys step through scenes', () => {
    render(<WalkthroughPlayer />);
    expect(screen.getByRole('button', { name: /previous scene/i })).toBeDisabled();
    click(/next scene/i);
    expectScene(2);
    const player = screen.getByRole('region', { name: /walkthrough/i });
    fireEvent.keyDown(player, { key: 'ArrowRight' });
    expectScene(3);
    fireEvent.keyDown(player, { key: 'ArrowLeft' });
    expectScene(2);
    fireEvent.keyDown(player, { key: 'End' });
    expectScene(9);
    fireEvent.keyDown(player, { key: 'Home' });
    expectScene(1);
  });

  test('the transcript contains all nine captions', () => {
    render(<WalkthroughPlayer />);
    const items = within(screen.getByRole('list', { name: /transcript/i, hidden: true }))
      .getAllByRole('listitem', { hidden: true });
    expect(items).toHaveLength(9);
    SCENES.forEach((scene, index) => expect(items[index]).toHaveTextContent(scene.caption));
  });

  test('reduced motion never auto-advances but stays navigable', () => {
    reduceMotion();
    render(<WalkthroughPlayer />);
    expect(screen.queryByRole('button', { name: /play walkthrough/i })).not.toBeInTheDocument();
    click(/replay/i);
    advance(SCENE_DURATION_MS * 5);
    expectScene(1);
    click(/next scene/i);
    expectScene(2);
  });
});
