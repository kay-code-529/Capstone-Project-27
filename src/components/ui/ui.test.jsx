import { render, screen } from '@testing-library/react';
import Button from './Button.jsx';
import Field from './Field.jsx';
import Modal from './Modal.jsx';

test('button exposes loading state and cannot be clicked while loading', () => {
  const onClick = vi.fn();
  render(<Button loading onClick={onClick}>Search</Button>);
  const button = screen.getByRole('button', { name: /search/i });
  expect(button).toBeDisabled();
});

test('field associates label, hint and error', () => {
  render(
    <Field label="Email address" htmlFor="email" hint="Use your registered email" error="Required">
      <input id="email" />
    </Field>,
  );
  expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
  expect(screen.getByText(/use your registered email/i)).toBeInTheDocument();
  expect(screen.getByText(/required/i)).toBeInTheDocument();
});

test('modal is labelled and closes via button', () => {
  const onClose = vi.fn();
  render(<Modal open onClose={onClose} title="Request a viewing">Body</Modal>);
  expect(screen.getByRole('dialog', { name: /request a viewing/i })).toBeInTheDocument();
  screen.getByRole('button', { name: /close/i }).click();
  expect(onClose).toHaveBeenCalled();
});
