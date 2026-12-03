import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Image as ImageIcon, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import SidePanel from '../../components/layout/SidePanel.jsx';
import ActionError from '../../components/ui/ActionError.jsx';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import QueryState from '../../components/ui/QueryState.jsx';
import { useMyListing, useSubmitListing } from '../../features/landlord/useListings.js';
import { validateListingDraft } from '../../utils/validation.js';

const EMPTY = {
  title: '',
  type: 'Apartment / Flat',
  bedrooms: 2,
  bathrooms: 1,
  area: '',
  address: '',
  monthlyRent: '',
  advanceMonths: 6,
  declaration: false,
};

// The status an editable listing moves to when it is sent for review.
const NEXT_STATUS = { draft: 'submitted', changes_requested: 'resubmitted' };

function draftFrom(listing) {
  if (!listing) return EMPTY;
  return {
    ...EMPTY,
    title: listing.title,
    type: listing.type,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    area: listing.area ?? '',
    address: listing.addressLabel ?? '',
    monthlyRent: listing.monthlyRent,
    advanceMonths: listing.advanceMonths,
  };
}

function PhotoSlots({ stored, photos, onRemove }) {
  const previews = useMemo(() => photos.map((file) => URL.createObjectURL?.(file)), [photos]);
  useEffect(() => () => previews.forEach((url) => url && URL.revokeObjectURL(url)), [previews]);
  const empty = Math.max(0, 4 - stored.length - photos.length);

  return (
    <ul className="photo-slots">
      {stored.map((item, index) => (
        <li key={item.id ?? index}>{item.url ? <img src={item.url} alt={`Saved photo ${index + 1}`} /> : 'Saved photo'}</li>
      ))}
      {photos.map((file, index) => (
        <li key={`${file.name}-${index}`}>
          {previews[index] && <img src={previews[index]} alt="" />}
          <span className="photo-slots__name">{file.name}</span>
          <button type="button" aria-label={`Remove ${file.name}`} onClick={() => onRemove(file)}><X size={16} aria-hidden="true" /></button>
        </li>
      ))}
      {Array.from({ length: empty }, (_, index) => (
        <li key={`empty-${index}`} className="is-empty"><ImageIcon size={20} aria-hidden="true" /> Photo needed</li>
      ))}
    </ul>
  );
}

function ListingForm({ listing }) {
  const navigate = useNavigate();
  const submitListing = useSubmitListing();
  const [draft, setDraft] = useState(() => draftFrom(listing));
  const [photos, setPhotos] = useState([]);
  const [video, setVideo] = useState(null);
  const [errors, setErrors] = useState({});
  const set = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const stored = (listing?.media ?? []).filter((item) => item.kind === 'photo');
  const storedVideo = (listing?.media ?? []).find((item) => item.kind === 'video');
  const photoCount = stored.length + photos.length;

  const steps = [
    ['Details', draft.title.trim() && draft.area.trim()],
    ['Pricing', Number(draft.monthlyRent) > 0 && Number(draft.advanceMonths) > 0],
    ['Photos', photoCount >= 4],
    ['Declaration', draft.declaration],
  ];

  const submit = (event) => {
    event.preventDefault();
    const result = validateListingDraft({ ...draft, photos: [...stored, ...photos], video });
    setErrors(result.errors);
    if (!result.valid) return;

    const values = {
      title: draft.title.trim(),
      type: draft.type,
      area: draft.area.trim(),
      ...(draft.address.trim() ? { addressLabel: draft.address.trim() } : {}),
      monthlyRent: Number(draft.monthlyRent),
      bedrooms: Number(draft.bedrooms),
      bathrooms: Number(draft.bathrooms),
      advanceMonths: Number(draft.advanceMonths),
    };
    submitListing.mutate(
      { id: listing?.id, values, photos, video, status: NEXT_STATUS[listing?.status ?? 'draft'] },
      { onSuccess: (id) => navigate(`/landlord/listings/${id}`) },
    );
  };

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <ol className="stepper" aria-label="Listing progress">
        {steps.map(([label, done]) => (
          <li key={label} className={done ? 'is-done' : ''}>{label}{done && <span className="visually-hidden"> (complete)</span>}</li>
        ))}
      </ol>
      <section className="card stack">
        <h2>1. Property Details</h2>
        <Field label="Listing Title" htmlFor="title" error={errors.title}><input id="title" maxLength={140} value={draft.title} onChange={(e) => set('title', e.target.value)} /></Field>
        <Field label="Property Type" htmlFor="type" error={errors.type}>
          <select id="type" value={draft.type} onChange={(e) => set('type', e.target.value)}>
            <option>Apartment / Flat</option><option>Self-Contained House</option><option>Studio / Chamber & Hall</option>
          </select>
        </Field>
        <div className="grid-2">
          <Field label="Bedrooms" htmlFor="bedrooms" error={errors.bedrooms}><input id="bedrooms" type="number" min="1" max="10" value={draft.bedrooms} onChange={(e) => set('bedrooms', e.target.value)} /></Field>
          <Field label="Bathrooms" htmlFor="bathrooms" error={errors.bathrooms}><input id="bathrooms" type="number" min="1" max="10" value={draft.bathrooms} onChange={(e) => set('bathrooms', e.target.value)} /></Field>
        </div>
        <Field label="Area / Locality" htmlFor="area" error={errors.area}><input id="area" maxLength={100} value={draft.area} onChange={(e) => set('area', e.target.value)} /></Field>
        <Field label="Street / Landmark Address" htmlFor="address"><input id="address" maxLength={160} value={draft.address} onChange={(e) => set('address', e.target.value)} /></Field>
      </section>

      <section className="card stack">
        <h2>2. Rental Pricing &amp; Advance</h2>
        <Field label="Monthly Rent (GH₵)" htmlFor="rent" error={errors.monthlyRent}><input id="rent" type="number" min="1" value={draft.monthlyRent} onChange={(e) => set('monthlyRent', e.target.value)} /></Field>
        <Field label="Advance Months Requested" htmlFor="advance" error={errors.advanceMonths}><input id="advance" type="number" min="1" max="60" value={draft.advanceMonths} onChange={(e) => set('advanceMonths', e.target.value)} /></Field>
        {Number(draft.advanceMonths) > 6 && <p className="field__error" role="status"><strong>Advance policy flag</strong>: RentSafe policy: up to 6 months advance. Any request above 6 months is flagged for review before verification.</p>}
      </section>

      <section className="card stack">
        <h2>3. Photos</h2>
        <p>{photoCount} of 4 added</p>
        <Field label="Property photos" htmlFor="photos" hint="At least 4 photos required: exterior, living room, bedroom, and bathroom. PNG, JPG up to 10MB each" error={errors.photos}>
          <input id="photos" type="file" accept=".png,.jpg,.jpeg,.webp" multiple onChange={(e) => {
            const added = Array.from(e.target.files ?? []);
            setPhotos((current) => [...current, ...added]);
            e.target.value = '';
          }} />
        </Field>
        <PhotoSlots stored={stored} photos={photos} onRemove={(file) => setPhotos((current) => current.filter((item) => item !== file))} />
      </section>

      <section className="card stack">
        <h2>4. Video tour (optional)</h2>
        <p className="form-note">A short walk-through of the rooms helps renters understand the layout. MP4, WebM or MOV, up to 10 MB. Renters see it once the listing is verified.</p>
        {storedVideo && !video && <p>A video tour is already saved for this listing.</p>}
        <Field label="Video tour" htmlFor="video" error={errors.video}>
          <input id="video" type="file" accept=".mp4,.webm,.mov" onChange={(e) => { setVideo(e.target.files?.[0] ?? null); e.target.value = ''; }} />
        </Field>
        {video && (
          <p className="file-list">
            <span>{video.name} ({Math.round(video.size / 1024 / 102.4) / 10} MB)</span>{' '}
            <button type="button" className="link-button" onClick={() => setVideo(null)}>Remove</button>
          </p>
        )}
      </section>

      <section className="card stack">
        <h2>5. Landlord identity and declaration</h2>
        <p>Bring your Ghana Card (or passport) to the inspection. The inspector checks it in person against your account name. RentSafe records only that the check happened; it never asks for or stores the card number.</p>
        <label className="checkbox"><input type="checkbox" checked={draft.declaration} onChange={(e) => set('declaration', e.target.checked)} /> I certify that I am the legal owner or authorized representative of this property, and I consent to an on-site physical inspection by a RentSafe inspector.</label>
        {errors.declaration && <p className="field__error" role="alert">{errors.declaration}</p>}
      </section>

      {Object.keys(errors).length > 0 && <p className="field__error" role="alert">Complete required details before submitting.</p>}
      <ActionError error={submitListing.error} />
      {submitListing.isError && submitListing.draftSaved && (
        <p>Your listing draft is safe. Submit again to send what is missing.</p>
      )}
      <Button type="submit" loading={submitListing.isPending}>
        {listing?.status === 'changes_requested' ? 'Save corrections and send' : 'Submit for inspection'}
      </Button>
    </form>
  );
}

function EditListing({ id }) {
  const query = useMyListing(id);
  return (
    <QueryState query={query} label="this listing">
      {(listing) => (NEXT_STATUS[listing.status] ? <ListingForm listing={listing} /> : (
        <div className="card stack">
          <p>This listing cannot be edited while it is in this state.</p>
          <div><Link className="btn btn--secondary" to={`/landlord/listings/${id}`}>Track my listing</Link></div>
        </div>
      ))}
    </QueryState>
  );
}

export default function ListingFormPage() {
  const [params] = useSearchParams();
  const editId = params.get('edit');

  return (
    <DashboardLayout
      role="landlord"
      eyebrow="Landlord / Submit"
      title="List a property"
      lead="Tell us about the home. An inspector will check these details in person."
      aside={<SidePanel title="What happens next" lines={['Your listing goes to an inspector, not straight to the public site.', 'If something needs fixing, you will see the reason and can resubmit.', 'A listing in review or already verified cannot be edited.']} />}
    >
      {editId ? <EditListing key={editId} id={editId} /> : <ListingForm key="new" />}
    </DashboardLayout>
  );
}
