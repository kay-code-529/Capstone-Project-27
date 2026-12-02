import { useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import ActionError from '../../components/ui/ActionError.jsx';
import Button from '../../components/ui/Button.jsx';
import QueryState from '../../components/ui/QueryState.jsx';
import {
  useConfirmHandover,
  useSaveWalkthrough,
  useSimulations,
  useStartSimulation,
} from '../../features/renter/useHandover.js';
import { useViewingRequests } from '../../features/viewingRequests/useViewingRequests.js';
import { formatRent } from '../../utils/propertyUtils.js';

const STAGES = ['Deposit held', 'Inspection / walkthrough', 'Move-in and keys confirmed', 'Simulated release'];
const OPEN = ['deposit_held', 'walkthrough_in_progress'];
const STATUS = {
  not_started: 'Not started',
  deposit_held: 'Held in demo escrow',
  walkthrough_in_progress: 'Walkthrough saved',
  move_in_confirmed: 'Move-in confirmed',
  funds_released: 'Funds released • Demo only',
  failed: 'Deposit simulation failed',
};

function Walkthrough({ simulation }) {
  const save = useSaveWalkthrough();
  const confirm = useConfirmHandover();
  const [checks, setChecks] = useState(simulation.checks);
  const [error, setError] = useState('');
  const saved = simulation.status === 'walkthrough_in_progress';

  const submit = () => {
    if (!Object.values(checks).every(Boolean)) {
      setError('All five walkthrough checks are required.');
      return;
    }
    setError('');
    save.mutate({ id: simulation.id, checks });
  };

  return (
    <div className="card stack">
      <h2>Walkthrough checks</h2>
      {Object.keys(simulation.checks).map((label) => (
        <label key={label} className="checkbox">
          <input
            type="checkbox"
            checked={Boolean(checks[label])}
            disabled={saved}
            onChange={(event) => setChecks({ ...checks, [label]: event.target.checked })}
          />
          {label}
        </label>
      ))}
      <p className="form-note">Only confirm after completing your physical walkthrough. If something is wrong, report a problem instead. No real payment is involved in this prototype.</p>
      {error && <p className="field__error" role="alert">{error}</p>}
      <ActionError error={save.error || confirm.error} />
      {saved ? (
        <Button loading={confirm.isPending} onClick={() => confirm.mutate({ id: simulation.id })}>
          Confirm walkthrough and move-in
        </Button>
      ) : (
        <Button loading={save.isPending} onClick={submit}>Save walkthrough checks</Button>
      )}
    </div>
  );
}

function Simulation({ simulation }) {
  return (
    <section className="stack" aria-label={`Simulation ${simulation.reference}`}>
      <div className="card stack">
        <h2>Escrow simulation {simulation.reference}</h2>
        <p>Status: {STATUS[simulation.status] ?? simulation.status}</p>
        <p>Simulated amount: {formatRent(simulation.amount)}</p>
        {simulation.status === 'failed' && (
          <p>The demo deposit could not be recorded. No real money was moved.</p>
        )}
        {simulation.status === 'funds_released' && (
          <div role="status">
            <strong>Move-in complete</strong>
            <p>The demo handover is complete. The simulated funds have been released.</p>
            <p>No real transaction has taken place.</p>
          </div>
        )}
      </div>
      {OPEN.includes(simulation.status) && <Walkthrough simulation={simulation} />}
    </section>
  );
}

function StartList({ simulations }) {
  const requests = useViewingRequests();
  const start = useStartSimulation();
  const active = new Set(
    simulations
      .filter(({ status }) => !['failed', 'not_started'].includes(status))
      .map(({ propertyId }) => propertyId),
  );

  return (
    <section className="card stack" aria-labelledby="start-heading">
      <h2 id="start-heading">Start a simulation</h2>
      <ActionError error={start.error} />
      <QueryState query={requests} label="confirmed viewings">
        {({ data }) => {
          const homes = new Map(
            data
              .filter(({ status, property }) => status === 'confirmed' && property && !active.has(property.id))
              .map(({ property }) => [property.id, property]),
          );
          if (homes.size === 0) return <p>A handover can start once a landlord has confirmed your viewing.</p>;
          return [...homes.values()].map((property) => (
            <div key={property.id} className="cluster">
              <span>{property.title}</span>
              <Button loading={start.isPending} onClick={() => start.mutate(property.id)}>
                Start hold simulation
              </Button>
            </div>
          ));
        }}
      </QueryState>
    </section>
  );
}

export default function HandoverPage() {
  const simulations = useSimulations();

  return (
    <DashboardLayout role="renter" title="Demo handover">
      <p>Demonstration only. No real money is involved. This page demonstrates the handover lifecycle only.</p>
      <ol className="stack">
        {STAGES.map((stage) => <li key={stage}>{stage}</li>)}
      </ol>
      <QueryState query={simulations} label="handover simulations">
        {({ data }) => (
          <div className="stack">
            <StartList simulations={data} />
            {data.map((simulation) => <Simulation key={simulation.id} simulation={simulation} />)}
          </div>
        )}
      </QueryState>
    </DashboardLayout>
  );
}
