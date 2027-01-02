import type { AdmissionStep, School } from '@/types/school'

/**
 * DEMO DATA — every school below is fictional.
 * Names, cities, fee bands and dates were invented for these sample listings so that
 * search, filtering and comparison can be demonstrated without copying any real
 * school's identity or content. Nothing here is a real listing.
 */
export const SCHOOLS: School[] = [
  {
    slug: 'kaveri-valley-international-school',
    name: 'Kaveri Valley International School',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    region: 'South',
    boardingType: 'Full boarding',
    gender: 'Co-educational',
    boards: ['IB', 'Cambridge International'],
    gradesFrom: 6,
    gradesTo: 12,
    annualFeeMin: 840000,
    annualFeeMax: 1120000,
    foundedYear: 1998,
    studentTeacherRatio: '9:1',
    maxClassSize: 20,
    campusAcres: 52,
    scholarships: true,
    languages: ['English', 'Tamil', 'Hindi'],
    nearestAirport: 'Coimbatore (CJB), 18 km',
    summary:
      'A valley-campus school that runs the IB Diploma alongside Cambridge IGCSE, with boarding starting in Class 6. Class sizes stay small and every senior student carries an independent research project.',
    campusLife:
      'Four boarding houses share a dining hall and a common room that stays open until lights-out. Weekends alternate between an outdoor expedition and a quiet study block, with day scholars joining the afternoon activities.',
    highlights: [
      {
        title: 'Two international pathways',
        text: 'IGCSE in Classes 9–10 and the IB Diploma in 11–12, chosen with a counsellor in Class 8 rather than in a rush at the end of Class 10.',
      },
      {
        title: 'Boarding from Class 6',
        text: 'The youngest boarders live in a separate wing with a fixed evening routine, a resident tutor per twelve students and a 9 pm lights-out.',
      },
      {
        title: 'Research and fieldwork',
        text: 'The campus keeps a weather station and a working organic farm that feed into the science curriculum.',
      },
    ],
    facilities: ['Riding arena', 'Robotics lab', 'Observatory', 'Music conservatory', 'Infirmary with resident nurse'],
    admissionNote:
      'Applications are reviewed on the written submission and a family conversation; there is no entrance test for Class 6 entry.',
    keyDates: [
      { label: 'Applications open', window: 'September' },
      { label: 'Assessment and visits', window: 'November to January' },
      { label: 'Offers released', window: 'February' },
    ],
    motif: 0,
    photo: {
      stem: 'kaveri-valley-international-school',
      alt: 'Illustrative photograph of a low stone campus with deep verandas in a green valley, mountains behind',
    },
    isDemo: true,
  },
  {
    slug: 'ratanbagh-girls-school',
    name: "Ratanbagh Girls' School",
    city: 'Jaipur',
    state: 'Rajasthan',
    region: 'North',
    boardingType: 'Weekly boarding',
    gender: "Girls' school",
    boards: ['CBSE'],
    gradesFrom: 4,
    gradesTo: 12,
    annualFeeMin: 320000,
    annualFeeMax: 460000,
    foundedYear: 1974,
    studentTeacherRatio: '10:1',
    maxClassSize: 26,
    campusAcres: 18,
    scholarships: true,
    languages: ['English', 'Hindi'],
    nearestAirport: 'Jaipur (JAI), 24 km',
    summary:
      'A long-established city school for girls that runs a weekly boarding rhythm — home for the weekend, on campus from Monday morning. Strongest in the humanities and in Indian classical music.',
    campusLife:
      'Boarders arrive Monday morning and leave Saturday afternoon. The week is built around two long study periods, a music hour after tea and a rotating duty rota that keeps the older girls responsible for the younger ones.',
    highlights: [
      {
        title: 'Weekly boarding',
        text: 'Suited to families in Rajasthan and Delhi NCR who want the structure of boarding without a full term away.',
      },
      {
        title: 'Music and debate',
        text: 'Two performance halls and a weekly inter-house debate that is timetabled, not an after-school extra.',
      },
      {
        title: 'Teacher-led tutoring',
        text: 'Every boarder has a tutor who reviews her termly report with her in person before it goes home.',
      },
    ],
    facilities: ['Auditorium', 'Music rooms', 'Athletics track', 'Library', 'Sick bay'],
    admissionNote:
      'Entry is through an interaction with the head of section plus a review of the previous two report cards.',
    keyDates: [
      { label: 'Applications open', window: 'October' },
      { label: 'Family visits', window: 'November to February' },
      { label: 'Offers released', window: 'March' },
    ],
    motif: 1,
    photo: {
      stem: 'ratanbagh-girls-school',
      alt: 'Illustrative photograph of a sandstone courtyard with carved arches and patterned shadows',
    },
    isDemo: true,
  },
  {
    slug: 'northmoor-boys-academy',
    name: "Northmoor Boys' Academy",
    city: 'Dehradun',
    state: 'Uttarakhand',
    region: 'North',
    boardingType: 'Full boarding',
    gender: "Boys' school",
    boards: ['ICSE'],
    gradesFrom: 5,
    gradesTo: 12,
    annualFeeMin: 610000,
    annualFeeMax: 780000,
    foundedYear: 1969,
    studentTeacherRatio: '8:1',
    maxClassSize: 22,
    campusAcres: 90,
    scholarships: true,
    languages: ['English', 'Hindi'],
    nearestAirport: 'Dehradun (DED), 32 km',
    summary:
      'A hill-side full boarding school following ICSE from Class 5 through Class 12. Long-running house traditions, a serious games programme and a deliberately small senior cohort.',
    campusLife:
      'Days begin with a compulsory games hour before breakfast. Houses compete across the year in cross-country, debating and a winter trek; the school keeps one weekend a month free of fixtures so families can visit.',
    highlights: [
      {
        title: 'Games before breakfast',
        text: 'Every student plays a sport daily. Teams train in the morning, which keeps the academic timetable free of evening clashes.',
      },
      {
        title: 'House system',
        text: 'Six houses, each with a resident housemaster and a peer mentoring pairing between Classes 11 and 6.',
      },
      {
        title: 'One quiet weekend a month',
        text: 'Protected visiting weekend with no fixtures or excursions, written into the calendar.',
      },
    ],
    facilities: ['Olympic-size pool', 'Cross-country trails', 'Woodwork workshop', 'Squash courts', 'Infirmary'],
    admissionNote:
      'Candidates sit a written assessment in English and mathematics, followed by an interview and a one-night campus stay.',
    keyDates: [
      { label: 'Applications open', window: 'August' },
      { label: 'Assessment days', window: 'November' },
      { label: 'Offers released', window: 'January' },
    ],
    motif: 2,
    photo: {
      stem: 'northmoor-boys-academy',
      alt: 'Illustrative photograph of a long stone school building with an arched colonnade under tall deodar trees',
    },
    isDemo: true,
  },
  {
    slug: 'sahyadri-ridge-school',
    name: 'Sahyadri Ridge School',
    city: 'Panchgani',
    state: 'Maharashtra',
    region: 'West',
    boardingType: 'Weekly boarding',
    gender: 'Co-educational',
    boards: ['ICSE', 'State Board'],
    gradesFrom: 3,
    gradesTo: 10,
    annualFeeMin: 290000,
    annualFeeMax: 380000,
    foundedYear: 1986,
    studentTeacherRatio: '12:1',
    maxClassSize: 28,
    campusAcres: 24,
    scholarships: false,
    languages: ['English', 'Marathi', 'Hindi'],
    nearestAirport: 'Pune (PNQ), 98 km',
    summary:
      'A mid-size plateau school for Classes 3 to 10, with weekly boarding for families across Maharashtra. Teaching leans practical — farm plots, a repair workshop and a stubbornly well-used library.',
    campusLife:
      'Boarders go home on Saturday afternoon. After lessons there is a supervised prep hour, then a rotating choice of carpentry, gardening or music before dinner.',
    highlights: [
      {
        title: 'Practical curriculum',
        text: 'Class 8 students keep an allotment and a repair log; both count towards the internal assessment.',
      },
      {
        title: 'Weekly boarding only',
        text: 'No full-term boarding, which keeps the school affordable and close to home for most families.',
      },
      {
        title: 'Classes end at Class 10',
        text: 'Students move to another school for Classes 11–12; the school runs a documented handover with the family.',
      },
    ],
    facilities: ['Farm plots', 'Repair workshop', 'Cricket nets', 'Library', 'Dormitory prep hall'],
    admissionNote:
      'Rolling admissions while seats last. Families submit reports from the last two years and spend a day on campus.',
    keyDates: [
      { label: 'Applications open', window: 'Rolling' },
      { label: 'Campus visit', window: 'Any working week' },
      { label: 'Confirmation', window: 'March, before the new session' },
    ],
    motif: 3,
    photo: {
      stem: 'sahyadri-ridge-school',
      alt: 'Illustrative photograph of whitewashed classroom blocks stepping down a ridge above cloud',
    },
    isDemo: true,
  },
  {
    slug: 'brahmaputra-valley-school',
    name: 'Brahmaputra Valley School',
    city: 'Guwahati',
    state: 'Assam',
    region: 'East',
    boardingType: 'Day & boarding',
    gender: 'Co-educational',
    boards: ['CBSE'],
    gradesFrom: 1,
    gradesTo: 12,
    annualFeeMin: 180000,
    annualFeeMax: 260000,
    foundedYear: 2004,
    studentTeacherRatio: '14:1',
    maxClassSize: 30,
    campusAcres: 11,
    scholarships: true,
    languages: ['English', 'Assamese', 'Hindi'],
    nearestAirport: 'Guwahati (GAU), 21 km',
    summary:
      'A neighbourhood school that boards only from Class 6, so most students are local day scholars. It is the most affordable boarding option in this demo set and the most generous with fee remissions.',
    campusLife:
      'The boarding wing is small — about sixty students — and joins the day students for lunch and clubs. Weekends include a river ecology field trip and a market visit for the senior students.',
    highlights: [
      {
        title: 'Boarding from Class 6',
        text: 'A small boarding wing for families posted outside Assam, with day schooling for everyone else.',
      },
      {
        title: 'Fee remissions',
        text: 'A quarter of boarding seats carry a partial remission decided by a committee, not by a single person.',
      },
      {
        title: 'River ecology programme',
        text: 'Fieldwork on the Brahmaputra floodplain runs through Classes 7 to 9.',
      },
    ],
    facilities: ['Science labs', 'Football ground', 'Music room', 'Library', 'Medical room'],
    admissionNote:
      'No entrance test up to Class 8. Classes 9 and 10 sit a short assessment in English, mathematics and science.',
    keyDates: [
      { label: 'Applications open', window: 'November' },
      { label: 'Assessment (Classes 9–10)', window: 'February' },
      { label: 'Offers released', window: 'March' },
    ],
    motif: 4,
    photo: {
      stem: 'brahmaputra-valley-school',
      alt: 'Illustrative photograph of wide-roofed school buildings beside a wet green playing field and palms',
    },
    isDemo: true,
  },
  {
    slug: 'anvaya-forest-school',
    name: 'Anvaya Forest School',
    city: 'Chikmagalur',
    state: 'Karnataka',
    region: 'South',
    boardingType: 'Full boarding',
    gender: 'Co-educational',
    boards: ['Cambridge International'],
    gradesFrom: 4,
    gradesTo: 12,
    annualFeeMin: 720000,
    annualFeeMax: 950000,
    foundedYear: 2012,
    studentTeacherRatio: '7:1',
    maxClassSize: 18,
    campusAcres: 65,
    scholarships: true,
    languages: ['English', 'Kannada'],
    nearestAirport: 'Mangaluru (IXE), 145 km',
    summary:
      'A young plantation-campus school built around Cambridge Checkpoint and IGCSE. Learning happens largely outdoors, with a coffee-estate management project running through the senior years.',
    campusLife:
      'Boarders live in four small cottages rather than large dormitories. The estate supplies much of the kitchen, and the after-school block is usually outside until the monsoon arrives.',
    highlights: [
      {
        title: 'Small cottages, not dormitories',
        text: 'Eight students per cottage with a resident mentor, so boarders share a living space rather than a corridor.',
      },
      {
        title: 'Estate project',
        text: 'Classes 9 to 11 run the school\'s own plantation accounting exercise alongside their IGCSE work.',
      },
      {
        title: 'Outdoor curriculum',
        text: 'Two fieldwork days a month are timetabled, not offered as optional trips.',
      },
    ],
    facilities: ['Working plantation', 'Outdoor classrooms', 'Climbing wall', 'Science lab', 'Resident medical staff'],
    admissionNote:
      'Families apply with a written statement and meet the head of section. Class 9 entry also includes a mathematics and English assessment.',
    keyDates: [
      { label: 'Applications open', window: 'September' },
      { label: 'Family visit days', window: 'October to December' },
      { label: 'Offers released', window: 'January' },
    ],
    motif: 0,
    photo: {
      stem: 'anvaya-forest-school',
      alt: 'Illustrative photograph of timber school buildings among tall evergreen trees with a raised walkway',
    },
    isDemo: true,
  },
  {
    slug: 'sri-vedanta-vidyalaya',
    name: 'Sri Vedanta Vidyalaya',
    city: 'Visakhapatnam',
    state: 'Andhra Pradesh',
    region: 'South',
    boardingType: 'Day & boarding',
    gender: 'Co-educational',
    boards: ['State Board', 'CBSE'],
    gradesFrom: 5,
    gradesTo: 12,
    annualFeeMin: 130000,
    annualFeeMax: 195000,
    foundedYear: 1991,
    studentTeacherRatio: '16:1',
    maxClassSize: 32,
    campusAcres: 9,
    scholarships: true,
    languages: ['English', 'Telugu', 'Hindi'],
    nearestAirport: 'Visakhapatnam (VTZ), 9 km',
    summary:
      'A coastal school offering the state syllabus with a CBSE stream for Classes 9 to 12. Most students are day scholars; boarding is used by families from the surrounding districts.',
    campusLife:
      'Boarders join the same afternoon activity slots as day students. The school runs an evening study hall supervised by subject teachers three days a week.',
    highlights: [
      {
        title: 'Two syllabus streams',
        text: 'Students can move to the CBSE stream in Class 9 after a readiness meeting with their parents.',
      },
      {
        title: 'Evening subject clinics',
        text: 'Teachers run open clinics three evenings a week for boarders, with no extra fee.',
      },
      {
        title: 'Lowest fee band in this demo set',
        text: 'Included deliberately: boarding school discovery should not assume a large budget.',
      },
    ],
    facilities: ['Science labs', 'Volleyball court', 'Study hall', 'Cycle shed', 'First-aid room'],
    admissionNote:
      'Admission is by application and an interview in English and Telugu. Class 11 entry depends on Class 10 results.',
    keyDates: [
      { label: 'Applications open', window: 'December' },
      { label: 'Interviews', window: 'January to March' },
      { label: 'Offers released', window: 'April' },
    ],
    motif: 1,
    photo: {
      stem: 'sri-vedanta-vidyalaya',
      alt: 'Illustrative photograph of whitewashed single-storey classrooms with a red-tiled veranda and palms',
    },
    isDemo: true,
  },
  {
    slug: 'marwar-heritage-school',
    name: 'Marwar Heritage School',
    city: 'Jodhpur',
    state: 'Rajasthan',
    region: 'North',
    boardingType: 'Full boarding',
    gender: "Boys' school",
    boards: ['CBSE'],
    gradesFrom: 6,
    gradesTo: 12,
    annualFeeMin: 440000,
    annualFeeMax: 560000,
    foundedYear: 1958,
    studentTeacherRatio: '11:1',
    maxClassSize: 24,
    campusAcres: 40,
    scholarships: true,
    languages: ['English', 'Hindi'],
    nearestAirport: 'Jodhpur (JDH), 12 km',
    summary:
      'An old sandstone-campus boarding school for boys, CBSE throughout, with a dormitory system that has barely changed in fifty years and a strong record in competitive debate.',
    campusLife:
      'Boarders rise early for roll call on the quadrangle. Evenings end with a house prep hour; Saturdays are for sport and the bazaar trip for Classes 11 and 12.',
    highlights: [
      {
        title: 'Long-standing house system',
        text: 'Five houses with a tutor attached to each dormitory floor, and results shared with parents every half term.',
      },
      {
        title: 'Debate and model UN',
        text: 'A timetabled public-speaking slot each week; the school hosts an inter-school debate each winter.',
      },
      {
        title: 'Heritage campus',
        text: 'Classes run in restored sandstone buildings around the original quadrangle.',
      },
    ],
    facilities: ['Cricket ground', 'Swimming pool', 'Debate hall', 'Library', 'Infirmary'],
    admissionNote:
      'Applications are assessed by an interview and the previous school report. Class 11 admission depends on Class 10 board results.',
    keyDates: [
      { label: 'Applications open', window: 'September' },
      { label: 'Interviews', window: 'November to January' },
      { label: 'Offers released', window: 'February' },
    ],
    motif: 2,
    photo: {
      stem: 'marwar-heritage-school',
      alt: 'Illustrative photograph of a honey-coloured sandstone school arcade facing a dusty courtyard',
    },
    isDemo: true,
  },
  {
    slug: 'nilgiri-lake-school',
    name: 'Nilgiri Lake School',
    city: 'Ooty',
    state: 'Tamil Nadu',
    region: 'South',
    boardingType: 'Full boarding',
    gender: "Girls' school",
    boards: ['ICSE'],
    gradesFrom: 5,
    gradesTo: 12,
    annualFeeMin: 520000,
    annualFeeMax: 640000,
    foundedYear: 1981,
    studentTeacherRatio: '9:1',
    maxClassSize: 22,
    campusAcres: 30,
    scholarships: false,
    languages: ['English', 'Tamil'],
    nearestAirport: 'Coimbatore (CJB), 88 km',
    summary:
      'A hill-station girls\' school on the edge of the lake, ICSE from Class 5 to Class 12. Known here for its music programme and for keeping boarders outdoors in the cold months.',
    campusLife:
      'Heating in the dormitories from November. Boarders walk the lake path before breakfast and take tea in the common room at four; Sunday letters home are still part of the routine.',
    highlights: [
      {
        title: 'Music as a subject',
        text: 'Western and Carnatic music are timetabled through Class 10, with instruments available on campus.',
      },
      {
        title: 'Lake-side campus',
        text: 'Rowable lake, boathouse and a walking path used for the morning routine.',
      },
      {
        title: 'Full boarding only',
        text: 'No weekly option, which the school says protects the rhythm of the term. Families should weigh that.',
      },
    ],
    facilities: ['Boathouse', 'Music practice rooms', 'Heated dormitories', 'Netball court', 'Sick bay'],
    admissionNote:
      'Families submit reports and attend an interview; a short written paper is set for Classes 8 and above.',
    keyDates: [
      { label: 'Applications open', window: 'October' },
      { label: 'Interviews and campus stay', window: 'December to February' },
      { label: 'Offers released', window: 'March' },
    ],
    motif: 3,
    photo: {
      stem: 'nilgiri-lake-school',
      alt: 'Illustrative photograph of stone school buildings on a slope above a misty hill lake',
    },
    isDemo: true,
  },
  {
    slug: 'eastwind-international-school',
    name: 'Eastwind International School',
    city: 'Kolkata',
    state: 'West Bengal',
    region: 'East',
    boardingType: 'Day & boarding',
    gender: 'Co-educational',
    boards: ['IB', 'CBSE'],
    gradesFrom: 3,
    gradesTo: 12,
    annualFeeMin: 680000,
    annualFeeMax: 890000,
    foundedYear: 2009,
    studentTeacherRatio: '8:1',
    maxClassSize: 20,
    campusAcres: 14,
    scholarships: true,
    languages: ['English', 'Bengali', 'Hindi'],
    nearestAirport: 'Kolkata (CCU), 16 km',
    summary:
      'A city school running the IB Primary and Diploma programmes with a CBSE alternative for families who prefer it. Boarding is small, capped and mostly used by students from outside West Bengal.',
    campusLife:
      'Boarders eat with the school community at lunch, which keeps them in contact with day students. Evening supervision is by programme coordinators rather than a separate hostel staff.',
    highlights: [
      {
        title: 'IB and CBSE side by side',
        text: 'Families can switch programme at Class 9 with a documented transition plan.',
      },
      {
        title: 'Capped boarding',
        text: 'Boarding is limited to a fixed number of students so that each has a named academic mentor.',
      },
      {
        title: 'City access',
        text: 'Museums, archives and laboratories across Kolkata are used for regular fieldwork.',
      },
    ],
    facilities: ['Design lab', 'Library', 'Indoor sports hall', 'Amphitheatre', 'Medical room'],
    admissionNote:
      'Applications include a portfolio of work and a family conversation. There is no written entrance test below Class 9.',
    keyDates: [
      { label: 'Applications open', window: 'August' },
      { label: 'Family conversations', window: 'October to January' },
      { label: 'Offers released', window: 'February' },
    ],
    motif: 4,
    photo: {
      stem: 'eastwind-international-school',
      alt: 'Illustrative photograph of a red-brick school building with shaded windows and a rain tree courtyard',
    },
    isDemo: true,
  },
  {
    slug: 'sabarmati-global-school',
    name: 'Sabarmati Global School',
    city: 'Ahmedabad',
    state: 'Gujarat',
    region: 'West',
    boardingType: 'Day & boarding',
    gender: 'Co-educational',
    boards: ['CBSE', 'IB'],
    gradesFrom: 1,
    gradesTo: 12,
    annualFeeMin: 360000,
    annualFeeMax: 480000,
    foundedYear: 2001,
    studentTeacherRatio: '13:1',
    maxClassSize: 26,
    campusAcres: 20,
    scholarships: true,
    languages: ['English', 'Gujarati', 'Hindi'],
    nearestAirport: 'Ahmedabad (AMD), 15 km',
    summary:
      'A large day school with a boarding wing that grows from Class 5, offering CBSE up to Class 10 and a choice of CBSE or IB in Classes 11 and 12. Strong mathematics and design teaching.',
    campusLife:
      'The boarding wing has its own evening timetable but shares weekend activities with the day school\'s clubs. Saturday mornings are for design and making projects.',
    highlights: [
      {
        title: 'Two senior pathways',
        text: 'CBSE and IB Diploma both offered in Classes 11–12, with a counsellor assigned from Class 10.',
      },
      {
        title: 'Design and making',
        text: 'A maker space with printing, electronics and woodwork is available to boarders on Saturday mornings.',
      },
      {
        title: 'Gradual boarding',
        text: 'Boarding opens from Class 5, with a two-week trial stay offered before a family commits.',
      },
    ],
    facilities: ['Maker space', 'Robotics lab', 'Swimming pool', 'Two libraries', 'Medical room'],
    admissionNote:
      'Application, previous reports and a family interaction. The two-week boarding trial must be completed before admission is confirmed.',
    keyDates: [
      { label: 'Applications open', window: 'October' },
      { label: 'Interactions and trials', window: 'November to February' },
      { label: 'Offers released', window: 'March' },
    ],
    motif: 0,
    isDemo: true,
  },
]

/** A generic process description. Real schools would publish their own. */
export const ADMISSION_STEPS: AdmissionStep[] = [
  {
    title: 'Read the profile carefully',
    detail: 'Check the boarding type first. Weekly boarding and full boarding are very different commitments for a family.',
  },
  {
    title: 'Shortlist and compare',
    detail: 'Put two or three schools side by side on fees, boards, grades offered and scholarships before you speak to anyone.',
  },
  {
    title: 'Speak to the school',
    detail: 'Every profile lists an admissions note and a key-date window, and carries a working enquiry form if you would rather write than call.',
  },
  {
    title: 'Visit before you commit',
    detail: 'Ask to see a dormitory, a normal lesson and a meal. A campus visit on a working day tells you more than an open day.',
  },
]

export function getSchoolBySlug(slug: string): School | undefined {
  return SCHOOLS.find((school) => school.slug === slug)
}

export const ALL_STATES = [...new Set(SCHOOLS.map((school) => school.state))].sort((a, b) =>
  a.localeCompare(b),
)

export const GRADE_RANGE = {
  min: Math.min(...SCHOOLS.map((school) => school.gradesFrom)),
  max: Math.max(...SCHOOLS.map((school) => school.gradesTo)),
}
