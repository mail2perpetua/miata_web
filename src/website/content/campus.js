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
  photos: [
    { src: '/assets/images/campus/reception.jpg', caption: 'Reception', alt: 'MIATA reception with the MIATA crest and name on the wall' },
    { src: '/assets/images/campus/student-support-desk.jpg', caption: 'Student Support Services', alt: 'Student Support Services counter' },
    { src: '/assets/images/campus/student-support-forms.jpg', caption: 'Student Support corridor', alt: 'Corridor with the student forms rack, notice board and Student Support Services counter' },
    { src: '/assets/images/campus/ultrasound-training-room.jpg', caption: 'Ultrasound training room', alt: 'Training room with an ultrasound machine and examination bed' },
    { src: '/assets/images/campus/boardroom.jpg', caption: 'Boardroom', alt: 'Boardroom with a long table and leather chairs' },
    { src: '/assets/images/campus/classroom.jpg', caption: 'Classroom', alt: 'Classroom with desks, chairs and a whiteboard' },
    { src: '/assets/images/campus/classroom-kitchenette.jpg', caption: 'Classroom', alt: 'Classroom with desks counter' },
  ],

  /**
   * Optional virtual tour video: a YouTube embed address, e.g. 'https://www.youtube-nocookie.com/embed/VIDEO_ID'.
   * The "Virtual Tour" section is shown only when it is set.
   */
  virtualTourUrl: null,
};
