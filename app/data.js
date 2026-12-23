export const checked = "22 Dec 2026";
export const types = ["Internship", "Freelance", "Part-time", "Government"];
export const fields = [
  "Technology",
  "Design",
  "Data",
  "Marketing",
  "Writing",
  "Video",
  "Teaching",
  "Business",
  "Engineering",
];
export const cities = [
  "Pune",
  "Mumbai",
  "Bengaluru",
  "Delhi",
  "Noida",
  "Gurugram",
  "Hyderabad",
  "Chennai",
  "Kolkata",
  "Ahmedabad",
  "Nagpur",
  "Jaipur",
  "Indore",
  "Kochi",
  "Remote",
  "All India",
];
const study = [
  [
    "web",
    "Web development",
    0,
    "HTML, CSS, JavaScript, React & Next.js",
    "Build a responsive page with semantic HTML and CSS Grid.|Fetch and filter a list in JavaScript. Handle loading and errors.|Convert it to React components and deploy a demo with a short README.",
    "sscX432bMZo",
    "JavaScript in Hindi · Chai aur Code",
    "MDN Learn",
    "https://developer.mozilla.org/en-US/docs/Learn_web_development",
    "web development",
  ],
  [
    "dsa",
    "DSA for interviews",
    0,
    "Arrays, binary search, trees, graphs & DP",
    "Trace two pointers and binary search on paper. Explain what stays true at each step.|Practise stacks, queues, tree traversals and graph search.|Solve two timed problems and explain time and space complexity.",
    "WIrA4YexLRQ",
    "Quick sort · Striver",
    "Striver’s A2Z sheet",
    "https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet",
    "software",
  ],
  [
    "system",
    "System design",
    0,
    "APIs, databases, caching & queues",
    "Define requirements and endpoints for a campus events app.|Model users and events. Prevent duplicate signups and overbooking.|Draw a request flow and explain how a queue or cache helps at peak traffic.",
    "m8Icp_Cid5o",
    "System design · freeCodeCamp",
    "System Design Primer",
    "https://github.com/donnemartin/system-design-primer",
    "software",
  ],
  [
    "backend",
    "Backend with Node.js",
    0,
    "Express, REST APIs, Git, databases & tests",
    "Build a REST API with validation and consistent errors.|Store data and check who can read or edit each record.|Add integration tests and document a working demo.",
    "Oe421EPjeBE",
    "Node.js and Express · freeCodeCamp",
    "Full Stack Open",
    "https://fullstackopen.com/en/part3",
    "software",
  ],
  [
    "design",
    "UI & graphic design",
    1,
    "Figma, typography, layouts & prototypes",
    "Recreate a mobile screen with consistent spacing.|Connect reusable components into a clickable prototype.|Test with three classmates and document changes in a portfolio.",
    "jwCmIBJ8Jtc",
    "Figma basics · freeCodeCamp",
    "Figma Learn",
    "https://help.figma.com/hc/en-us",
    "design",
  ],
  [
    "data",
    "Data analytics",
    2,
    "Spreadsheets, SQL, charts & dashboards",
    "Clean duplicate rows and document missing data.|Use joins and aggregations to answer three questions.|Publish a dashboard with a practical recommendation.",
    "HXV3zeQKqGY",
    "SQL for beginners · freeCodeCamp",
    "SQLBolt practice",
    "https://sqlbolt.com/",
    "data",
  ],
  [
    "video",
    "Short-form video",
    5,
    "DaVinci Resolve, pacing, audio & captions",
    "Use clips you own to tell a story in 20 seconds.|Balance speech and music, add captions and export a vertical cut.|Create two opening hooks and include them in a showreel.",
    "jp0Ll-DeSaA",
    "Editing in Resolve · Blackmagic Design",
    "Resolve training",
    "https://www.blackmagicdesign.com/products/davinciresolve/training",
    "video editing",
  ],
  [
    "marketing",
    "Social media marketing",
    3,
    "Content calendars, campaigns & analytics",
    "Interview three people who follow a campus club.|Design a week of posts in Canva, each with one clear goal.|Measure clicks, saves and signups. Propose a new experiment.",
    "68mC70jSbek",
    "Marketing Hub · HubSpot",
    "HubSpot Academy",
    "https://academy.hubspot.com/courses/social-media",
    "social media",
  ],
  [
    "python",
    "Python development",
    0,
    "Functions, files, debugging & tests",
    "Practise lists and functions on a CSV file.|Build an expense tracker that handles invalid input.|Write tests and publish a sample repository.",
    "rfscVS0vtbw",
    "Python for beginners · freeCodeCamp",
    "Python tutorial",
    "https://docs.python.org/3/tutorial/",
    "Python",
  ],
  [
    "writing",
    "Content & copywriting",
    4,
    "Research, editing, SEO & brand voice",
    "Interview an event organiser and fact-check the brief.|Write a short story and adapt it for two audiences.|Publish your edited samples with a note about your writing choices.",
    "Pum2gV7N_9A",
    "Practical copywriting for beginners",
    "Google SEO guide",
    "https://developers.google.com/search/docs/fundamentals/seo-starter-guide",
    "copywriting",
  ],
  [
    "teach",
    "Maths tutoring",
    6,
    "Teaching, lesson planning & feedback",
    "Write five questions to check prior knowledge.|Explain fractions visually and solve a problem together.|Create a demo lesson, practice worksheet and answer key.",
    "N1X0vf5PUz4",
    "Teaching fractions · Khan Academy",
    "Khan Academy maths",
    "https://www.khanacademy.org/math",
    "tutor",
  ],
  [
    "business",
    "Business operations",
    7,
    "Excel, research, sales & communication",
    "Track leads for a campus event in a spreadsheet.|Create a pivot table showing results by segment.|Draft a summary and a sample follow-up email.",
    "Vl0H-qTclOg",
    "Excel for beginners · freeCodeCamp",
    "Microsoft Excel",
    "https://support.microsoft.com/en-us/excel",
    "business development",
  ],
  [
    "cad",
    "CAD & product design",
    8,
    "FreeCAD, constraints & technical drawing",
    "Sketch a desk organiser with dimensions.|Model and verify the clearances for each part.|Export a drawing and show two views of the model.",
    "S2ySQaKKiHA",
    "FreeCAD basics · MangoJelly",
    "FreeCAD docs",
    "https://www.freecad.org/documentation.php",
    "CAD",
  ],
];
export const paths = Object.fromEntries(
  study.map(([id, title, i, topics, tasks, video, lesson, site, url, q]) => [
    id,
    {
      id,
      title,
      field: fields[i],
      topics,
      tasks: tasks.split("|"),
      video,
      lesson,
      site,
      url,
      q,
    },
  ]),
);
export const groups = [
  [
    "Coding & web",
    ["Full-stack development", "backend"],
    ["Web design", "design"],
    ["Front-end development", "web"],
  ],
  [
    "Design & creative",
    ["Graphic design", "design"],
    ["Video editing", "video"],
    ["Presentation design", "design"],
  ],
  [
    "Sales & marketing",
    ["Social media marketing", "marketing"],
    ["SEO", "writing"],
    ["Sales & business development", "business"],
  ],
  [
    "Data science",
    ["Data analytics", "data"],
    ["Data extraction", "python"],
    ["Machine learning", "python"],
  ],
];
const entries = [
  [
    "auto",
    "Frontend Engineering Intern",
    "Auto Wisdom",
    0,
    "Remote",
    "4+ months",
    "React|Next.js|TypeScript",
    5000,
    "month",
    "web",
    "Wellfound",
    "https://wellfound.com/jobs/3534348-software-developer-frontend-intern-1-b-tech-2027-28",
    "2027-01-05",
    "Build and test customer-facing features for an automotive product.",
    "Pursuing B.Tech, B.E. or a related degree. Graduation in 2027 or 2028 preferred.|Show React components built with TypeScript and explain how you tested them.|Allow around 20–30 hours each week for at least four months.",
  ],
  [
    "reels",
    "Instagram Reels Editor",
    "Client on Freelancer.in",
    1,
    "Remote",
    "Fixed price",
    "Video editing|Instagram|Reels",
    600,
    "project",
    "video",
    "Freelancer.in",
    "https://www.freelancer.in/projects/social-media-marketing/engaging-instagram-reels-editing-40877695",
    "2026-12-27",
    "Turn supplied clips into ready-to-post short videos. The advertised budget covers the project before fees.",
    "Show one or two short edits with smooth pacing.|Confirm video count, captions, revision limits and delivery time before bidding.|Agree on a funded milestone and keep payments on the platform.",
    1500,
  ],
  [
    "enc",
    "Software & AI Intern",
    "Encendrix",
    0,
    "Kharadi, Pune",
    "3 months",
    "Python|APIs|Git",
    10000,
    "month",
    "backend",
    "Wellfound",
    "https://wellfound.com/jobs/5314500-software-ai-engineering-intern",
    "2027-01-10",
    "Debug software, write tests and prototype AI features with a Pune team.",
    "Know JavaScript or TypeScript, Python, or C# and .NET, plus Git and APIs.|Full-time in Kharadi starting around mid-January 2027. Check your timetable.|Share GitHub or one or two live projects and a short note on a tricky bug.",
  ],
  [
    "vision",
    "Maths Tutor",
    "Vision Coaching Classes",
    2,
    "Baner, Pune",
    "From 4 pm",
    "Mathematics|Teaching|CBSE",
    300,
    "hour",
    "teach",
    "Indeed",
    "https://in.indeed.com/viewjob?jk=ce8bb30f91cc691c",
    "2026-12-31",
    "Tutor classes 5–10 individually and prepare worksheets. The rate shown is the starting hourly amount.",
    "B.Sc., B.E., B.Tech, M.Sc. or equivalent listed. Ask whether current students qualify.|Prepare a simple worked example. Previous experience is preferred.|Check availability in Baner from 4 pm.",
  ],
  [
    "zen",
    "Python Developer Intern",
    "Zenotalent",
    0,
    "Remote",
    "6 months",
    "Python|Debugging|Testing",
    25000,
    "month",
    "python",
    "Unstop",
    "https://unstop.com/internships/python-developer-internship-zenotalent-1873034",
    "2027-01-01",
    "Build Python components, investigate bugs and document changes.",
    "Open to college students and freshers.|Practise programming fundamentals and explaining your reasoning.|Plan for six months of consistent remote work.",
  ],
  [
    "lim",
    "Social Media Marketer",
    "Limurse",
    2,
    "Remote",
    "3–4 hrs/day",
    "Canva|Copywriting|Analytics",
    2000,
    "month",
    "marketing",
    "Wellfound",
    "https://wellfound.com/jobs/5137622-customer-support-agent-remote-internship-part-time-clone",
    "2027-01-03",
    "Plan campaigns and measure clicks. The employer starts pay at the lower end and increases it with hours and performance.",
    "Share a social account you managed.|Write clear English. Use Canva, Sheets and basic video editing.|Allow at least three to four hours a day.",
    15000,
  ],
  [
    "vort",
    "Data Analytics Intern",
    "Vortizo AI",
    0,
    "Remote",
    "6 months",
    "Spreadsheets|Charts|Analysis",
    35000,
    "month",
    "data",
    "Unstop",
    "https://unstop.com/internships/data-analytics-internship-vortizo-ai-1850804",
    "2027-01-08",
    "Clean datasets, identify patterns and explain findings. Confirm the advertised stipend with the employer.",
    "Freshers and current students may apply.|Be comfortable with spreadsheets and reporting.|Be available remotely for six months.",
  ],
  [
    "react",
    "React Landing Page",
    "Client on Freelancer.in",
    1,
    "Remote",
    "Fixed price",
    "React|CSS|HTML",
    600,
    "project",
    "web",
    "Freelancer.in",
    "https://www.freelancer.in/projects/react-js/react-landing-page-development",
    "2026-12-23",
    "Build a responsive lead capture page from sketches. The client wants the implementation only.",
    "Show a responsive React sample.|Confirm form behaviour, mobile layout and delivery date.|Agree on a funded milestone and revision limits.",
    2500,
  ],
  [
    "cube",
    "Graphic Design Intern",
    "CubePrismGraphics",
    2,
    "Remote",
    "3 months",
    "Figma|Canva|Typography",
    0,
    "Paid · ask for rate",
    "design",
    "Unstop",
    "https://unstop.com/internships/graphic-design-internship-cubeprismgraphics-1874061",
    "2027-01-02",
    "Develop social and print designs for marketing briefs.",
    "Know layout and visual hierarchy.|Use Canva, Figma or Adobe design software.|Have a computer and reliable internet. Prior experience is optional.",
  ],
  [
    "roedl",
    "Marketing & Communications Intern",
    "Roedl India",
    0,
    "Pune",
    "3 months",
    "Copywriting|Adobe|Social media",
    0,
    "Ask about pay",
    "writing",
    "Unstop",
    "https://unstop.com/internships/marketing-internship-roedl-india-private-limited-1864982",
    "2026-12-29",
    "Prepare posts and visuals for a Pune consulting team from January to March 2027.",
    "Study or recent graduation in media, design, marketing or a related field.|Show writing and proofreading skills.|Know Adobe creative tools, LinkedIn and Instagram.",
  ],
  [
    "paytm",
    "Product Design Intern",
    "Paytm",
    0,
    "Noida",
    "On-site",
    "UI/UX|Visual design|A/B testing",
    0,
    "Ask about pay",
    "design",
    "Paytm Careers",
    "https://jobs.lever.co/paytm/c8082bf7-3201-492a-ac9e-dee0d1af7ed7",
    "2027-01-04",
    "Improve messaging and layout in the Paytm app.",
    "Check current eligibility and duration.|Prepare a case study showing your design choices.|Confirm on-site work in Noida.",
  ],
  [
    "pm",
    "PM Internship Scheme",
    "Ministry of Corporate Affairs",
    3,
    "India",
    "6 or 9 months",
    "Industry training|Workplace skills",
    9000,
    "month",
    "business",
    "PMIS",
    "https://pminternship.mca.gov.in/",
    null,
    "The 2026 pilot provides monthly support and a one-time ₹6,000 incidental grant. Check current districts, participating employers and application windows.",
    "The pilot covers eligible applicants aged 18–25, including final-year undergraduate and postgraduate students.|Final-year students need a college NOC confirming that the internship fits academic commitments.|Check remaining employment, income, education and exclusion rules on the portal.",
  ],
  [
    "aicte",
    "National Internship Portal",
    "AICTE",
    3,
    "India",
    "By listing",
    "Engineering|Research",
    0,
    "Varies by role",
    "cad",
    "AICTE",
    "https://internship.aicte-india.org/internships",
    null,
    "Explore government and industry internships across disciplines. Some opportunities are unpaid.",
    "Register with your academic details.|Check your branch, course, year and stipend.|Prepare a résumé and any required college approval.",
  ],
  [
    "meity",
    "Digital India Internship",
    "MeitY",
    3,
    "India",
    "By intake",
    "Technology|Policy",
    0,
    "See batch terms",
    "data",
    "Digital India",
    "https://intern.meity.gov.in/",
    null,
    "Explore technology and policy research in a seasonal government programme.",
    "Check the subject-specific qualifications for Indian students at recognised universities in India.|The eligibility page specifies at least 60% in the last qualifying examination.|Confirm the study year, documents and current intake dates.",
  ],
  [
    "nats",
    "National Apprenticeship Training",
    "NATS 2.0",
    3,
    "India",
    "By employer",
    "Industry|Technical training",
    0,
    "Stipend varies",
    "cad",
    "NATS",
    "https://nats.education.gov.in/",
    null,
    "Explore structured apprenticeships as you complete your studies.",
    "Check graduate, diploma or vocational eligibility.|Verify your passing year and previous training eligibility.|Review the training contract and duration with the employer.",
  ],
  [
    "ncs",
    "National Career Service",
    "Ministry of Labour & Employment",
    3,
    "India",
    "By listing",
    "Jobs|Career fairs",
    0,
    "Varies by role",
    "business",
    "NCS",
    "https://www.ncs.gov.in/",
    null,
    "Find jobs, counselling and nearby job fairs. Employers include private organisations.",
    "Register as a jobseeker and choose a location.|Check each employer, pay and qualification.|NCS services are free. Do not pay anyone for registration or interviews.",
  ],
];
// Only public, editorially selected IDs can be queried by the project checker.
const projects = {
  reels: { projectId: 40877695, reviewedDate: "2026-12-23" },
  react: { projectId: 39656200, reviewedDate: "2026-12-22" },
};
export const roles = entries.map(
  ([
    id,
    title,
    company,
    t,
    city,
    duration,
    tags,
    pay,
    unit,
    path,
    via,
    url,
    until,
    body,
    needs,
    high,
  ]) => ({
    id,
    title,
    company,
    type: types[t],
    city,
    duration,
    skills: tags.split("|"),
    pay,
    unit,
    path,
    via,
    url,
    until,
    body,
    needs: needs.split("|"),
    reviewedOn: checked,
    ...projects[id],
    high,
    field: paths[path].field,
  }),
);
export const indiaDate = (d = new Date()) =>
  new Date(d.getTime() + 19800000).toISOString().slice(0, 10);
export const current = (r, date) => !r.until || date < r.until;
export const local = (r, c) =>
  r.city.toLowerCase().split(", ").includes(c.toLowerCase());
export const nearby = (r, c) =>
  c === "All India" ||
  r.city === "Remote" ||
  local(r, c) ||
  (r.city === "India" && c !== "Remote");
export const score = (r, p) =>
  !p
    ? 0
    : (p.fields.includes(r.field) ? 8 : 0) +
      (p.types.includes(r.type) ? 6 : 0) +
      (local(r, p.city) ? 3 : 0) +
      (p.year === "Final year" && r.id === "pm" ? 4 : 0) +
      (p.hours === "Under 10" && r.type === "Freelance" ? 3 : 0) +
      r.skills.filter((s) => p.skills.includes(s)).length * 4;
export const net = (r, h, fee, cost) =>
  (r.unit === "hour" ? (h * 52) / 12 : 1) * r.pay * (1 - fee / 100) - cost;
export function boardTerms(query, kind, field) {
  const skill =
    query.trim() ||
    Object.values(paths).find((p) => p.field === field)?.q ||
    "";
  const focus =
    kind === "Part-time"
      ? "part time"
      : kind === "Government"
        ? "government internship"
        : kind === "Freelance"
          ? "freelance"
          : kind === "Internship" || !skill
            ? "internship"
            : "";
  const normalized = skill.toLowerCase().replaceAll("-", " ");
  const hasFocus =
    normalized.includes(focus) ||
    (focus === "internship" && /\binterns?\b/.test(normalized));
  const jobs = hasFocus ? skill : [skill, focus].filter(Boolean).join(" ");
  return {
    skill,
    jobs,
    service: skill || "web development",
    project: skill || "video editing",
  };
}
export function links(query, c, kind, field) {
  const enc = encodeURIComponent,
    city = ["Remote", "All India"].includes(c) ? "India" : c;
  const slug = (s) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const {
    skill,
    jobs: keywords,
    service,
    project,
  } = boardTerms(query, kind, field);
  const word = enc(
    keywords +
      (c === "Remote" && !/\bremote\b/i.test(keywords) ? " remote" : ""),
  );
  const p = slug(skill.replace(/\bintern(ship)?s?\b/gi, ""));
  const page =
    (c === "Remote" ? "work-from-home-" : "") +
    (p ? p + "-" : "") +
    (city === "India" ? "internships" : "internship-in-" + slug(city));
  const jobs = [
    [
      "LinkedIn",
      "https://www.linkedin.com/jobs/search/?keywords=" +
        word +
        "&location=" +
        enc(city) +
        (kind === "Internship"
          ? "&f_JT=I"
          : kind === "Part-time"
            ? "&f_JT=P"
            : "") +
        (c === "Remote" ? "&f_WT=2" : ""),
    ],
    ["Internshala", "https://internshala.com/internships/" + page + "/"],
    ["Indeed", "https://in.indeed.com/jobs?q=" + word + "&l=" + enc(city)],
    [
      "Unstop",
      "https://unstop.com/internships?searchTerm=" +
        enc(
          skill ||
            (kind === "Government" ? "government internship" : "internship"),
        ),
    ],
    [
      "Apna",
      "https://apna.co/jobs/" +
        (city === "India" ? "" : "jobs-in-" + slug(city)),
    ],
    ["Wellfound", "https://wellfound.com/location/india"],
  ];
  const gigs = [
    ["Upwork", "https://www.upwork.com/nx/search/jobs/?q=" + enc(service)],
    [
      "Freelancer.in",
      "https://www.freelancer.in/jobs/?keyword=" + enc(project),
    ],
    ["Fiverr", "https://www.fiverr.com/search/gigs?query=" + enc(service)],
  ];
  return kind === "Freelance" ? [...gigs, ...jobs] : [...jobs, ...gigs];
}
