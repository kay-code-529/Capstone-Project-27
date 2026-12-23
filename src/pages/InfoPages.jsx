import { Link } from 'react-router-dom';
import VerificationStory from '../components/marketing/VerificationStory.jsx';
import { INSPECTION_CHECKS } from '../../shared/inspection.js';
import { PHOTO_CREDITS } from '../data/photoCredits.js';
import { USES_BROWSER_STORAGE } from '../local/mode.js';

const DEDUCTIONS = [
  ['More than six months of advance rent requested', 30],
  ['Open duplicate-listing flag', 20],
  ['No completed physical inspection', 20],
  ['Landlord identity not checked in person', 15],
  ['Water and electricity not confirmed on site', 10],
  ['Unresolved renter report', 10],
  ['Rent flagged as outside the area benchmark', 5],
];

export function HowVerificationWorksPage() {
  return (
    <>
      <VerificationStory headingLevel="h1" />
      <div className="prose">
        <h2 id="inspection-standards">Inspection standards</h2>
        <p>An inspector visits the property and must record all five on-site checks, with written notes, before the listing can go to an administrator:</p>
        <ol>
          {INSPECTION_CHECKS.map(({ label, hint }) => <li key={label}><strong>{label}.</strong> {hint}</li>)}
        </ol>
        <p>The inspector also confirms seeing the landlord&apos;s Ghana Card in person. RentSafe records that the check happened, not the card number.</p>
        <p>Two platform rules block approval whatever the checklist says: an advance above six months, and an unresolved duplicate-listing flag. The inspector can attach photos or documents as evidence.</p>
        <p>If a check fails, the listing goes back to the landlord with the reason. Only an administrator can publish a listing.</p>

        <h2 id="trust-score">How the trust score is calculated</h2>
        <p>Every listing starts at 100. Points come off for what is recorded, and the listing page shows each deduction.</p>
        <table>
          <thead><tr><th scope="col">Finding</th><th scope="col">Deduction</th></tr></thead>
          <tbody>
            {DEDUCTIONS.map(([label, points]) => <tr key={label}><td>{label}</td><td>−{points}</td></tr>)}
          </tbody>
        </table>
        <p>85 and above is low risk, 60 to 84 is medium risk, and below 60 is high risk. The score is an estimate, not a guarantee of safety.</p>

        <h2>The six-month advance policy</h2>
        <p>RentSafe flags any request above six months of advance rent. This is a platform rule, not legal advice.</p>
        <p><Link className="btn btn--primary" to="/browse">Browse verified homes</Link></p>
      </div>
    </>
  );
}

export function SupportPage() {
  return (
    <div className="prose">
      <h1>Help desk</h1>
      <p>For emergencies, contact local emergency services first.</p>
      <h2>Report a problem with a listing</h2>
      <p>Renters can send a report with evidence. Each report gets a case reference, and you can follow its status.</p>
      <p><Link className="btn btn--primary" to="/renter/reports">Report a problem</Link></p>
      <h2>Before you pay anyone</h2>
      <ul>
        <li>RentSafe does not take payments, hold money or charge viewing fees.</li>
        <li>See the home in person and check the meters before you pay.</li>
        <li>Get the advance terms in writing.</li>
      </ul>
      <h2>Account problems</h2>
      <p>If you cannot sign in, <Link to="/forgot-password">reset your password</Link>.</p>
      {USES_BROWSER_STORAGE && (
        <>
          <h2 id="browser-storage">Saved in this browser only</h2>
          <ul>
            <li>Accounts, listings, requests, reports and uploaded files are kept in this browser&apos;s storage on this device.</li>
            <li>Nobody else sees them. A landlord&apos;s listing here never reaches renters on another phone or computer.</li>
            <li>Clearing this site&apos;s data in your browser deletes everything, and it cannot be recovered.</li>
            <li>Anyone using this browser profile can read and change the stored data. Do not enter real identity numbers or private documents.</li>
            <li>Email cannot be sent from here, so a password reset shows its link on screen.</li>
            <li>Inspector and administrator accounts can be created on the sign-up page.</li>
          </ul>
        </>
      )}
    </div>
  );
}

export function PhotoCreditsPage() {
  return (
    <div className="prose">
      <h1>Photo credits</h1>
      <p>
        The sample listings use real photographs from Wikimedia Commons, under the licences below. They show homes and
        rooms like the ones described; they are not photos of those sample listings. Photos of real listings come from
        their landlords and are compared with the premises at inspection.
      </p>
      <ul className="credit-list">
        {PHOTO_CREDITS.map((credit) => (
          <li key={credit.file}>
            <img src={`/assets/photos/${credit.file}`} alt="" loading="lazy" width="96" height="64" />
            <span>
              <strong>{credit.alt}</strong>
              <br />
              {credit.author}. <a href={credit.source} target="_blank" rel="noreferrer">{credit.originalTitle}</a>,{' '}
              {credit.licenseUrl ? <a href={credit.licenseUrl} target="_blank" rel="noreferrer">{credit.license}</a> : credit.license}.
              Resized to 960 px wide.
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="prose">
      <h1>Privacy &amp; terms</h1>
      <h2>What we keep</h2>
      <ul>
        <li>Your name, email, optional phone number and account type. Your password is stored only as a hash.</li>
        <li>What you do on RentSafe: saved homes, viewing requests, questions, listings, reports and the files you upload.</li>
        <li>Inspection and moderation decisions, with who made them and when.</li>
      </ul>
      <h2>Who sees it</h2>
      <ul>
        <li>A landlord sees your phone number and message when you request a viewing, and your name and email when you ask a question.</li>
        <li>Photos of a verified listing are public. Identity documents, inspection evidence and report evidence are not.</li>
        <li>Administrators see reports and moderation records.</li>
      </ul>
      {USES_BROWSER_STORAGE && (
        <p><strong>Right now RentSafe stores everything in this browser only.</strong> See the <Link to="/support#browser-storage">help desk</Link> for what that means.</p>
      )}
      <h2>Cookies</h2>
      <p>We use one cookie to keep you signed in and one to protect forms from forged requests. There are no advertising cookies.</p>
      <p>The opening intro saves one value, <code>rentsafe.intro.seen</code>, in this tab&apos;s session storage so it plays only once per visit. It is deleted when you close the tab.</p>
      <h2>Using RentSafe</h2>
      <ul>
        <li>Verification records what was checked on a given day. It lowers risk but does not guarantee a property or a person.</li>
        <li>RentSafe is not a party to your tenancy and does not handle rent, deposits or fees.</li>
        <li>The handover tool is a simulation. No real money moves.</li>
        <li>Listings marked “Sample listing” are for demonstration and cannot be rented.</li>
        <li>Landlords must list only property they own or are authorised to let.</li>
      </ul>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="prose">
      <h1>Page not found</h1>
      <p>The address may be wrong, or the page may have moved.</p>
      <p><Link className="btn btn--primary" to="/browse">Browse homes</Link></p>
    </div>
  );
}
