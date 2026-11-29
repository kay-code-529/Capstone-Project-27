import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import { useAppData } from '../../state/AppDataProvider.jsx';
import A from '../../state/actions.js';

const STAGES = ['Viewing', 'Document review', 'Deposit / handover simulation', 'Move-in confirmation'];

export default function HandoverPage() {
  const { state, dispatch } = useAppData();
  const escrow = state.escrow;

  const checks = [
    ['Water supply and pressure checked', 'water'],
    ['Prepaid electricity meter tested and reading recorded', 'meter'],
    ['Door and window locks checked', 'locks'],
    ['Walls and fixtures checked against inventory', 'inventory'],
    ['Keys and access confirmed', 'keys'],
  ];

  return (
    <DashboardLayout role="renter" title="Demo handover">
      <p>Prototype · Sample details · No real payments. This page demonstrates the handover lifecycle only.</p>

      <ol className="stack">
        {STAGES.map((stage, index) => <li key={stage} className="card"><strong>{index + 1}. {stage}</strong></li>)}
      </ol>

      <section className="card stack" style={{ marginTop: '1rem' }}>
        <h2>Escrow simulation</h2>
        <p>Status: {escrow.status}</p>
        <p>Amount: GH₵ {Number(escrow.amount || 0).toLocaleString('en-GH')} (demo)</p>
        <div className="cluster">
          {escrow.status === 'not_started' && (
            <Button onClick={() => dispatch({ type: A['ESCROW/START'], actorRole: 'renter', amount: escrow.amount || 19200 })}>Start hold simulation</Button>
          )}
          {escrow.status === 'held' && (
            <Button variant="secondary" onClick={() => dispatch({ type: A['ESCROW/FAIL'], actorRole: 'renter', error: 'connection interrupted' })}>Simulate failure</Button>
          )}
          {escrow.status === 'failed' && (
            <Button variant="secondary" onClick={() => dispatch({ type: A['ESCROW/RETRY'], actorRole: 'renter' })}>Retry</Button>
          )}
        </div>
      </section>

      <section className="card stack" style={{ marginTop: '1rem' }}>
        <h2>Walkthrough checks</h2>
        {checks.map(([label, key]) => (
          <label key={key} className="checkbox">
            <input
              type="checkbox"
              checked={!!escrow.walkthroughChecks?.[key]}
              onChange={(event) => dispatch({ type: A['ESCROW/CHECKS'], actorRole: 'renter', checks: { [key]: event.target.checked } })}
            />
            {label}
          </label>
        ))}
        <p className="form-note">Only confirm after completing your physical walkthrough. If something is wrong, report a problem instead. No real payment is involved in this prototype.</p>
        <Button onClick={() => dispatch({ type: A['ESCROW/HANDOVER'], actorRole: 'renter' })}>Confirm walkthrough and move-in</Button>
      </section>
    </DashboardLayout>
  );
}
