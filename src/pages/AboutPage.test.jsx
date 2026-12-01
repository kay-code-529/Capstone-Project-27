import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, test } from 'vitest';
import AboutPage from './AboutPage.jsx';
import App from '../App.jsx';

const OFFICIAL_MEMBERS = [
  {
    role: 'Project Manager',
    responsibility:
      'Scope, milestones, coordination, delivery tracking, stakeholder communication',
    name: 'Kwaku Adu Sarfo',
  },
  {
    role: 'Assistant Project Manager',
    responsibility: 'Supporting coordination and delivery tracking',
    name: 'Emmanuella Boadi Kwarteng',
  },
  {
    role: 'Assistant QA Engineer',
    responsibility: 'Supporting test execution and bug logging',
    name: 'Turkson Nana',
  },
  {
    role: 'Front-End Developer',
    responsibility: 'React implementation, routing, state, UI behaviour, integration',
    name: 'Ofori-Addo Roseline Adobea',
  },
  {
    role: 'Research and Documentation Lead',
    responsibility: 'Research, documentation quality, evidence and reporting',
    name: 'Innocentia Dede Addobea',
  },
  {
    role: 'Front-End Developer',
    responsibility: 'React implementation and integration',
    name: 'Kelvin Anaba Apodi',
  },
  {
    role: 'Front-End Developer',
    responsibility: 'React implementation and integration',
    name: 'Abena Kwaduaa Boakye',
  },
  {
    role: 'Quality Assurance Engineer',
    responsibility: 'Test planning, QA execution, regression checks, signoff coordination',
    name: 'Agyenim-Boateng Prince',
  },
  {
    role: 'UI/UX Designer',
    responsibility: 'Figma reference alignment, visual QA, accessibility, responsive design review',
    name: 'Fred Kofi Apprey Zanu',
  },
];

afterEach(() => {
  cleanup();
  window.history.pushState({}, '', '/');
});

test('renders all nine official members with the supplied role and responsibility', () => {
  render(
    <MemoryRouter>
      <AboutPage />
    </MemoryRouter>,
  );

  expect(screen.getAllByTestId('team-member')).toHaveLength(9);

  for (const member of OFFICIAL_MEMBERS) {
    const card = screen.getByText(member.name).closest('[data-testid="team-member"]');
    expect(card).not.toBeNull();
    expect(within(card).getByText(member.role)).toBeInTheDocument();
    expect(within(card).getByText(member.responsibility)).toBeInTheDocument();
  }
});

test('does not invent biography text for any team member', () => {
  const { container } = render(
    <MemoryRouter>
      <AboutPage />
    </MemoryRouter>,
  );
  const text = container.textContent;

  expect(text).not.toMatch(/biograph/i);
  expect(text).not.toMatch(/joined the team/i);
  expect(text).not.toMatch(/years of (industry )?experience/i);
  expect(text).not.toMatch(/graduated|degree in|passionate about|hobbies/i);

  for (const card of screen.getAllByTestId('team-member')) {
    const paragraphs = card.querySelectorAll('p, h2, h3, h4, span');
    expect(paragraphs.length).toBeLessThanOrEqual(3);
  }
});

test('marks backend, database and security ownership as PM to assign', () => {
  render(
    <MemoryRouter>
      <AboutPage />
    </MemoryRouter>,
  );

  expect(screen.getByText('Backend / Database / Security')).toBeInTheDocument();
  expect(screen.getByText('PM to assign')).toBeInTheDocument();
  expect(
    screen.getByText(/not attributed to an unlisted team member/i),
  ).toBeInTheDocument();
});

test('the /about route renders the team page inside the public layout', async () => {
  window.history.pushState({}, '', '/about');
  render(<App />);

  expect(await screen.findByRole('heading', { name: /the team behind rentsafe ghana/i })).toBeInTheDocument();
  expect(screen.getByText('Kwaku Adu Sarfo')).toBeInTheDocument();
  expect(screen.getByRole('banner')).toBeInTheDocument();
  expect(screen.getByRole('contentinfo')).toBeInTheDocument();
});
