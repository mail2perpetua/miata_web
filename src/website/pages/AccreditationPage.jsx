import { ExternalLink, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ORGANISATIONS, STANDARDS } from '../content/academy';
import { PAGE_BANNERS } from '../content/site';
import { PageHeader } from '../layout/PageHeader';
import { WebsitePage } from '../layout/WebsitePage';
import { SectionTitle, ThemeButton } from '../sections/SectionTitle';
import { StandardsDisclaimer } from '../sections/StandardsSection';
import '../theme/home.css';
import '../theme/info-pages.css';

/** The organisation's official logo when MIATA has added it (academy.js `logo`), otherwise its acronym. */
function BodyMark({ org, size = 'md' }) {
  return org.logo ? (
    <span className={`accr-mark accr-mark--logo accr-mark--${size}`}>
      <img src={org.logo} alt={`${org.name} logo`} />
    </span>
  ) : (
    <span className={`accr-mark accr-mark--${size}`} aria-hidden="true">
      {org.acronym}
    </span>
  );
}

/**
 * Accreditation: the professional bodies (ARDMS, ASMIRT, SoR, HCPC) whose guidelines, standards and competency frameworks
 * MIATA's training follows, and with which graduates seek registration, accreditation or certification — with MIATA's
 * disclaimer. It does not say that these bodies accredit MIATA (see the Important Disclaimer).
 */
export default function AccreditationPage() {
  return (
    <WebsitePage title="Accreditation & Professional Bodies">
      <PageHeader title="Accreditation" banner={PAGE_BANNERS.accreditation} />

      <section className="home-section">
        <div className="container">
          <div className="home-section__head home-section__head--wide wow fadeInUp" data-wow-delay="100ms">
            <SectionTitle tagline="Accreditation" title="Professional Bodies & Registration Pathways" centered />
            <p className="home-lead">{STANDARDS.disclaimer[0]}</p>
            <p className="home-text">
              Graduates apply to these bodies themselves for professional registration, accreditation, certification or skills assessment.
              MIATA supports their applications with course certificates, academic transcripts, educational documentation and clinical
              training logs signed by authorised supervisors.
            </p>
          </div>
          <ul className="accr-logos">
            {ORGANISATIONS.map((org, i) => (
              <li key={org.acronym} className="wow fadeInUp" data-wow-delay={`${i * 100 + 100}ms`}>
                <a className="accr-logo" href={org.website} target="_blank" rel="noopener noreferrer">
                  <BodyMark org={org} size="lg" />
                  <span className="accr-logo__name">{org.name}</span>
                  <span className="accr-logo__scope">{org.scope}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="home-section home-section--soft">
        <div className="container">
          <div className="home-orgs">
            {ORGANISATIONS.map((org, i) => (
              <article key={org.acronym} className="home-org wow fadeInUp" data-wow-delay={`${(i % 2) * 100 + 100}ms`}>
                <header className="home-org__head">
                  <BodyMark org={org} />
                  <div>
                    <h2 className="home-org__name">{org.name}</h2>
                    <span className="home-org__scope">{org.scope}</span>
                  </div>
                </header>
                <div className="home-org__body">
                  <h3 className="home-org__label">About {org.acronym}</h3>
                  <p>{org.role}</p>
                  <h3 className="home-org__label">How MIATA’s training relates</h3>
                  <p>{org.reference}</p>
                </div>
                <a className="accr-org__link" href={org.website} target="_blank" rel="noopener noreferrer">
                  Visit the {org.acronym} website <ExternalLink size={15} strokeWidth={2.2} aria-hidden="true" />
                </a>
              </article>
            ))}
          </div>

          <StandardsDisclaimer />

          <p className="home-notice accr-notice">
            <Info size={20} strokeWidth={2} aria-hidden="true" />
            <span>
              Always confirm the current requirements directly with the relevant organisation before you apply.{' '}
              <Link to="/#certification">How graduates pursue these pathways</Link> ·{' '}
              <Link to="/#disclaimer">Read the Important Disclaimer</Link>
            </span>
          </p>

          <div className="accr-cta">
            <ThemeButton as={Link} to="/courses">
              Explore the Programme
            </ThemeButton>
            <ThemeButton as={Link} to="/apply" secondary>
              Apply Now
            </ThemeButton>
          </div>
        </div>
      </section>
    </WebsitePage>
  );
}
