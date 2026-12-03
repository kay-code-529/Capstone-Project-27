// Every case is a report with an issue type; the type decides its category.
// Listing problems come from renters about a listing; disputes are about a
// tenancy or a handover; support requests are about using RentSafe.
export const CASE_CATEGORIES = Object.freeze({
  listing: {
    label: 'Listing problems',
    issueTypes: ['Property does not match the listing', 'Duplicate listing', 'Suspicious payment request', 'Identity concern'],
  },
  dispute: {
    label: 'Disputes',
    issueTypes: ['Dispute about a deposit or advance', 'Dispute about the handover or condition', 'Dispute about tenancy terms'],
  },
  support: {
    label: 'Support requests',
    issueTypes: ['Account or sign-in problem', 'Question about verification', 'Other'],
  },
});

export function caseCategory(issueType) {
  const entry = Object.entries(CASE_CATEGORIES).find(([, { issueTypes }]) => issueTypes.includes(issueType));
  // Older reports were all about a listing.
  return entry ? entry[0] : 'listing';
}
