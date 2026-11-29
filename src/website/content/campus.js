// Campus Photos & Tours page (/campus). The address and phone numbers come from site.js (CONTACT).

export const CAMPUS = {
  intro: [
    'MIATA operates from Melbourne, Australia. Visit our campus to meet our team and talk to us about our programmes, clinical training and professional pathways.',
    'Campus tours are available by appointment. Send us an enquiry, call the office or message us on WhatsApp, and we will confirm a time with you.',
  ],
  tourMessage: 'Hello, I would like to book a campus tour at MIATA.',

  /**
   * Photos of MIATA's own campus and training facilities (only real photos of MIATA's premises). Put the files in
   * public/assets/images/campus/ and list them here, e.g.:
   *   { src: '/assets/images/campus/reception.jpg', caption: 'Reception, Level 3, 51 Queen St', alt: 'MIATA reception desk' }
   * `alt` describes the photo for screen readers (defaults to the caption).
   */
  photos: [],

  /**
   * Optional virtual tour video: a YouTube embed address, e.g. 'https://www.youtube-nocookie.com/embed/VIDEO_ID'.
   * The "Virtual Tour" section is shown only when it is set.
   */
  virtualTourUrl: null,
};
