// Website highlight content: why MIATA, outcomes, graduates and testimonials. Training locations are in academy.js.

export const SERVICES = [
  {
    icon: 'icon-education',
    title: 'Blended Learning Model',
    text: 'Comprehensive online theory combined with hands-on clinical training. Learn at your own pace with expert-led modules and live scanning practice.',
    link: '/courses',
  },
  {
    icon: 'icon-business',
    title: 'International Clinical Exposure',
    text: 'Practical training at designated institutions, hospitals and clinical facilities across Australia, the United Kingdom, Malaysia and Cambodia.',
    link: '/courses',
  },
  {
    icon: 'icon-webinar',
    title: 'Paid Internship Placement',
    text: 'Transition from training to professional practice with our structured paid internship program. Gain real-world experience with stipend support.',
    link: '/courses',
  },
  {
    icon: 'icon-neural',
    title: 'ARDMS Exam Preparation',
    text: 'Our curriculum incorporates relevant ARDMS examination domains and sonographic principles to help prepare students for professional examinations. Eligibility is determined solely by ARDMS.',
    link: '/about',
  },
];

export const FACTS = [
  {
    value: 95,
    suffix: '%',
    title: 'Internship Placement Rate',
  },
  {
    value: 4,
    suffix: '',
    title: 'Countries in Our Training Network',
  },
  {
    value: 8,
    suffix: '',
    title: 'International Training Partners',
  },
  {
    value: 100,
    suffix: '%',
    title: 'Career Mobility Support',
  },
];

export const GRADUATES = [
  {
    role: 'Senior Sonographer',
    name: 'Dr. Priya Sharma',
    credentials: 'MBBS, PG Dip Ultrasound',
    location: 'Melbourne, Australia',
    quote:
      "MIATA's structured curriculum and international clinical training gave me the confidence to practice in Australia. The ARDMS pathway preparation was invaluable.",
  },
  {
    role: 'Clinical Sonographer',
    name: 'Dr. Arjun Patel',
    credentials: 'BHMS, PG Dip Ultrasound',
    location: 'London, UK',
    quote:
      'The blended learning approach allowed me to continue working while completing my theory modules. The UK clinical placement was transformative.',
  },
  {
    role: 'Senior Sonographer',
    name: 'Dr. Mei Chen',
    credentials: 'MBBS, PG Dip Ultrasound',
    location: 'Dubai, UAE',
    quote:
      "From theory to paid internship, every phase was professionally managed. I'm now working in one of Dubai's leading diagnostic centers.",
  },
];

/**
 * Student testimonials (home page, "What Our Students Say"). The section stays hidden while this list is empty.
 * Add only real testimonies, given with the student's consent to publish them:
 *   {
 *     name: 'Dr. Student Name',
 *     role: 'MIATA Graduate',                         // optional: their relationship to MIATA or headline role
 *     position: 'Sonologist, Clinic Name',            // optional: current post / workplace
 *     location: 'City, Country',                      // optional
 *     photo: '/assets/images/testimonials/name.jpg',  // optional square photo (256 × 256); a user icon is shown otherwise
 *     quote: ['First paragraph, in their words.', 'Second paragraph.'], // or a single string
 *   }
 */
export const TESTIMONIALS = [
  {
    name: 'Dr. Rukshana',
    role: 'MIATA Graduate',
    position: 'Chief Trainer & Consultant Sonologist, NGI',
    location: 'Cambodia',
    photo: '/assets/images/testimonials/rukshana.jpg',
    quote: [
      'My journey with MIATA has been instrumental in shaping my professional career in diagnostic sonography. The structured academic training, practical exposure and guidance from experienced trainers helped me develop the knowledge, confidence and clinical skills required in this field.',
      'Today, I am proud to be working in Cambodia with NGI (Nanyang Global Institute) as a Chief Trainer and Consultant Sonologist. I am grateful to MIATA for providing me with the foundation and professional development opportunities that have helped me progress from a student to a trainer and consultant.',
      'MIATA has truly been an important milestone in my professional journey.',
    ],
  },
  {
    name: 'Dr. Saranya',
    role: 'MIATA Graduate & Trainer',
    position: 'Sonologist, QScans',
    location: 'India',
    photo: '/assets/images/testimonials/saranya.jpg',
    quote: [
      'Studying with MIATA has been a valuable experience in my professional journey towards becoming a competent diagnostic sonologist. The structured academic programme, practical training and continuous guidance from experienced faculty helped me strengthen my theoretical knowledge and clinical skills.',
      'Today, I am proud to be working as a Sonologist at QScans, India, and also serving as a Trainer with MIATA. Being part of MIATA’s training faculty allows me to share my clinical experience and contribute to developing the next generation of sonography professionals.',
      'I am grateful to MIATA for the knowledge, mentorship and opportunities that have helped me grow from a student into a practising sonologist and trainer.',
    ],
  },
  {
    name: 'Dr. Tulsi',
    role: 'Sonologist & Founder',
    position: 'Medi Scans',
    location: 'Chennai, India',
    quote: [
      'MIATA has been an important part of my professional journey in diagnostic ultrasound. The structured academic training, practical exposure and guidance from experienced trainers have helped me strengthen my knowledge and clinical confidence as a Sonologist.',
      'The training has given me valuable skills that I continue to apply in my professional practice. Today, I am working as a Sonologist at my own diagnostic centre, Medi Scans, Chennai, and I am proud to be part of the MIATA learning community.',
      'I am grateful to MIATA for the knowledge, encouragement and professional support throughout my journey.',
    ],
  },
];
