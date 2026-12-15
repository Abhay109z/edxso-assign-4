import type { LinkedInPost, RawCommentEvent } from '../types/discovery.ts';

/**
 * Clearly Labelled Test Dataset (Demonstration Fixture)
 * -----------------------------------------------------
 * LinkedIn does not provide a public API for phrase-based post search or
 * comment retrieval, and automated scraping violates LinkedIn's Terms of
 * Service. In accordance with EDXSO assignment constraints, this fixture
 * provides a transparent, clearly labelled synthetic test dataset for the
 * reference phrase "K12 B2B Sales" so the full 6-stage pipeline—including
 * cross-post commenter de-duplication, Gemini embedding similarity, LLM
 * contextual classification, ranking, and CSV/JSON traceability—can be
 * verified end-to-end without unauthorised scraping or fabricated claims
 * of real private user data.
 */
export const BENCHMARK_PHRASE = 'K12 B2B Sales';

export const BENCHMARK_DISCLOSURE =
  'Clearly Labelled Test Dataset — Synthetic demonstration fixture for "K12 B2B Sales" (5 posts, 23 comment events, 16 unique profiles). Zero unauthorised scraping; profile slugs use explicit demo-fixture identifiers.';

export const BENCHMARK_POSTS: LinkedInPost[] = [
  {
    id: 'POST-01',
    url: 'https://www.linkedin.com/posts/demo-fixture-rajeshwar-kulkarni_k12-b2b-sales-school-procurement-activity-7271001001',
    authorName: 'Rajeshwar Kulkarni',
    authorHeadline: 'Managing Partner at VidyaBridge School Advisory',
    publishedDate: '2026-12-09',
    snippet:
      'Most K12 B2B Sales teams stall after the first demo because they pitch product features to an academic coordinator instead of addressing trustee-level retention risk, affiliation compliance, and rollout load on teachers.',
    phraseMatch: 'K12 B2B Sales',
    sourceType: 'labelled_test_dataset',
    commentCount: 6,
  },
  {
    id: 'POST-02',
    url: 'https://www.linkedin.com/posts/demo-fixture-meenakshi-subramanian_k12-b2b-sales-school-chains-activity-7270412002',
    authorName: 'Meenakshi Subramanian',
    authorHeadline: 'Co-Founder at CampusScale Systems',
    publishedDate: '2026-12-06',
    snippet:
      'Lessons from closing 42 multi-campus school chains in Indian and APAC K12 B2B Sales: procurement decisions are effectively locked between October and January for the next academic year.',
    phraseMatch: 'K12 B2B Sales',
    sourceType: 'labelled_test_dataset',
    commentCount: 5,
  },
  {
    id: 'POST-03',
    url: 'https://www.linkedin.com/posts/demo-fixture-siddharth-verma_k12-b2b-sales-channel-partners-activity-7269823003',
    authorName: 'Siddharth Verma',
    authorHeadline: 'Head of Institutional Partnerships at LearnGrid',
    publishedDate: '2026-12-03',
    snippet:
      'In K12 B2B Sales, warm introductions through former principals and independent school consultants convert 4x faster than cold outbound SDR sequences.',
    phraseMatch: 'K12 B2B Sales',
    sourceType: 'labelled_test_dataset',
    commentCount: 5,
  },
  {
    id: 'POST-04',
    url: 'https://www.linkedin.com/posts/demo-fixture-kavita-nair_k12-b2b-sales-boardroom-renewals-activity-7269114004',
    authorName: 'Dr. Kavita Nair',
    authorHeadline: 'Education Governance Advisor & Former Principal',
    publishedDate: '2026-11-29',
    snippet:
      'From the school boardroom side of K12 B2B Sales: directors renew vendors who co-own teacher training and measurable parent outcomes, not vendors who vanish after invoice clearance.',
    phraseMatch: 'K12 B2B Sales',
    sourceType: 'labelled_test_dataset',
    commentCount: 4,
  },
  {
    id: 'POST-05',
    url: 'https://www.linkedin.com/posts/demo-fixture-pranav-deshpande_k12-b2b-sales-schoolops-activity-7268545005',
    authorName: 'Pranav Deshpande',
    authorHeadline: 'Founder at SchoolOps Collective',
    publishedDate: '2026-11-24',
    snippet:
      'Stop running mid-market SaaS playbooks for K12 B2B Sales. School owners and trustees make capital decisions through peer references across city principal forums and regional school federations.',
    phraseMatch: 'K12 B2B Sales',
    sourceType: 'labelled_test_dataset',
    commentCount: 3,
  },
];

export const BENCHMARK_RAW_COMMENTS: RawCommentEvent[] = [
  // POST-01 comments (6)
  {
    id: 'CMT-001',
    postId: 'POST-01',
    postUrl: BENCHMARK_POSTS[0].url,
    commenterName: 'Dr. Anuradha Menon',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-anuradha-menon-k12',
    currentRole: 'Independent School Transformation Advisor',
    organisation: 'Menon K-12 Advisory (18 Partner Schools)',
    location: 'Bengaluru, India',
    headline: 'Former CBSE Principal (22 yrs) | Advising 18 K-12 School Boards on NEP Implementation, Academic Audits & Vendor Selection',
    commentText:
      'Spot on Rajeshwar. When I sit on vendor evaluation committees for my 18 partner schools, the first question trustees ask is how much extra workload a tool puts on faculty during exam term.',
    commentedAt: '2026-12-09',
  },
  {
    id: 'CMT-002',
    postId: 'POST-01',
    postUrl: BENCHMARK_POSTS[0].url,
    commenterName: 'Harshvardhan Singhania',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-harshvardhan-singhania',
    currentRole: 'Managing Trustee & Secretary',
    organisation: 'Shiksha Jyoti Educational Trust (12 K-12 Campuses)',
    location: 'Jaipur, India',
    headline: 'Managing Trustee across 12 CBSE & IB Schools | Vice President, Rajasthan Independent Schools Consortium',
    commentText:
      'We evaluate 40+ EdTech proposals every winter. Only vendors who understand multi-campus governance and parent fee sensitivity make it past our board sub-committee.',
    commentedAt: '2026-12-09',
  },
  {
    id: 'CMT-003',
    postId: 'POST-01',
    postUrl: BENCHMARK_POSTS[0].url,
    commenterName: 'Nikhil Rao',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-nikhil-rao-sdr',
    currentRole: 'Senior Sales Development Representative',
    organisation: 'CloudLedger FinTech',
    location: 'Mumbai, India',
    headline: 'B2B Sales | Outbound Cold Calling & Pipeline Generation | SaaS SDR',
    commentText:
      'Great insights on B2B sales discovery calls! Always pitch ROI to the economic buyer first.',
    commentedAt: '2026-12-09',
  },
  {
    id: 'CMT-004',
    postId: 'POST-01',
    postUrl: BENCHMARK_POSTS[0].url,
    commenterName: 'Sunita Chaturvedi',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-sunita-chaturvedi-edu',
    currentRole: 'Founder & Chief Education Consultant',
    organisation: 'EduCrest School Setup & Accreditation Partners',
    location: 'Pune, India',
    headline: 'Helping School Promoters Launch & Scale K-12 Campuses | 34+ Greenfield & Turnaround School Projects',
    commentText:
      'Trustees also weigh CBSE/ICSE inspection readiness heavily. Any B2B partner that ties into school compliance immediately earns a seat at the table.',
    commentedAt: '2026-12-10',
  },
  {
    id: 'CMT-005',
    postId: 'POST-01',
    postUrl: BENCHMARK_POSTS[0].url,
    commenterName: 'Rohan Malhotra',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-rohan-malhotra-erp',
    currentRole: 'VP of Enterprise Sales',
    organisation: 'ClassPulse School ERP',
    location: 'Gurugram, India',
    headline: 'Scaling B2B EdTech Revenue | Enterprise SaaS Sales Leader in K-12 Software',
    commentText:
      'Completely aligns with what our regional sales reps see across North India. Multi-stakeholder consensus is the hardest part.',
    commentedAt: '2026-12-10',
  },
  {
    id: 'CMT-006',
    postId: 'POST-01',
    postUrl: BENCHMARK_POSTS[0].url,
    commenterName: 'Meera Krishnan',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-meera-krishnan-writer',
    currentRole: 'Freelance B2B Content Strategist',
    organisation: 'Self-Employed',
    location: 'Chennai, India',
    headline: 'LinkedIn Ghostwriter for SaaS Founders | Thought Leadership & Inbound Content',
    commentText:
      'Love how clearly this is framed. Founder-led content makes a huge difference in niche B2B categories!',
    commentedAt: '2026-12-10',
  },

  // POST-02 comments (5)
  {
    id: 'CMT-007',
    postId: 'POST-02',
    postUrl: BENCHMARK_POSTS[1].url,
    commenterName: 'Deepak Joshi',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-deepak-joshi-director',
    currentRole: 'Academic Director (Group Schools)',
    organisation: 'Horizon Public Schools Network (9 Campuses)',
    location: 'Hyderabad, India',
    headline: 'Group Academic Director overseeing 9 K-12 Campuses & 14,000 Students | Former Principal | CBSE Resource Person',
    commentText:
      'October to January is exact. By mid-February our booklists, curriculum partners, and technology budgets for all 9 branches are frozen for the coming session.',
    commentedAt: '2026-12-06',
  },
  {
    id: 'CMT-008',
    postId: 'POST-02',
    postUrl: BENCHMARK_POSTS[1].url,
    commenterName: 'Dr. Anuradha Menon',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-anuradha-menon-k12',
    currentRole: 'Independent School Transformation Advisor',
    organisation: 'Menon K-12 Advisory (18 Partner Schools)',
    location: 'Bengaluru, India',
    headline: 'Former CBSE Principal (22 yrs) | Advising 18 K-12 School Boards on NEP Implementation, Academic Audits & Vendor Selection',
    commentText:
      'And if a vendor wants a pilot across a multi-school group, they should start conversations in July–August so pilot results are ready before the December budget committee meets.',
    commentedAt: '2026-12-07',
  },
  {
    id: 'CMT-009',
    postId: 'POST-02',
    postUrl: BENCHMARK_POSTS[1].url,
    commenterName: 'Vikramaditya Bose',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-vikramaditya-bose-dist',
    currentRole: 'Founder & Managing Partner',
    organisation: 'Eastern EduChannel Distribution',
    location: 'Kolkata, India',
    headline: 'K-12 Institutional Channel Partner | Connecting Curriculum & EdTech Brands to 65+ Private Schools across East India',
    commentText:
      'We manage annual renewals across 65 partner schools in West Bengal and Odisha—missing the Q4 academic budgeting window pushes deals out by a full 12 months.',
    commentedAt: '2026-12-07',
  },
  {
    id: 'CMT-010',
    postId: 'POST-02',
    postUrl: BENCHMARK_POSTS[1].url,
    commenterName: 'Arjun Sengupta',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-arjun-sengupta-stem',
    currentRole: 'Founder',
    organisation: 'SparkLab Robotics & Tinkering Labs',
    location: 'Noida, India',
    headline: 'Edu-Entrepreneur | Setting up Robotics & ATL Labs in K-12 Schools (8 Partner Schools)',
    commentText:
      'Learned this the hard way in our first year. Now we run summer showcase workshops for principals so we are shortlisted well ahead of October.',
    commentedAt: '2026-12-07',
  },
  {
    id: 'CMT-011',
    postId: 'POST-02',
    postUrl: BENCHMARK_POSTS[1].url,
    commenterName: 'Priya Nambiar',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-priya-nambiar-higher-ed',
    currentRole: 'Head of Corporate Relations & Placements',
    organisation: 'Deccan Institute of Engineering & Management',
    location: 'Kochi, India',
    headline: 'Higher Education Campus Placements | Industry-Academia Partnerships for Engineering Graduates',
    commentText:
      'Academic calendar alignment is huge in higher education institutional sales too—everything follows semester start dates.',
    commentedAt: '2026-12-08',
  },

  // POST-03 comments (5)
  {
    id: 'CMT-012',
    postId: 'POST-03',
    postUrl: BENCHMARK_POSTS[2].url,
    commenterName: 'Shalini Banerjee',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-shalini-banerjee-network',
    currentRole: 'Founder & Convener',
    organisation: 'National School Leaders Collective',
    location: 'New Delhi, India',
    headline: 'Edu-Entrepreneur | Building a Peer Network of 280+ K-12 Principals, School Owners & Directors | Annual School Leadership Conclave',
    commentText:
      'Trust is the real currency in K-12. Principals in our 280-school forum rarely take cold calls, but they will gladly pilot a solution recommended by a peer or trusted advisor.',
    commentedAt: '2026-12-03',
  },
  {
    id: 'CMT-013',
    postId: 'POST-03',
    postUrl: BENCHMARK_POSTS[2].url,
    commenterName: 'Vikramaditya Bose',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-vikramaditya-bose-dist',
    currentRole: 'Founder & Managing Partner',
    organisation: 'Eastern EduChannel Distribution',
    location: 'Kolkata, India',
    headline: 'K-12 Institutional Channel Partner | Connecting Curriculum & EdTech Brands to 65+ Private Schools across East India',
    commentText:
      '100% true. A local channel advisor who has visited the campus for 5 years already knows the trustee, principal, and bursar.',
    commentedAt: '2026-12-04',
  },
  {
    id: 'CMT-014',
    postId: 'POST-03',
    postUrl: BENCHMARK_POSTS[2].url,
    commenterName: 'Sunita Chaturvedi',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-sunita-chaturvedi-edu',
    currentRole: 'Founder & Chief Education Consultant',
    organisation: 'EduCrest School Setup & Accreditation Partners',
    location: 'Pune, India',
    headline: 'Helping School Promoters Launch & Scale K-12 Campuses | 34+ Greenfield & Turnaround School Projects',
    commentText:
      'Our school setup clients rely on us to vet their entire first-year vendor stack—from ERP and transport safety to assessment platforms.',
    commentedAt: '2026-12-04',
  },
  {
    id: 'CMT-015',
    postId: 'POST-03',
    postUrl: BENCHMARK_POSTS[2].url,
    commenterName: 'Father Thomas Mathew',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-thomas-mathew-principal',
    currentRole: 'Education Advisor & Former Principal',
    organisation: 'St. Xavier Diocesan Education Board (14 Schools)',
    location: 'Kottayam, India',
    headline: 'Former ICSE Principal | Strategic Advisor to 14 Diocesan K-12 Schools on Curriculum Modernization & Teacher Capacity',
    commentText:
      'Former school heads speak the same language as current principals. We filter out hype quickly and only introduce solutions that genuinely help classrooms.',
    commentedAt: '2026-12-04',
  },
  {
    id: 'CMT-016',
    postId: 'POST-03',
    postUrl: BENCHMARK_POSTS[2].url,
    commenterName: 'Ananya Deshmukh',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-ananya-deshmukh-vp',
    currentRole: 'Vice Principal',
    organisation: 'Oakridge Valley High School',
    location: 'Nagpur, India',
    headline: 'Vice Principal (Senior Wing) | CBSE Academic Coordinator & Pedagogical Mentor',
    commentText:
      'As a school administrator, I get 15 cold emails a week that I delete immediately—but when a former principal refers a partner, we always schedule a review.',
    commentedAt: '2026-12-05',
  },

  // POST-04 comments (4)
  {
    id: 'CMT-017',
    postId: 'POST-04',
    postUrl: BENCHMARK_POSTS[3].url,
    commenterName: 'Deepak Joshi',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-deepak-joshi-director',
    currentRole: 'Academic Director (Group Schools)',
    organisation: 'Horizon Public Schools Network (9 Campuses)',
    location: 'Hyderabad, India',
    headline: 'Group Academic Director overseeing 9 K-12 Campuses & 14,000 Students | Former Principal | CBSE Resource Person',
    commentText:
      'We cancelled two well-known platforms last year solely because teacher handholding stopped 30 days after onboarding. Implementation support wins renewals.',
    commentedAt: '2026-11-29',
  },
  {
    id: 'CMT-018',
    postId: 'POST-04',
    postUrl: BENCHMARK_POSTS[3].url,
    commenterName: 'Dr. Anuradha Menon',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-anuradha-menon-k12',
    currentRole: 'Independent School Transformation Advisor',
    organisation: 'Menon K-12 Advisory (18 Partner Schools)',
    location: 'Bengaluru, India',
    headline: 'Former CBSE Principal (22 yrs) | Advising 18 K-12 School Boards on NEP Implementation, Academic Audits & Vendor Selection',
    commentText:
      'Kavita, this should be mandatory reading for every EdTech customer success team. Teacher adoption audits every quarter should be written into school SLAs.',
    commentedAt: '2026-11-30',
  },
  {
    id: 'CMT-019',
    postId: 'POST-04',
    postUrl: BENCHMARK_POSTS[3].url,
    commenterName: 'Devika Sharma',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-devika-sharma-policy',
    currentRole: 'Senior Fellow, School Systems & Policy',
    organisation: 'Centre for Foundational Learning Research',
    location: 'New Delhi, India',
    headline: 'Education Policy Researcher | Public-Private K-12 Quality Frameworks & State Assessment Systems',
    commentText:
      'Our field studies across 120 budget private schools show the exact same pattern—technology fails without structured teacher coaching.',
    commentedAt: '2026-11-30',
  },
  {
    id: 'CMT-020',
    postId: 'POST-04',
    postUrl: BENCHMARK_POSTS[3].url,
    commenterName: 'Karanveer Gill',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-karanveer-gill-ld',
    currentRole: 'Corporate Learning & Development Manager',
    organisation: 'TechNova Global Consulting',
    location: 'Chandigarh, India',
    headline: 'Enterprise L&D | Leadership Coaching & Corporate Upskilling Programs for IT Teams',
    commentText:
      'Same challenge in enterprise L&D renewals—adoption metrics matter far more than license counts.',
    commentedAt: '2026-12-01',
  },

  // POST-05 comments (3)
  {
    id: 'CMT-021',
    postId: 'POST-05',
    postUrl: BENCHMARK_POSTS[4].url,
    commenterName: 'Harshvardhan Singhania',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-harshvardhan-singhania',
    currentRole: 'Managing Trustee & Secretary',
    organisation: 'Shiksha Jyoti Educational Trust (12 K-12 Campuses)',
    location: 'Jaipur, India',
    headline: 'Managing Trustee across 12 CBSE & IB Schools | Vice President, Rajasthan Independent Schools Consortium',
    commentText:
      'Before signing any 3-year institutional agreement, I call two fellow trustees in our state consortium to ask how the vendor performed during admissions season.',
    commentedAt: '2026-11-24',
  },
  {
    id: 'CMT-022',
    postId: 'POST-05',
    postUrl: BENCHMARK_POSTS[4].url,
    commenterName: 'Shalini Banerjee',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-shalini-banerjee-network',
    currentRole: 'Founder & Convener',
    organisation: 'National School Leaders Collective',
    location: 'New Delhi, India',
    headline: 'Edu-Entrepreneur | Building a Peer Network of 280+ K-12 Principals, School Owners & Directors | Annual School Leadership Conclave',
    commentText:
      'Peer validation across city school associations is the single strongest lever in K-12. Glad someone finally said this openly!',
    commentedAt: '2026-11-25',
  },
  {
    id: 'CMT-023',
    postId: 'POST-05',
    postUrl: BENCHMARK_POSTS[4].url,
    commenterName: 'Raghavendra Patel',
    profileUrl: 'https://www.linkedin.com/in/demo-fixture-raghavendra-patel-owner',
    currentRole: 'Chairman & School Owner',
    organisation: 'Greenwood International Academies (3 Campuses)',
    location: 'Ahmedabad, India',
    headline: 'K-12 School Promoter & Owner | Executive Committee Member, Gujarat Private Schools Federation',
    commentText:
      'As a school promoter, parent word-of-mouth drives our admissions. Every vendor we bring onto campus must strengthen that trust.',
    commentedAt: '2026-11-25',
  },
];
