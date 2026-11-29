import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import { useAppData } from '../../state/AppDataProvider.jsx';
import A from '../../state/actions.js';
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
  description: '',
  photos: [],
  idType: 'National ID',
  idNumber: '',
  declaration: false,
};

export default function ListingFormPage() {
  const { state, dispatch } = useAppData();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get('edit');
  const existing = useMemo(() => state.properties.find((item) => item.id === editId), [state.properties, editId]);
  const [draft, setDraft] = useState(() => existing ? {
    title: existing.title, type: existing.type, bedrooms: existing.bedrooms, bathrooms: existing.bathrooms,
    area: existing.area, address: existing.addressLabel, monthlyRent: existing.monthlyRent, advanceMonths: existing.advanceMonths,
    description: existing.description || '', photos: existing.images || [], idType: 'National ID', idNumber: existing.landlord?.idNumber || 'GHA-DEMO', declaration: true,
  } : EMPTY);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const set = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const advanceFlag = Number(draft.advanceMonths) > 6;

  const onPhotos = (files) => {
    const photos = Array.from(files || []).slice(0, 4).map((file) => ({ src: URL.createObjectURL(file), alt: file.name }));
    set('photos', photos);
  };

  const submit = (event) => {
    event.preventDefault();
    const result = validateListingDraft({ ...draft, photos: draft.photos });
    setErrors(result.errors);
    setSubmitted(true);
    if (!result.valid) return;

    if (existing) {
      dispatch({ type: A['LISTING/UPDATE'], actorRole: 'landlord', id: existing.id, patch: { ...draft, monthlyRent: Number(draft.monthlyRent), advanceMonths: Number(draft.advanceMonths), bedrooms: Number(draft.bedrooms), bathrooms: Number(draft.bathrooms), images: draft.photos, addressLabel: draft.address } });
      navigate(`/landlord/listings/${existing.id}`);
      return;
    }

    dispatch({ type: A['LISTING/SUBMIT'], actorRole: 'landlord', draft: { ...draft, monthlyRent: Number(draft.monthlyRent), advanceMonths: Number(draft.advanceMonths), bedrooms: Number(draft.bedrooms), bathrooms: Number(draft.bathrooms), photos: draft.photos } });
    navigate('/landlord');
  };

  return (
    <DashboardLayout role="landlord" title="List a property">
      <form className="stack" onSubmit={submit} noValidate>
        <section className="card stack">
          <h2>1. Property Details</h2>
          <Field label="Listing Title" htmlFor="title" error={errors.title}><input id="title" value={draft.title} onChange={(e) => set('title', e.target.value)} /></Field>
          <Field label="Property Type" htmlFor="type" error={errors.type}>
            <select id="type" value={draft.type} onChange={(e) => set('type', e.target.value)}>
              <option>Apartment / Flat</option><option>Self-Contained House</option><option>Studio / Chamber & Hall</option>
            </select>
          </Field>
          <div className="grid-2">
            <Field label="Bedrooms" htmlFor="bedrooms" error={errors.bedrooms}><input id="bedrooms" type="number" min="1" value={draft.bedrooms} onChange={(e) => set('bedrooms', e.target.value)} /></Field>
            <Field label="Bathrooms" htmlFor="bathrooms" error={errors.bathrooms}><input id="bathrooms" type="number" min="1" value={draft.bathrooms} onChange={(e) => set('bathrooms', e.target.value)} /></Field>
          </div>
          <Field label="Area / Locality" htmlFor="area" error={errors.area}><input id="area" value={draft.area} onChange={(e) => set('area', e.target.value)} /></Field>
          <Field label="Street / Landmark Address" htmlFor="address"><input id="address" value={draft.address} onChange={(e) => set('address', e.target.value)} /></Field>
        </section>

        <section className="card stack">
          <h2>2. Rental Pricing &amp; Advance</h2>
          <Field label="Monthly Rent (GH₵)" htmlFor="rent" error={errors.monthlyRent}><input id="rent" type="number" min="1" value={draft.monthlyRent} onChange={(e) => set('monthlyRent', e.target.value)} /></Field>
          <Field label="Advance Months Requested" htmlFor="advance" error={errors.advanceMonths}><input id="advance" type="number" min="1" value={draft.advanceMonths} onChange={(e) => set('advanceMonths', e.target.value)} /></Field>
          {advanceFlag && <p className="field__error" role="status"><strong>Advance policy flag</strong>: Demo policy: up to 6 months advance. Any request above 6 months is flagged for review before verification.</p>}
        </section>

        <section className="card stack">
          <h2>3. Photos &amp; Video</h2>
          <p>{draft.photos.length} of 4 added</p>
          <Field label="Property photos" htmlFor="photos" hint="At least 4 photos required: exterior, living room, bedroom, and bathroom. PNG, JPG up to 10MB each" error={errors.photos}>
            <input id="photos" type="file" accept="image/*" multiple onChange={(e) => onPhotos(e.target.files)} />
          </Field>
        </section>

        <section className="card stack">
          <h2>4. Landlord Identification</h2>
          <Field label="Government-Issued ID Type" htmlFor="idType" error={errors.idType}>
            <select id="idType" value={draft.idType} onChange={(e) => set('idType', e.target.value)}><option>National ID</option><option>Passport</option></select>
          </Field>
          <Field label="ID Number" htmlFor="idNumber" error={errors.idNumber}><input id="idNumber" value={draft.idNumber} onChange={(e) => set('idNumber', e.target.value)} /></Field>
          <label className="checkbox"><input type="checkbox" checked={draft.declaration} onChange={(e) => set('declaration', e.target.checked)} /> I confirm I have authority to list this property.</label>
          {errors.declaration && <p className="field__error" role="alert">{errors.declaration}</p>}
        </section>

        {submitted && Object.keys(errors).length > 0 && <p className="field__error" role="alert">Complete required details before submitting.</p>}
        <Button type="submit">{existing ? 'Save corrections and send' : 'Submit for inspection'}</Button>
      </form>
    </DashboardLayout>
  );
}
