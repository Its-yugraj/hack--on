import { RegistrationPortal } from '../../components/RegistrationPortal';
import { DisabledSectionNotice, usePublicSite } from './PublicLayout';

export function RegisterPage() {
  const { bootstrap, fetchData, isSectionEnabled, secContent } = usePublicSite();

  if (!isSectionEnabled('registration')) {
    return <DisabledSectionNotice title="TEAM REGISTRATION" />;
  }

  const regContent = secContent('registration');

  return (
    <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:py-16">
      <div className="text-center mb-10">
        <div className="text-xs font-bold uppercase tracking-[0.25em] text-doom-400">
          Squad Deployment
        </div>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-doomsday-titanium">
          {regContent.heading || 'TEAM REGISTRATION'}
        </h1>
        <p className="mt-2 text-sm text-zinc-400">{regContent.subheading}</p>
      </div>

      <RegistrationPortal bootstrap={bootstrap} onRegistered={fetchData} />
    </section>
  );
}
