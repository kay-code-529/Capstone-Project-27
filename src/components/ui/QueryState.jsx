import { authErrorMessage } from '../../features/auth/useAuth.js';
import Button from './Button.jsx';
import ErrorState from './ErrorState.jsx';
import Skeleton from './Skeleton.jsx';

/** Loading, error and data states for one API read. */
export default function QueryState({ query, label, children }) {
  if (query.isPending) return <Skeleton label={`Loading ${label}`} />;
  if (query.isError) {
    return (
      <ErrorState
        title={`Could not load ${label}`}
        body={authErrorMessage(query.error)}
        retry={<Button variant="secondary" onClick={() => query.refetch()}>Try again</Button>}
      />
    );
  }
  const total = query.data?.pagination?.totalItems ?? 0;
  const shown = query.data?.data?.length ?? 0;
  return (
    <>
      {children(query.data)}
      {total > shown && <p className="form-note">Showing the first {shown} of {total}.</p>}
    </>
  );
}
