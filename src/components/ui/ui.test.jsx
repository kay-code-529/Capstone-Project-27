import { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Button from './Button.jsx';
import Field from './Field.jsx';
import Modal from './Modal.jsx';
import StatusPill from './StatusPill.jsx';
import Tabs from './Tabs.jsx';
import Select from './Select.jsx';
import Tooltip from './Tooltip.jsx';
import EmptyState from './EmptyState.jsx';
import ErrorState from './ErrorState.jsx';
import DataTable from './DataTable.jsx';
import AuthLayout from '../layout/AuthLayout.jsx';

beforeAll(() => {
  if (!window.ResizeObserver) {
    window.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = vi.fn();
  if (!Element.prototype.hasPointerCapture) Element.prototype.hasPointerCapture = vi.fn(() => false);
  if (!Element.prototype.setPointerCapture) Element.prototype.setPointerCapture = vi.fn();
  if (!Element.prototype.releasePointerCapture) Element.prototype.releasePointerCapture = vi.fn();
  if (!window.PointerEvent) window.PointerEvent = window.MouseEvent;
});

test('loading button exposes aria-busy and cannot be clicked while loading', () => {
  const onClick = vi.fn();
  render(<Button loading onClick={onClick}>Search</Button>);
  const button = screen.getByRole('button', { name: /search/i });
  expect(button).toHaveAttribute('aria-busy', 'true');
  expect(button).toBeDisabled();
});

test('field associates label, hint, error and external description', () => {
  render(
    <>
      <Field label="Email address" htmlFor="email" hint="Use your registered email" error="Required" describedBy="email-extra">
        <input id="email" />
      </Field>
      <p id="email-extra">Extra guidance</p>
    </>,
  );
  const input = screen.getByLabelText(/email address/i);
  expect(screen.getByText(/use your registered email/i)).toBeInTheDocument();
  expect(input).toHaveAttribute('aria-invalid', 'true');
  expect(input.getAttribute('aria-describedby')).toContain('email-hint');
  expect(input.getAttribute('aria-describedby')).toContain('email-error');
  expect(input.getAttribute('aria-describedby')).toContain('email-extra');
  const alert = screen.getByRole('alert');
  expect(alert).toHaveTextContent('Required');
  expect(alert).toHaveAttribute('id', 'email-error');
});

test('modal is labelled and closes via button', () => {
  const onClose = vi.fn();
  render(<Modal open onClose={onClose} title="Request a viewing">Body</Modal>);
  expect(screen.getByRole('dialog', { name: /request a viewing/i })).toBeInTheDocument();
  screen.getByRole('button', { name: /close/i }).click();
  expect(onClose).toHaveBeenCalled();
});

function ModalHarness({ onClose }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Open viewing request</button>
      <Modal
        open={open}
        onClose={() => {
          setOpen(false);
          onClose();
        }}
        title="Request a viewing"
      >
        Body
      </Modal>
    </>
  );
}

test('modal closes on Escape and returns focus to its trigger', async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  render(<ModalHarness onClose={onClose} />);
  const trigger = screen.getByRole('button', { name: /open viewing request/i });
  await user.click(trigger);
  expect(screen.getByRole('dialog', { name: /request a viewing/i })).toBeInTheDocument();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(onClose).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(trigger).toHaveFocus());
});

test('status pill conveys state with text and semantic tone', () => {
  render(<StatusPill status="verified" />);
  expect(screen.getByText('Verified')).toHaveClass('status-pill--green');
});

test('tabs expose keyboard-selectable panels', async () => {
  const user = userEvent.setup();
  render(
    <Tabs
      items={[
        { value: 'overview', label: 'Overview', content: <p>Physical on-site inspection completed.</p> },
        { value: 'trust', label: 'Trust report', content: <p>Audit factors shown with this rating.</p> },
      ]}
      defaultValue="overview"
    />,
  );
  const tabs = screen.getAllByRole('tab');
  expect(tabs).toHaveLength(2);
  expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
  await user.click(screen.getByRole('tab', { name: /trust report/i }));
  expect(await screen.findByText(/audit factors shown with this rating/i)).toBeInTheDocument();
});

test('select has an accessible label and exposes options', async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(
    <Select
      id="property-type"
      label="Property Type"
      placeholder="All Types"
      options={[
        { value: 'apartment', label: 'Apartment' },
        { value: 'studio', label: 'Studio / Chamber & Hall' },
      ]}
      onValueChange={onValueChange}
    />,
  );
  const trigger = screen.getByRole('combobox', { name: /property type/i });
  expect(trigger).toHaveTextContent(/all types/i);
  await user.click(trigger);
  const option = await screen.findByRole('option', { name: /apartment/i });
  await user.click(option);
  expect(onValueChange).toHaveBeenCalledWith('apartment');
  await waitFor(() => expect(trigger).toHaveTextContent(/apartment/i));
});

test('tooltip reveals its explanatory content for keyboard users', async () => {
  const user = userEvent.setup({ delay: null });
  render(
    <Tooltip content="Physically inspected and ID checked.">
      <Button variant="ghost">Inspected by RentSafe</Button>
    </Tooltip>,
  );
  const trigger = screen.getByRole('button', { name: /inspected by RentSafe/i });
  await user.tab();
  expect(trigger).toHaveFocus();
  expect(await screen.findByRole('tooltip')).toHaveTextContent(/physically inspected and id checked/i);
});

test('empty state renders its recovery action', () => {
  render(
    <EmptyState
      title="No homes match yet"
      body="No verified listings match all of your current filters."
      action={<Button>Try a wider search</Button>}
    />,
  );
  expect(screen.getByRole('heading', { name: /no homes match yet/i })).toBeInTheDocument();
  expect(screen.getByText(/no verified listings match all of your current filters/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /try a wider search/i })).toBeInTheDocument();
});

test('error state exposes an alert and retry action', () => {
  render(
    <ErrorState
      title="Deposit simulation failed"
      body="The demo deposit could not be recorded. No real money was moved."
      retry={<Button>Retry simulation</Button>}
    />,
  );
  expect(screen.getByRole('alert')).toHaveTextContent(/deposit simulation failed/i);
  expect(screen.getByRole('button', { name: /retry simulation/i })).toBeInTheDocument();
});

test('data table renders an empty message for zero rows', () => {
  render(
    <DataTable
      columns={[{ key: 'title', label: 'Property' }]}
      rows={[]}
      emptyMessage="No verified listings match all of your current filters."
    />,
  );
  expect(screen.getByText(/no verified listings match all of your current filters/i)).toBeInTheDocument();
});

test('data table renders column headers and row cells', () => {
  render(
    <DataTable
      columns={[
        { key: 'title', label: 'Property' },
        { key: 'trust', label: 'Trust score' },
      ]}
      rows={[{ id: 'rs-2894', title: 'Charity Court Studio Residence', trust: '96 · Low risk' }]}
    />,
  );
  expect(screen.getByRole('columnheader', { name: /property/i })).toBeInTheDocument();
  expect(screen.getByRole('cell', { name: /charity court studio residence/i })).toBeInTheDocument();
  expect(screen.getByRole('cell', { name: /96 · low risk/i })).toBeInTheDocument();
});

test('auth layout provides a main landmark and labelled form region', () => {
  render(
    <AuthLayout
      eyebrow="RentSafe Ghana"
      title="Sign in to access your verified rental account"
      note="Prototype Environment"
    >
      <Button>Log in</Button>
    </AuthLayout>,
  );
  expect(screen.getByRole('main')).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1, name: /sign in to access your verified rental account/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
});
