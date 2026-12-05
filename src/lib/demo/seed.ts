import "server-only";
import type {
  AccountStatus,
  AccountType,
  Announcement,
  AuditEntry,
  CandidateSnapshot,
  CompanyPlan,
  CompanyStatus,
  EmployerRole,
  NotificationPreferences,
  Permission,
  PlatformConfig,
  PlatformModule,
  SecurityPolicy,
  StageKey,
  StaffRole,
} from "@/lib/types";
import { notificationTopics, stageKeys } from "@/lib/types";
import { createRandom, type Random } from "./random";

/*
 * DEMO DATA - development only. A deterministic world (same data on every
 * start, relative to the moment it's built) with fictional people and
 * companies. Bump `seedVersion` to rebuild it without restarting the server.
 */

export const seedVersion = 3;

/** Every seeded account signs in with this password in demo mode. Never used in production. */
export const demoPassword = "Bluespark@Demo1";

export type DemoCandidate = CandidateSnapshot & {
  /** When the current verification submission was made (pending or decided). */
  submittedAt: string | null;
  listingRequestedAt: string | null;
};

export type DemoUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  accountType: AccountType;
  status: AccountStatus;
  statusReason: string | null;
  statusChangedAt: string | null;
  roleId: string | null;
  companyId: string | null;
  employerRole: EmployerRole | null;
  title: string | null;
  emailVerified: boolean;
  timeZone: string;
  createdAt: string;
  lastActiveAt: string | null;
  lastSignInAt: string | null;
  lastSignInIp: string | null;
  candidate: DemoCandidate | null;
};

export type DemoRole = Omit<StaffRole, "memberCount">;

export type DemoCompany = {
  id: string;
  name: string;
  industry: string;
  size: string;
  headquarters: string;
  website: string;
  about: string;
  status: CompanyStatus;
  statusNote: string | null;
  plan: CompanyPlan;
  registeredAt: string;
  reviewedAt: string | null;
  lastActiveAt: string | null;
};

export type DemoPayment = {
  id: string;
  userId: string;
  planName: string;
  amount: number;
  currency: "INR";
  status: "captured" | "failed" | "refunded";
  method: string;
  createdAt: string;
};

export type DemoDecision = {
  id: string;
  candidateId: string;
  kind: "verification" | "listing";
  outcome: "verified" | "changes_required" | "rejected" | "approve" | "reject";
  submittedAt: string;
  decidedAt: string;
  reviewerId: string;
};

export type DemoSession = { token: string; userId: string; createdAt: string; expiresAt: string };

export type DemoWorld = {
  version: number;
  builtAt: number;
  sequence: number;
  users: DemoUser[];
  roles: DemoRole[];
  companies: DemoCompany[];
  payments: DemoPayment[];
  decisions: DemoDecision[];
  audit: AuditEntry[];
  modules: PlatformModule[];
  announcements: Announcement[];
  config: PlatformConfig;
  security: SecurityPolicy;
  notificationPrefs: Record<string, NotificationPreferences>;
  sessions: DemoSession[];
  failedSignIns: Record<string, { count: number; lockedUntil: number | null }>;
};

/* ----------------------------------------------------------------------------
 * Reference data
 * ------------------------------------------------------------------------- */

const firstNames = [
  "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan", "Krishna", "Ishaan", "Shaurya", "Atharv",
  "Advik", "Pranav", "Rudra", "Kabir", "Dhruv", "Yash", "Rohan", "Karthik", "Nikhil", "Varun", "Manav", "Tanish",
  "Aanya", "Diya", "Saanvi", "Ananya", "Aadhya", "Pari", "Anika", "Navya", "Myra", "Sara", "Ira", "Riya",
  "Meera", "Kavya", "Nisha", "Pooja", "Sneha", "Tanvi", "Shreya", "Ishita", "Neha", "Divya", "Aditi", "Khushi",
  "Farhan", "Zoya", "Imran", "Ayesha", "Joseph", "Maria", "Harpreet", "Gurleen", "Lakshmi", "Venkat", "Deepa", "Suresh",
];

const lastNames = [
  "Sharma", "Verma", "Gupta", "Mehta", "Iyer", "Nair", "Reddy", "Rao", "Patel", "Shah", "Joshi", "Kulkarni",
  "Deshmukh", "Banerjee", "Chatterjee", "Bose", "Das", "Mukherjee", "Pillai", "Menon", "Krishnan", "Subramanian",
  "Agarwal", "Bansal", "Malhotra", "Kapoor", "Khanna", "Chopra", "Singh", "Gill", "Sandhu", "Khan", "Siddiqui",
  "Fernandes", "D'Souza", "Thomas", "Hegde", "Shetty", "Naidu", "Choudhary",
];

const cities = [
  "Bengaluru", "Pune", "Mumbai", "Hyderabad", "Chennai", "Delhi NCR", "Kolkata", "Ahmedabad", "Jaipur", "Kochi", "Indore", "Chandigarh",
];

const headlines = [
  "Frontend developer · React & TypeScript",
  "Backend engineer · Node.js, PostgreSQL",
  "Full-stack developer · Next.js",
  "Data analyst · SQL, Power BI",
  "QA engineer · Playwright, Cypress",
  "Android developer · Kotlin",
  "DevOps engineer · AWS, Terraform",
  "UI/UX designer · Figma",
  "Business analyst · Agile delivery",
  "Digital marketer · SEO & performance",
  "Java developer · Spring Boot",
  "Data scientist · Python, ML",
  "Customer success associate",
  "Accounts executive · Tally, GST",
  "HR generalist · Talent acquisition",
];

const companyNames = [
  "Finlytics", "Nimbus Labs", "Pixelcraft Studio", "Quantiva", "Brightpath Logistics", "Kaveri Foods", "Orbitron Systems",
  "Lumen Health", "Tidewater Analytics", "Saffron Retail", "Cobalt Cloud", "Monsoon Media", "Arcadia EdTech", "Vertex Mobility",
  "Greenleaf Agritech", "Helix Biotech", "Northstar Consulting", "Banyan Insurance", "Copperline Manufacturing", "Zenith Payments",
  "Indigo Travel Tech", "Marigold Hospitality", "Sundial Energy", "Kestrel Security", "Riverbend Housing", "Peacock Apparel",
  "Silverline Telecom", "Atlas Freight", "Neem Wellness", "Coral Commerce", "Granite Infra", "Lotus Learning", "Ember Games",
  "Harbor Fintech", "Polaris Robotics", "Juniper HR Tech",
];

const industries = ["Fintech", "SaaS", "E-commerce", "Healthcare", "Logistics", "EdTech", "Manufacturing", "Consulting", "Media", "Retail"];
const sizes = ["11-50", "51-200", "201-500", "501-1000", "1000+"];
const designations = ["HR Manager", "Talent Acquisition Lead", "Recruitment Manager", "Head of People", "Founder", "Hiring Manager"];

const plans: Record<string, { credits: number; seats: number }> = {
  Starter: { credits: 50, seats: 2 },
  Growth: { credits: 200, seats: 5 },
  Enterprise: { credits: 1000, seats: 15 },
};

export const candidatePlan = { name: "Career Pro", amount: 299_900 };

const roleDefinitions: (Omit<DemoRole, "createdAt" | "updatedAt"> & { createdDaysAgo: number })[] = [
  {
    id: "role_super_admin",
    key: "super_admin",
    name: "Super Admin",
    description: "Unrestricted access to every module, including roles, permissions and platform security.",
    permissions: [],
    system: true,
    locked: true,
    createdDaysAgo: 400,
  },
  {
    id: "role_admin",
    key: "admin",
    name: "Admin",
    description: "Runs day-to-day operations: users, employers, reviews, reports and announcements.",
    permissions: [
      "users.view", "users.manage", "employers.view", "employers.manage", "verifications.review", "listings.review",
      "reports.view", "reports.export", "audit.view", "platform.manage",
    ],
    system: true,
    locked: false,
    createdDaysAgo: 400,
  },
  {
    id: "role_interviewer",
    key: "interviewer",
    name: "Interviewer",
    description: "Runs expert interviews from the talent portal. No admin console access by default.",
    permissions: [],
    system: true,
    locked: false,
    createdDaysAgo: 400,
  },
  {
    id: "role_recruiter",
    key: "recruiter",
    name: "Recruiter",
    description: "Works with listed talent from the talent portal. No admin console access by default.",
    permissions: [],
    system: true,
    locked: false,
    createdDaysAgo: 400,
  },
  {
    id: "role_support",
    key: "support_agent",
    name: "Support Agent",
    description: "Helps candidates and employers with their accounts.",
    permissions: ["users.view", "users.manage", "employers.view", "audit.view"],
    system: false,
    locked: false,
    createdDaysAgo: 160,
  },
  {
    id: "role_finance",
    key: "finance_analyst",
    name: "Finance Analyst",
    description: "Tracks revenue and payment reports.",
    permissions: ["reports.view", "reports.export"],
    system: false,
    locked: false,
    createdDaysAgo: 90,
  },
];

const staffDefinitions: { first: string; last: string; email: string; roleId: string; title: string; status?: AccountStatus; daysAgo: number }[] = [
  { first: "Aarav", last: "Mehta", email: "aarav.mehta@bluespark.example", roleId: "role_super_admin", title: "Head of Platform", daysAgo: 400 },
  { first: "Nisha", last: "Rao", email: "nisha.rao@bluespark.example", roleId: "role_super_admin", title: "Chief Operating Officer", daysAgo: 395 },
  { first: "Kabir", last: "Shah", email: "kabir.shah@bluespark.example", roleId: "role_admin", title: "Operations Lead", daysAgo: 330 },
  { first: "Meera", last: "Iyer", email: "meera.iyer@bluespark.example", roleId: "role_admin", title: "Talent Operations Manager", daysAgo: 300 },
  { first: "Rohan", last: "Gupta", email: "rohan.gupta@bluespark.example", roleId: "role_admin", title: "Operations Associate", status: "inactive", daysAgo: 280 },
  { first: "Sana", last: "Khan", email: "sana.khan@bluespark.example", roleId: "role_support", title: "Support Specialist", daysAgo: 150 },
  { first: "Dev", last: "Patel", email: "dev.patel@bluespark.example", roleId: "role_support", title: "Support Specialist", daysAgo: 120 },
  { first: "Ishaan", last: "Verma", email: "ishaan.verma@bluespark.example", roleId: "role_finance", title: "Finance Analyst", daysAgo: 85 },
  { first: "Priya", last: "Nair", email: "priya.nair@bluespark.example", roleId: "role_interviewer", title: "Senior Frontend Engineer", daysAgo: 260 },
  { first: "Arjun", last: "Menon", email: "arjun.menon@bluespark.example", roleId: "role_interviewer", title: "Engineering Manager", daysAgo: 240 },
  { first: "Kavya", last: "Reddy", email: "kavya.reddy@bluespark.example", roleId: "role_interviewer", title: "Data Science Lead", daysAgo: 200 },
  { first: "Vikram", last: "Joshi", email: "vikram.joshi@bluespark.example", roleId: "role_interviewer", title: "Principal Engineer", status: "pending", daysAgo: 3 },
  { first: "Ananya", last: "Bose", email: "ananya.bose@bluespark.example", roleId: "role_recruiter", title: "Talent Partner", daysAgo: 210 },
  { first: "Siddharth", last: "Kulkarni", email: "siddharth.kulkarni@bluespark.example", roleId: "role_recruiter", title: "Talent Partner", daysAgo: 70 },
];

export const platformModules: Omit<PlatformModule, "updatedAt" | "updatedBy">[] = [
  { key: "plan_payments", name: "Plan payments", description: "Razorpay checkout for candidate plans.", portal: "talent", enabled: true },
  { key: "verification_uploads", name: "Verification uploads", description: "Candidates upload ID and education documents for review.", portal: "talent", enabled: true },
  { key: "ai_interviews", name: "AI mock interviews", description: "Practice interviews scored by AI.", portal: "talent", enabled: true },
  { key: "expert_interviews", name: "Expert interviews", description: "Candidates book one-to-one interviews with Bluespark experts.", portal: "talent", enabled: true },
  { key: "hiring_listing", name: "Hiring portal listing", description: "Verified candidates request to be listed for employers.", portal: "talent", enabled: true },
  { key: "talent_discovery", name: "Talent discovery", description: "Employers search and filter the candidate database.", portal: "employers", enabled: true },
  { key: "resume_downloads", name: "Resume search & downloads", description: "Full-text resume search and credit-metered downloads.", portal: "employers", enabled: true },
  { key: "employer_messaging", name: "Candidate messaging", description: "Employer–candidate conversations.", portal: "employers", enabled: true },
  { key: "interview_scheduling", name: "Interview scheduling", description: "Employers schedule interviews and record feedback.", portal: "employers", enabled: true },
  { key: "employer_analytics", name: "Employer analytics", description: "Discovery and engagement reports for companies.", portal: "employers", enabled: false },
  { key: "contact_enquiries", name: "Contact & enquiry forms", description: "Enquiries from the public website.", portal: "website", enabled: true },
];

export function defaultNotificationPreferences(): NotificationPreferences {
  return Object.fromEntries(
    notificationTopics.map((topic) => [topic, { email: true, inApp: topic !== "weekly_digest" }])
  ) as NotificationPreferences;
}

/* ----------------------------------------------------------------------------
 * Builder
 * ------------------------------------------------------------------------- */

const hour = 3_600_000;
const day = 24 * hour;

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "");
}

function ip(random: Random) {
  return `${random.pick([49, 103, 106, 117, 122, 157, 182])}.${random.int(10, 250)}.${random.int(1, 250)}.${random.int(2, 250)}`;
}

function phone(random: Random) {
  return `+91${random.pick(["98", "97", "96", "88", "79", "70"])}${String(random.int(10_000_000, 99_999_999))}`;
}

export function buildWorld(): DemoWorld {
  const random = createRandom(20261204);
  const now = Date.now();
  const at = (ms: number) => new Date(ms).toISOString();
  let sequence = 1000;
  const id = (prefix: string) => `${prefix}_${(sequence++).toString(36)}`;

  const roles: DemoRole[] = roleDefinitions.map(({ createdDaysAgo, ...role }) => ({
    ...role,
    permissions: role.permissions as Permission[],
    createdAt: at(now - createdDaysAgo * day),
    updatedAt: at(now - Math.min(createdDaysAgo, random.int(5, 60)) * day),
  }));

  const users: DemoUser[] = [];
  const usedEmails = new Set<string>();
  const person = () => {
    for (;;) {
      const firstName = random.pick(firstNames);
      const lastName = random.pick(lastNames);
      const base = `${slug(firstName)}.${slug(lastName)}`;
      const email = usedEmails.has(`${base}@`) ? `${base}${random.int(2, 99)}@` : `${base}@`;
      if (!usedEmails.has(email)) {
        usedEmails.add(email);
        return { firstName, lastName, handle: email };
      }
    }
  };

  /* Staff ------------------------------------------------------------------- */
  for (const staff of staffDefinitions) {
    const createdAt = now - staff.daysAgo * day;
    const status = staff.status ?? "active";
    const lastActive = status === "active" ? now - random.int(1, 72) * hour : status === "inactive" ? now - random.int(20, 40) * day : null;
    users.push({
      id: id("usr"),
      firstName: staff.first,
      lastName: staff.last,
      email: staff.email,
      phone: phone(random),
      accountType: "staff",
      status,
      statusReason: status === "inactive" ? "Left the company." : null,
      statusChangedAt: status === "inactive" ? at(now - 18 * day) : null,
      roleId: staff.roleId,
      companyId: null,
      employerRole: null,
      title: staff.title,
      emailVerified: status !== "pending",
      timeZone: "Asia/Kolkata",
      createdAt: at(createdAt),
      lastActiveAt: lastActive ? at(lastActive) : null,
      lastSignInAt: lastActive ? at(lastActive - random.int(1, 6) * hour) : null,
      lastSignInIp: lastActive ? ip(random) : null,
      candidate: null,
    });
  }
  const reviewers = users.filter((user) => user.roleId === "role_admin" || user.roleId === "role_super_admin");

  /* Candidates -------------------------------------------------------------- */
  const stageWeights: [StageKey, number][] = [
    ["profile", 26], ["plan", 14], ["verification", 18], ["ai_interview", 12], ["expert_interview", 10], ["listing", 8], ["hiring", 12],
  ];
  const pickStage = () => {
    let roll = random.next() * 100;
    for (const [stage, weight] of stageWeights) {
      roll -= weight;
      if (roll <= 0) return stage;
    }
    return "profile" as StageKey;
  };

  const payments: DemoPayment[] = [];
  const decisions: DemoDecision[] = [];
  const methods = ["UPI", "UPI", "UPI", "UPI", "Card", "Card", "Card", "Netbanking", "Wallet"];

  for (let index = 0; index < 240; index += 1) {
    const { firstName, lastName, handle } = person();
    // Density rises towards today, so the growth curve looks like a growing platform.
    const createdAt = now - Math.max(0.05, 365 * (1 - Math.sqrt(random.next()))) * day;
    const ageDays = (now - createdAt) / day;
    let stage = ageDays < 2 ? "profile" : pickStage();
    if (ageDays < 10 && stageKeys.indexOf(stage) > 2) stage = "verification";
    const stageIndex = stageKeys.indexOf(stage);

    let verificationStatus: DemoCandidate["verificationStatus"] = "not_started";
    let submittedAt: number | null = null;
    if (stage === "verification") {
      verificationStatus = random.chance(0.62) ? "pending_review" : random.chance(0.75) ? "changes_required" : "rejected";
      submittedAt = Math.min(now - hour, createdAt + random.int(1, 6) * day);
      if (verificationStatus === "pending_review") submittedAt = now - random.int(2, 110) * hour;
    } else if (stageIndex > stageKeys.indexOf("verification")) {
      verificationStatus = "verified";
      submittedAt = createdAt + random.int(1, 4) * day;
    }

    let listingStatus: DemoCandidate["listingStatus"] = "not_eligible";
    let listingRequestedAt: number | null = null;
    if (stage === "listing") {
      listingStatus = random.chance(0.55) ? "pending_approval" : random.chance(0.6) ? "ready" : "rejected";
      if (listingStatus !== "ready") listingRequestedAt = now - random.int(3, 90) * hour;
    } else if (stage === "hiring") {
      listingStatus = random.chance(0.92) ? "listed" : "paused";
      listingRequestedAt = Math.min(now - 2 * day, createdAt + random.int(20, 40) * day);
    }

    const hiringStatus: DemoCandidate["hiringStatus"] =
      stage === "hiring" ? random.pick(["available", "available", "shortlisted", "interviewing", "offer_received", "hired", "not_selected"] as const) : "not_listed";

    const paid = stageIndex > stageKeys.indexOf("plan");
    const status: AccountStatus = ageDays < 1 && random.chance(0.5) ? "pending" : random.chance(0.05) ? "inactive" : "active";
    const lastActiveAt = status === "pending" ? null : Math.min(now - 10 * 60_000, createdAt + random.next() * (now - createdAt));
    const userId = id("usr");

    users.push({
      id: userId,
      firstName,
      lastName,
      email: `${handle}${random.pick(["gmail.example", "outlook.example", "mail.example"])}`,
      phone: phone(random),
      accountType: "candidate",
      status,
      statusReason: status === "inactive" ? random.pick(["Duplicate account.", "Requested by the candidate.", "Fake documents submitted."]) : null,
      statusChangedAt: status === "inactive" ? at(Math.min(now - hour, createdAt + 5 * day)) : null,
      roleId: null,
      companyId: null,
      employerRole: null,
      title: null,
      emailVerified: status !== "pending",
      timeZone: "Asia/Kolkata",
      createdAt: at(createdAt),
      lastActiveAt: lastActiveAt ? at(lastActiveAt) : null,
      lastSignInAt: lastActiveAt ? at(lastActiveAt) : null,
      lastSignInIp: lastActiveAt ? ip(random) : null,
      candidate: {
        headline: random.pick(headlines),
        city: random.pick(cities),
        stage,
        planName: paid ? candidatePlan.name : null,
        verificationStatus,
        listingStatus,
        hiringStatus,
        submittedAt: submittedAt ? at(submittedAt) : null,
        listingRequestedAt: listingRequestedAt ? at(listingRequestedAt) : null,
      },
    });

    /* Payments: one captured purchase for paid candidates, plus failed attempts. */
    const paidAt = Math.min(now - hour, createdAt + random.int(1, 3) * day);
    if (paid || (stage === "plan" && random.chance(0.35))) {
      if (random.chance(0.22) || !paid) {
        payments.push({
          id: id("pay"),
          userId,
          planName: candidatePlan.name,
          amount: candidatePlan.amount,
          currency: "INR",
          status: "failed",
          method: random.pick(methods),
          createdAt: at(paidAt - random.int(1, 20) * 60_000),
        });
      }
      if (paid) {
        payments.push({
          id: id("pay"),
          userId,
          planName: candidatePlan.name,
          amount: candidatePlan.amount,
          currency: "INR",
          status: random.chance(0.03) ? "refunded" : "captured",
          method: random.pick(methods),
          createdAt: at(paidAt),
        });
      }
    }

    /* Review decisions already made. */
    if (submittedAt && verificationStatus !== "pending_review" && verificationStatus !== "not_started") {
      decisions.push({
        id: id("dec"),
        candidateId: userId,
        kind: "verification",
        outcome: verificationStatus === "verified" ? "verified" : verificationStatus,
        submittedAt: at(submittedAt),
        decidedAt: at(Math.min(now - 30 * 60_000, submittedAt + random.int(4, 70) * hour)),
        reviewerId: random.pick(reviewers).id,
      });
    }
    if (listingRequestedAt && (listingStatus === "listed" || listingStatus === "paused" || listingStatus === "rejected")) {
      decisions.push({
        id: id("dec"),
        candidateId: userId,
        kind: "listing",
        outcome: listingStatus === "rejected" ? "reject" : "approve",
        submittedAt: at(listingRequestedAt),
        decidedAt: at(Math.min(now - 30 * 60_000, listingRequestedAt + random.int(2, 40) * hour)),
        reviewerId: random.pick(reviewers).id,
      });
    }
  }

  /* Employers --------------------------------------------------------------- */
  const companies: DemoCompany[] = [];
  companyNames.forEach((name, index) => {
    const status: CompanyStatus = index < 6 ? "pending" : index < 32 ? "active" : index < 35 ? "suspended" : "rejected";
    const registeredAt = status === "pending" ? now - random.int(4, 230) * hour : now - random.int(15, 360) * day;
    const planName = status === "pending" ? "Starter" : random.pick(["Starter", "Growth", "Growth", "Enterprise"]);
    const plan = plans[planName];
    const companyId = id("cmp");
    const reviewedAt = status === "pending" ? null : registeredAt + random.int(3, 48) * hour;
    const memberCount = status === "active" ? random.int(1, Math.min(plan.seats, 5)) : 1;
    const city = random.pick(cities);

    companies.push({
      id: companyId,
      name,
      industry: random.pick(industries),
      size: random.pick(sizes),
      headquarters: city,
      website: `https://${slug(name).replace(/\./g, "")}.example`,
      about: `${name} is a ${random.pick(["fast-growing", "profitable", "venture-backed", "family-owned"])} ${random.pick(industries).toLowerCase()} company headquartered in ${city}.`,
      status,
      statusNote:
        status === "suspended"
          ? random.pick(["Unpaid invoices for two cycles.", "Reported for spam messages to candidates.", "Requested a pause by the company."])
          : status === "rejected"
            ? "Couldn't verify the company's registration documents."
            : null,
      plan: {
        name: planName,
        resumeCredits: { used: status === "pending" ? 0 : random.int(0, Math.floor(plan.credits * 0.9)), total: plan.credits },
        seats: { used: memberCount, total: plan.seats },
        renewsAt: new Date(now + random.int(3, 300) * day).toISOString().slice(0, 10),
      },
      registeredAt: at(registeredAt),
      reviewedAt: reviewedAt ? at(Math.min(now - hour, reviewedAt)) : null,
      lastActiveAt: status === "active" ? at(now - random.int(1, 240) * hour) : null,
    });

    for (let member = 0; member < memberCount; member += 1) {
      const { firstName, lastName, handle } = person();
      const owner = member === 0;
      const joinedAt = owner ? registeredAt : registeredAt + random.int(1, 40) * day;
      const memberStatus: AccountStatus =
        status === "pending" ? "pending" : status === "suspended" || status === "rejected" ? "inactive" : random.chance(0.08) ? "pending" : "active";
      const lastActive = memberStatus === "active" ? now - random.int(1, 300) * hour : null;
      users.push({
        id: id("usr"),
        firstName,
        lastName,
        email: `${handle}${slug(name).replace(/\./g, "")}.example`,
        phone: phone(random),
        accountType: "employer",
        status: memberStatus,
        statusReason: memberStatus === "inactive" ? `Company ${status}.` : null,
        statusChangedAt: memberStatus === "inactive" ? at(Math.min(now - hour, (reviewedAt ?? registeredAt) + day)) : null,
        roleId: null,
        companyId,
        employerRole: owner ? "owner" : random.pick(["admin", "recruiter", "recruiter", "viewer"] as const),
        title: owner ? random.pick(designations) : random.pick(["Recruiter", "Talent Acquisition Specialist", "HR Executive", "Hiring Manager"]),
        emailVerified: memberStatus !== "pending" || status === "pending",
        timeZone: "Asia/Kolkata",
        createdAt: at(Math.min(now - hour, joinedAt)),
        lastActiveAt: lastActive ? at(lastActive) : null,
        lastSignInAt: lastActive ? at(lastActive) : null,
        lastSignInIp: lastActive ? ip(random) : null,
        candidate: null,
      });
    }
  });

  /* Platform ---------------------------------------------------------------- */
  const superAdmin = users[0];
  const operator = users[2];
  const modules: PlatformModule[] = platformModules.map((module) => ({
    ...module,
    updatedAt: at(now - random.int(5, 120) * day),
    updatedBy: module.enabled ? null : `${operator.firstName} ${operator.lastName}`,
  }));

  const announcements: Announcement[] = [
    {
      id: id("ann"),
      title: "Faster verification reviews",
      body: "Most verification submissions are now reviewed within 48 hours. Check your journey page for updates.",
      audience: "candidates",
      tone: "success",
      published: true,
      startsAt: at(now - 6 * day),
      endsAt: at(now + 20 * day),
      createdBy: `${operator.firstName} ${operator.lastName}`,
      createdAt: at(now - 7 * day),
      updatedAt: at(now - 6 * day),
    },
    {
      id: id("ann"),
      title: "Scheduled maintenance this Sunday",
      body: "The platform will be read-only on Sunday between 2:00 and 4:00 AM IST while we upgrade our servers.",
      audience: "everyone",
      tone: "warning",
      published: true,
      startsAt: at(now - day),
      endsAt: at(now + 4 * day),
      createdBy: `${superAdmin.firstName} ${superAdmin.lastName}`,
      createdAt: at(now - 2 * day),
      updatedAt: at(now - day),
    },
    {
      id: id("ann"),
      title: "New: compare up to four candidates",
      body: "Employers can now compare up to four shortlisted candidates side by side from the Compare page.",
      audience: "employers",
      tone: "info",
      published: false,
      startsAt: at(now + 3 * day),
      endsAt: null,
      createdBy: `${operator.firstName} ${operator.lastName}`,
      createdAt: at(now - day),
      updatedAt: at(now - day),
    },
    {
      id: id("ann"),
      title: "Diwali holiday support hours",
      body: "Support replies may take up to 48 hours during the Diwali week. Thank you for your patience.",
      audience: "everyone",
      tone: "info",
      published: true,
      startsAt: at(now - 40 * day),
      endsAt: at(now - 30 * day),
      createdBy: `${superAdmin.firstName} ${superAdmin.lastName}`,
      createdAt: at(now - 42 * day),
      updatedAt: at(now - 40 * day),
    },
  ];

  const notificationPrefs: Record<string, NotificationPreferences> = {};
  for (const user of users.filter((item) => item.accountType === "staff")) notificationPrefs[user.id] = defaultNotificationPreferences();

  const world: DemoWorld = {
    version: seedVersion,
    builtAt: now,
    sequence,
    users,
    roles,
    companies,
    payments,
    decisions,
    audit: [],
    modules,
    announcements,
    config: {
      platformName: "Bluespark Talents",
      supportEmail: "support@bluesparkstalents.com",
      supportPhone: "",
      defaultTimeZone: "Asia/Kolkata",
      candidateRegistration: true,
      employerRegistration: true,
      employerApprovalRequired: true,
      verificationSlaHours: 48,
      maintenanceMode: false,
      maintenanceMessage: "",
    },
    security: {
      requireStaffMfa: true,
      sessionTimeoutMinutes: 120,
      passwordMinLength: 12,
      maxLoginAttempts: 5,
      ipAllowlist: [],
    },
    notificationPrefs,
    sessions: [],
    failedSignIns: {},
  };

  world.audit = seedAudit(world, random);
  world.sequence = sequence + world.audit.length + 10;
  return world;
}

/* ----------------------------------------------------------------------------
 * Audit history: derived from the seeded records, so the log matches the data.
 * ------------------------------------------------------------------------- */

function seedAudit(world: DemoWorld, random: Random): AuditEntry[] {
  const entries: AuditEntry[] = [];
  const since = world.builtAt - 60 * day;
  const byId = new Map(world.users.map((user) => [user.id, user]));
  const roleName = (user: DemoUser) => world.roles.find((role) => role.id === user.roleId)?.name ?? "Staff";
  const actorOf = (user: DemoUser) => ({ id: user.id, name: `${user.firstName} ${user.lastName}`, email: user.email, role: roleName(user) });
  let counter = 0;
  const push = (entry: Omit<AuditEntry, "id">) => entries.push({ id: `aud_seed_${(counter++).toString(36)}`, ...entry });

  for (const decision of world.decisions) {
    const decidedAt = Date.parse(decision.decidedAt);
    if (decidedAt < since) continue;
    const reviewer = byId.get(decision.reviewerId)!;
    const candidate = byId.get(decision.candidateId)!;
    const name = `${candidate.firstName} ${candidate.lastName}`;
    const verification = decision.kind === "verification";
    push({
      at: decision.decidedAt,
      actor: actorOf(reviewer),
      action: verification ? "verification.decided" : "listing.decided",
      category: verification ? "verifications" : "listings",
      summary: verification
        ? `${decision.outcome === "verified" ? "Verified" : decision.outcome === "rejected" ? "Rejected" : "Requested changes to"} ${name}'s verification`
        : `${decision.outcome === "approve" ? "Approved" : "Rejected"} ${name}'s hiring-portal listing`,
      target: { type: "candidate", id: candidate.id, label: name },
      changes: [
        {
          field: verification ? "verificationStatus" : "listingStatus",
          from: verification ? "pending_review" : "pending_approval",
          to: verification ? decision.outcome : decision.outcome === "approve" ? "listed" : "rejected",
        },
      ],
      ip: reviewer.lastSignInIp,
      severity: decision.outcome === "rejected" || decision.outcome === "reject" ? "notice" : "info",
    });
  }

  const staffReviewers = world.users.filter((user) => user.roleId === "role_admin" || user.roleId === "role_super_admin");
  for (const company of world.companies) {
    if (!company.reviewedAt || Date.parse(company.reviewedAt) < since) continue;
    const reviewer = random.pick(staffReviewers);
    push({
      at: company.reviewedAt,
      actor: actorOf(reviewer),
      action: "employer.decided",
      category: "employers",
      summary: `${company.status === "rejected" ? "Rejected" : "Approved"} ${company.name}'s employer account`,
      target: { type: "company", id: company.id, label: company.name },
      changes: [{ field: "status", from: "pending", to: company.status === "rejected" ? "rejected" : "active" }],
      ip: reviewer.lastSignInIp,
      severity: company.status === "rejected" ? "notice" : "info",
    });
  }

  for (const user of world.users) {
    if (user.status !== "inactive" || !user.statusChangedAt || Date.parse(user.statusChangedAt) < since) continue;
    const actor = random.pick(staffReviewers);
    push({
      at: user.statusChangedAt,
      actor: actorOf(actor),
      action: "user.status_changed",
      category: "users",
      summary: `Deactivated ${user.firstName} ${user.lastName}`,
      target: { type: "user", id: user.id, label: `${user.firstName} ${user.lastName}` },
      changes: [{ field: "status", from: "active", to: "inactive" }],
      ip: actor.lastSignInIp,
      severity: user.accountType === "staff" ? "critical" : "notice",
    });
  }

  const staff = world.users.filter((user) => user.accountType === "staff" && user.status === "active");
  for (let index = 0; index < 70; index += 1) {
    const user = random.pick(staff);
    const time = world.builtAt - random.next() * 30 * day;
    push({
      at: new Date(time).toISOString(),
      actor: actorOf(user),
      action: "auth.signed_in",
      category: "auth",
      summary: `${user.firstName} ${user.lastName} signed in`,
      target: null,
      changes: [],
      ip: user.lastSignInIp,
      severity: "info",
    });
  }
  for (let index = 0; index < 4; index += 1) {
    const user = random.pick(staff);
    push({
      at: new Date(world.builtAt - random.next() * 20 * day).toISOString(),
      actor: null,
      action: "auth.sign_in_failed",
      category: "auth",
      summary: `Failed sign-in for ${user.email}`,
      target: { type: "user", id: user.id, label: `${user.firstName} ${user.lastName}` },
      changes: [],
      ip: `${random.int(20, 220)}.${random.int(1, 250)}.${random.int(1, 250)}.${random.int(2, 250)}`,
      severity: "notice",
    });
  }

  const superAdmin = world.users[0];
  const finance = world.roles.find((role) => role.id === "role_finance")!;
  push({
    at: finance.createdAt,
    actor: actorOf(superAdmin),
    action: "role.created",
    category: "roles",
    summary: `Created the ${finance.name} role`,
    target: { type: "role", id: finance.id, label: finance.name },
    changes: [{ field: "permissions", from: null, to: finance.permissions.join(", ") }],
    ip: superAdmin.lastSignInIp,
    severity: "critical",
  });
  const disabled = world.modules.find((module) => !module.enabled);
  if (disabled) {
    push({
      at: disabled.updatedAt,
      actor: actorOf(world.users[2]),
      action: "module.toggled",
      category: "platform",
      summary: `Turned off ${disabled.name}`,
      target: { type: "module", id: disabled.key, label: disabled.name },
      changes: [{ field: "enabled", from: "true", to: "false" }],
      ip: world.users[2].lastSignInIp,
      severity: "notice",
    });
  }
  push({
    at: new Date(world.builtAt - 12 * day).toISOString(),
    actor: actorOf(superAdmin),
    action: "settings.security_updated",
    category: "settings",
    summary: "Updated the security policy",
    target: { type: "settings", id: "security", label: "Security policy" },
    changes: [{ field: "requireStaffMfa", from: "false", to: "true" }],
    ip: superAdmin.lastSignInIp,
    severity: "critical",
  });

  return entries.filter((entry) => Date.parse(entry.at) <= world.builtAt).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}
