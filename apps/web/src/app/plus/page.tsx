import { renderInformationPage } from '@/lib/information-page';
export const dynamic = 'force-dynamic';
export default async function PlusPage() {
  return renderInformationPage(
    'Trendline Plus — demonstration',
    'Trendline Plus is a server-enforced premium-content foundation. Payments are not enabled in Phase 06.',
    <>
      <h2>Current demo scope</h2>
      <p>
        Premium stories expose only their headline, approved image, metadata and public excerpt
        until the API validates a qualifying entitlement. Simulated subscriptions are accepted only
        outside production.
      </p>
      <h2>No payment collection</h2>
      <p>
        Trendline does not collect card details or activate Stripe, PayPal or another live billing
        provider in this phase.
      </p>
    </>,
  );
}
