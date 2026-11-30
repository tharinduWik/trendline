import { renderInformationPage } from '@/lib/information-page';
export const dynamic = 'force-dynamic';
export default async function ContactPage() {
  return renderInformationPage(
    'Contact Trendline',
    'A public newsroom contact address and operational response process have not yet been approved.',
    <>
      <h2>Before launch</h2>
      <p>
        The operator must configure verified editorial, corrections, privacy and copyright contact
        channels. Trendline does not display placeholder addresses or invented social accounts.
      </p>
    </>,
  );
}
