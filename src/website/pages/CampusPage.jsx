import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarCheck, ChevronLeft, ChevronRight, Images, MapPin, MessageCircle, Phone, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CAMPUS } from '../content/campus';
import { CONTACT, PAGE_BANNERS } from '../content/site';
import { PageHeader } from '../layout/PageHeader';
import { WebsitePage } from '../layout/WebsitePage';
import { MapSection } from '../sections/ContactSections';
import { SectionTitle, ThemeButton } from '../sections/SectionTitle';
import '../theme/home.css';
import '../theme/info-pages.css';

const TOUR_WHATSAPP = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(CAMPUS.tourMessage)}`;

/** Full-size photo viewer: Escape closes it, the arrow keys move between photos. */
function Lightbox({ photos, index, onClose, onMove }) {
  const photo = photos[index];
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onMove(1);
      if (e.key === 'ArrowLeft') onMove(-1);
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, onMove]);

  return createPortal(
    <div
      className="campus-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={photo.caption}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <button type="button" className="campus-lightbox__close" onClick={onClose} aria-label="Close photo" autoFocus>
        <X size={26} aria-hidden="true" />
      </button>
      {photos.length > 1 && (
        <button
          type="button"
          className="campus-lightbox__nav campus-lightbox__nav--prev"
          onClick={() => onMove(-1)}
          aria-label="Previous photo"
        >
          <ChevronLeft size={30} aria-hidden="true" />
        </button>
      )}
      <figure className="campus-lightbox__figure">
        <img src={photo.src} alt={photo.alt ?? photo.caption} />
        <figcaption>
          {photo.caption}
          {photos.length > 1 && (
            <span className="campus-lightbox__count">
              {index + 1} / {photos.length}
            </span>
          )}
        </figcaption>
      </figure>
      {photos.length > 1 && (
        <button type="button" className="campus-lightbox__nav campus-lightbox__nav--next" onClick={() => onMove(1)} aria-label="Next photo">
          <ChevronRight size={30} aria-hidden="true" />
        </button>
      )}
    </div>,
    document.body,
  );
}

function Gallery({ photos }) {
  const [open, setOpen] = useState(null);
  if (!photos.length) {
    return (
      <div className="campus-empty">
        <Images size={34} strokeWidth={1.6} aria-hidden="true" />
        <p>Our campus photo gallery is being updated. Book a tour to see the MIATA campus in person.</p>
      </div>
    );
  }
  return (
    <>
      <ul className="campus-gallery">
        {photos.map((photo, i) => (
          <li key={photo.src} className="wow fadeInUp" data-wow-delay={`${(i % 3) * 100 + 100}ms`}>
            <button type="button" className="campus-gallery__item" onClick={() => setOpen(i)} aria-label={`View photo: ${photo.caption}`}>
              <img src={photo.src} alt={photo.alt ?? photo.caption} loading="lazy" />
              <span className="campus-gallery__caption">{photo.caption}</span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null && (
        <Lightbox
          photos={photos}
          index={open}
          onClose={() => setOpen(null)}
          onMove={(step) => setOpen((i) => (i + step + photos.length) % photos.length)}
        />
      )}
    </>
  );
}

/** Campus Photos & Tours: visit MIATA in Melbourne — photos of the campus, booking a tour, a virtual tour and the map. */
export default function CampusPage() {
  return (
    <WebsitePage title="Campus Photos & Tours">
      <PageHeader title="Campus Photos & Tours" banner={PAGE_BANNERS.campus} />

      <section className="home-section">
        <div className="container">
          <div className="campus-intro">
            <div className="wow fadeInUp" data-wow-delay="100ms">
              <SectionTitle tagline="Our Campus" title="Visit MIATA in Melbourne" />
              {CAMPUS.intro.map((paragraph) => (
                <p key={paragraph.slice(0, 30)} className="home-text">
                  {paragraph}
                </p>
              ))}
            </div>
            <aside className="campus-tour wow fadeInUp" data-wow-delay="200ms" aria-labelledby="campus-tour-title">
              <h3 className="campus-tour__title" id="campus-tour-title">
                <CalendarCheck size={22} strokeWidth={2} aria-hidden="true" />
                Book a campus tour
              </h3>
              <p className="campus-tour__line">
                <MapPin size={18} strokeWidth={2} aria-hidden="true" />
                {CONTACT.address}
              </p>
              <a className="campus-tour__line" href={`tel:${CONTACT.officeTel}`}>
                <Phone size={18} strokeWidth={2} aria-hidden="true" />
                Office {CONTACT.officePhoneSpaced}
              </a>
              <a className="campus-tour__line" href={`tel:${CONTACT.phone}`}>
                <Phone size={18} strokeWidth={2} aria-hidden="true" />
                Mobile {CONTACT.phoneSpaced}
              </a>
              <div className="campus-tour__actions">
                <ThemeButton as={Link} to="/contact">
                  Send an Enquiry
                </ThemeButton>
                <a className="campus-tour__whatsapp" href={TOUR_WHATSAPP} target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
                  Book on WhatsApp
                </a>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="home-section home-section--soft" id="photos">
        <div className="container">
          <div className="home-section__head wow fadeInUp" data-wow-delay="100ms">
            <SectionTitle tagline="Gallery" title="Campus Photos" centered />
          </div>
          <Gallery photos={CAMPUS.photos} />
        </div>
      </section>

      {CAMPUS.virtualTourUrl && (
        <section className="home-section" id="virtual-tour">
          <div className="container">
            <div className="home-section__head wow fadeInUp" data-wow-delay="100ms">
              <SectionTitle tagline="Virtual Tour" title="Take a Look Around" centered />
            </div>
            <div className="campus-video">
              <iframe
                src={CAMPUS.virtualTourUrl}
                title="MIATA campus virtual tour"
                loading="lazy"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              ></iframe>
            </div>
          </div>
        </section>
      )}

      <MapSection />
    </WebsitePage>
  );
}
