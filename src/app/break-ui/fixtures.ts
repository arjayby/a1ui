import type { ActivityStatus } from "@/registry/blocks/activity-pill";
import type { ParticleShape } from "@/registry/blocks/particle-menu";
import type { TaskStep } from "@/registry/blocks/task-steps";

/*
 * One shape, five datasets. Every worst-case value is something a real person or product could
 * produce, or a limit the component itself sets (an 8-character code, 4 toasts at once). Nothing
 * here is filler, and nothing is fixed up for the component: it goes in through public props.
 */

export const states = ["demo", "worst", "empty", "one", "huge"] as const;
export type DataState = (typeof states)[number];
export const stateLabels: Record<DataState, string> = {
  demo: "Demo data",
  worst: "Worst case",
  empty: "Empty",
  one: "One",
  huge: "1,000 rows",
};

export type Person = { name: string; email: string; role?: string; src?: string };
export type Option = { value: string; label: string };
export type Copy = { title: string; body: string };
export type NumberCase = { name: string; value: number; locale: string; format?: Intl.NumberFormatOptions };

export type Fixture = {
  people: Person[];
  /** Choices for Select and Wheel Picker. */
  options: Option[];
  /** Choices for Tabs and Segmented Control. */
  views: Option[];
  tags: string[];
  trail: string[];
  toasts: (Copy & { type: "default" | "success" | "error"; action?: string })[];
  menu: { label: string; shortcut?: string }[];
  badges: { label?: string; count?: number; max?: number }[];
  pages: { count: number; current: number; previous: string; next: string };
  dialog: Copy & { confirm: string; cancel: string; trigger: string };
  hint: string;
  /** A paragraph for popovers, hover cards and sheet descriptions. */
  note: string;
  faq: Copy[];
  field: { label: string; description: string; placeholder: string; value: string; error: string };
  rules: string[];
  code: { label: string; length: 4 | 6 | 8; value: string };
  numbers: NumberCase[];
  rows: { from: string; subject: string; time: string; actions: string[] }[];
  photos: { src: string; alt: string; caption: string; width?: number; height?: number }[];
  button: { idle: string; busy: string; done: string; failed: string };
  commands: { label: string; description?: string; group?: string; shortcut?: string[] }[];
  steps: TaskStep[];
  activity: { status: ActivityStatus; title: string; detail: string; value?: number };
  marks: { label: string; shape: ParticleShape }[];
  cards: string[];
  sections: string[];
  phrases: string[];
  headline: string;
  spiral: string;
  reel: string[];
};

const svg = (width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#888"/><circle cx="${width / 2}" cy="${height / 2}" r="${Math.min(width, height) / 2}" fill="#333"/></svg>`,
  )}`;

const LONG_EMAIL = "bartholomew.fitzgerald@northwind-industries-holdings.example.com";
const LONG_URL =
  "https://example.com/workspaces/acme/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments&filter=unresolved";
const LONG_FILE = "Q3 Board Deck — FINAL (revised) v12 [approved by legal].pdf";
const CAMERA_FILE = "IMG_20250914_183022_HDR_portrait_edited_edited.HEIC";
const GERMAN = "Benachrichtigungseinstellungen";
const FRENCH = "Paramètres de confidentialité et de sécurité";
const TEAM = "Senior Product Design Engineer, Platform Infrastructure";
const CODER = "\u{1F469}\u{1F3FD}\u200D\u{1F4BB} Priya";

const options = (labels: string[]): Option[] =>
  labels.map((label, index) => ({ value: `option-${index}`, label }));

const demo: Fixture = {
  people: [
    {
      name: "Jane Doe",
      email: "jane@acme.test",
      role: "Designer",
      src: "/images/avatar-group/hollow-seer.svg",
    },
    { name: "Sam Lee", email: "sam@acme.test", role: "Engineer", src: "/images/avatar-group/mire-hag.svg" },
    { name: "Ana Ruiz", email: "ana@acme.test", role: "Writer" },
    { name: "Tom Park", email: "tom@acme.test", role: "Support" },
    { name: "Mia Chen", email: "mia@acme.test", role: "Engineer" },
  ],
  options: options(["Apple", "Banana", "Cherry", "Grape"]),
  views: options(["Overview", "Activity", "Settings"]),
  tags: ["design", "react"],
  trail: ["Home", "Projects", "Website", "Settings"],
  toasts: [
    { type: "success", title: "Changes saved", body: "Your profile is up to date." },
    { type: "default", title: "Event created", body: "Friday, 10:00 with the team.", action: "Undo" },
  ],
  menu: [{ label: "Open", shortcut: "⌘O" }, { label: "Rename" }, { label: "Duplicate", shortcut: "⌘D" }],
  badges: [{ label: "New" }, { label: "Inbox", count: 12 }, { count: 4 }],
  pages: { count: 10, current: 3, previous: "Previous", next: "Next" },
  dialog: {
    trigger: "Delete project",
    title: "Delete project?",
    body: "This removes the project and its files.",
    confirm: "Delete",
    cancel: "Cancel",
  },
  hint: "Add a link",
  note: "Anyone in the workspace can open this.",
  faq: [
    { title: "Is it free?", body: "Yes, for personal and commercial work." },
    { title: "Can I edit it?", body: "The source lives in your project." },
  ],
  field: {
    label: "Email",
    description: "We only use it to sign you in.",
    placeholder: "you@example.com",
    value: "jane@",
    error: "Enter a valid email",
  },
  rules: ["At least 8 characters", "A number", "A symbol"],
  code: { label: "One-time code", length: 6, value: "482913" },
  numbers: [{ name: "Members", value: 128, locale: "en-US" }],
  rows: [
    { from: "Jane Doe", subject: "Lunch on Friday?", time: "9:41", actions: ["Archive", "Delete"] },
    { from: "Sam Lee", subject: "Design review notes", time: "Mon", actions: ["Archive", "Delete"] },
  ],
  photos: [
    { src: "/images/lightbox/sand-dunes.webp", alt: "Sand dunes", caption: "Dunes at dusk" },
    { src: "/images/lightbox/glass-hare.webp", alt: "A glass hare", caption: "Glass hare" },
    { src: "/images/lightbox/coral-fan.webp", alt: "A coral fan", caption: "Coral fan" },
  ],
  button: { idle: "Save", busy: "Saving", done: "Saved", failed: "Failed" },
  commands: [
    { label: "New file", description: "Create a file", group: "Files", shortcut: ["⌘", "N"] },
    { label: "Open settings", group: "Navigation", shortcut: ["⌘", ","] },
    { label: "Invite people", group: "Team" },
  ],
  steps: [
    { id: "install", label: "Install packages", status: "done", durationMs: 3200 },
    { id: "build", label: "Build", status: "done", durationMs: 12400, detail: "14 routes." },
    { id: "deploy", label: "Deploy", status: "pending" },
  ],
  activity: { status: "progress", title: "Uploading", detail: "launch-film.mov, 248 MB.", value: 42 },
  marks: [
    { label: "About", shape: "ring" },
    { label: "Work", shape: "lattice" },
    { label: "Contact", shape: "halo" },
  ],
  cards: ["Film Reel", "ASCII Lens", "Shape Flow", "Spiral Text", "Task Steps", "Text Banner"],
  sections: ["Introduction", "Installation", "Usage", "API"],
  phrases: ["a1ui", "Components"],
  headline: "Ship it today",
  spiral: "THE CONTENT ARCHITECTURE · ",
  reel: ["OpenAI", "Anthropic", "Google", "Cohere", "Runway"],
};

const worst: Fixture = {
  people: [
    {
      name: "Aleksandra Wiśniewska-Kowalczyk",
      email: LONG_EMAIL,
      role: TEAM,
      src: "/images/avatar-group/does-not-exist.png",
    },
    { name: "Christopher Alexander Montgomery III", email: "a@b.test", role: "VP", src: svg(4000, 200) },
    { name: CODER, email: "first.last+billing-notifications@example.com", src: svg(200, 4000) },
    { name: "", email: "ops@sub.department.region.example.test" },
    { name: "J", email: "j@example.com", role: "" },
    { name: "王秀英", email: "wang@example.com" },
    { name: "نور الهدى عبد الرحمن", email: "nour@example.com" },
    { name: "Đặng Thị Ngọc Hân", email: "han@example.com" },
    { name: "  Sam   Lee ", email: "sam@example.com" },
    { name: "Sam Lee", email: "sam.lee@example.org" },
  ],
  options: options([
    TEAM,
    LONG_EMAIL,
    GERMAN,
    "J",
    "نور الهدى عبد الرحمن",
    "Đặng Thị Ngọc Hân",
    LONG_FILE,
    "Q3 Board Deck — FINAL (revised) v13 [rejected by legal].pdf",
  ]),
  views: options([GERMAN, FRENCH, "QA", "Invitation expired 12 days ago"]),
  tags: [
    "customer-feedback-from-enterprise-onboarding",
    LONG_URL,
    "q3",
    "a",
    "kundenzufriedenheit",
    "عاجل",
    "needs-review",
    "urgent",
    CODER,
    "frontend",
    "design",
    "Đặng Thị Ngọc Hân",
  ],
  trail: [
    "Home",
    "Northwind Industries Holdings",
    GERMAN,
    "Q",
    "9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f",
    LONG_FILE,
  ],
  toasts: [
    { type: "success", title: "J", body: "" },
    {
      type: "error",
      title: "TypeError: Cannot read properties of undefined (reading 'workspaceMemberships')",
      body: `POST ${LONG_URL} failed with status 504.`,
      action: "Benachrichtigungseinstellungen öffnen und erneut versuchen",
    },
    {
      type: "default",
      title: `${CAMERA_FILE} couldn’t be uploaded`,
      body: `The file is 1,284 MB and the limit for your plan is 250 MB. Ask ${LONG_EMAIL} to upgrade the workspace, or compress the file and try again.`,
      action: "Retry",
    },
  ],
  menu: [
    { label: "Open in Northwind Industries Holdings workspace", shortcut: "Ctrl+Shift+Alt+O" },
    { label: CAMERA_FILE, shortcut: "⌘D" },
    { label: GERMAN },
    { label: "J", shortcut: "F2" },
    { label: "نقل إلى مجلد آخر", shortcut: "⌘M" },
  ],
  badges: [
    { label: "Invitation expired 12 days ago" },
    { label: "Benachrichtigungseinstellungen", count: 1284 },
    { count: 12345678, label: "" },
    { count: 1284, max: 999 },
    { count: 1.5 },
    { count: -3 },
    { label: "Đặng" },
  ],
  pages: { count: 12846, current: 6423, previous: "Vorherige Seite", next: "Nächste Seite" },
  dialog: {
    trigger: `Delete ${CAMERA_FILE}`,
    title: `Delete ${CAMERA_FILE} from bartholomew-fitzgerald-northwind-industries-holdings-production?`,
    body: `This removes the file for 1,284 people, including ${LONG_EMAIL}. Links to ${LONG_URL} stop working straight away. `.repeat(
      9,
    ),
    confirm: "Permanently delete and notify all 1,284 workspace members",
    cancel: "Keep the file and go back",
  },
  hint: `Copy ${LONG_URL}`,
  note: `Bartholomew looks after billing, data exports and the incident rota for Northwind Industries Holdings. Out of office from 14 September to 2 October; until then write to ${LONG_EMAIL} or open a request at ${LONG_URL}. Invoices older than 24 months are archived in Kraków and take up to five working days to come back.`,
  faq: [
    {
      title:
        "What happens to the files I shared with people outside my organization if I cancel my subscription before the end of the billing period?",
      body: `They stay available until the period ends. Write to ${LONG_EMAIL} or open ${LONG_URL} to export them.`,
    },
    { title: "Donaudampfschifffahrtsgesellschaftskapitänskajütenschlüssel", body: "Ja." },
    { title: "Why?", body: "" },
    { title: "هل يمكنني تعديل المكون؟", body: "نعم، الكود داخل مشروعك." },
  ],
  field: {
    label: "Geschäftliche E-Mail-Adresse für Rechnungsbenachrichtigungen",
    description: `We send receipts here. Right now they go to ${LONG_EMAIL}.`,
    placeholder: "vorname.nachname@unternehmensbezeichnung.example.com",
    value: `${LONG_EMAIL},`,
    error: `“${LONG_EMAIL},” isn’t a valid address. Remove the comma at the end and try again.`,
  },
  rules: [
    "Mindestens 12 Zeichen, davon mindestens ein Großbuchstabe",
    "Passwortwiederverwendungsrichtlinie",
    "Not one of your last 24 passwords",
    "A number",
    "No spaces",
    "A symbol",
    "Doesn’t contain your name, email or workspace name",
  ],
  code: { label: "Einmalcode", length: 8, value: "W7MQ4WMD" },
  numbers: [
    { name: "Revenue", value: 12345678.9, locale: "en-US", format: { style: "currency", currency: "USD" } },
    { name: "Float", value: 0.1 + 0.2, locale: "en-US" },
    { name: "Average of no rows", value: NaN, locale: "en-US" },
    { name: "Refund", value: -42.5, locale: "en-US", format: { style: "currency", currency: "USD" } },
    { name: "Umsatz", value: 1284567.89, locale: "de-DE", format: { style: "currency", currency: "EUR" } },
    { name: "عضو", value: 1284, locale: "ar-EG" },
    { name: "सदस्य", value: 12345678, locale: "hi-IN", format: { notation: "compact" } },
    {
      name: "Storage",
      value: 1099511627776,
      locale: "en-US",
      format: { style: "unit", unit: "byte", unitDisplay: "long" },
    },
  ],
  rows: [
    {
      from: "Aleksandra Wiśniewska-Kowalczyk",
      subject: `Re: Fwd: ${LONG_FILE}`,
      time: "Yesterday",
      actions: ["Als gelesen markieren", "Archivieren", "Löschen"],
    },
    { from: LONG_EMAIL, subject: "", time: "9/14/2025", actions: [GERMAN] },
    { from: "J", subject: "k", time: "now", actions: ["Mark as unread", "Move to folder", "Delete"] },
  ],
  photos: [
    { src: svg(4000, 200), alt: "Panorama", caption: "A 4000 by 200 panorama", width: 4000, height: 200 },
    { src: svg(200, 4000), alt: "Receipt", caption: "A tall receipt scan", width: 200, height: 4000 },
    { src: "/images/lightbox/gone.webp", alt: "Deleted photo of the Lisbon offsite", caption: CAMERA_FILE },
    {
      src: "/images/lightbox/distorted-fox.webp",
      alt: "Fox",
      caption: `Photographed by Bartholomew Fitzgerald on 14 September 2025 from the north ridge, forty minutes after the storm passed and the fog had started to lift off the valley floor. Print requests go to ${LONG_EMAIL}. The original negative is kept in the Northwind archive in Kraków, and this scan was cleaned, colour-corrected and cropped by the archive team before publication in the 2025 annual report.`,
    },
  ],
  button: {
    idle: "Änderungen speichern und veröffentlichen",
    busy: "Änderungen werden gespeichert und veröffentlicht",
    done: "Änderungen gespeichert",
    failed: "Veröffentlichung fehlgeschlagen",
  },
  commands: [
    {
      label: "Open bartholomew.fitzgerald@northwind-industries-holdings.example.com’s workspace settings",
      description: LONG_URL,
      group: "Northwind Industries Holdings — Platform Infrastructure and Developer Experience",
      shortcut: ["Ctrl", "Shift", "Alt", "PageDown"],
    },
    { label: LONG_FILE, description: "Edited 2 minutes ago", group: "Files" },
    {
      label: "Q3 Board Deck — FINAL (revised) v13 [rejected by legal].pdf",
      description: "Edited 3 years ago",
      group: "Files",
    },
    { label: "J", group: "People" },
    { label: "نور الهدى عبد الرحمن", description: "nour@example.com", group: "People" },
    { label: "İstanbul office", description: "Ofis", group: "People" },
    { label: CODER, group: "People" },
  ],
  steps: [
    {
      id: "a",
      label: GERMAN + " für alle Arbeitsbereiche synchronisieren",
      status: "done",
      durationMs: 4622400000,
    },
    {
      id: "b",
      label: `Upload ${CAMERA_FILE} to bartholomew-fitzgerald-northwind-industries-holdings-production`,
      status: "failed",
      durationMs: 59950,
      detail: `Error: connect ETIMEDOUT while requesting ${LONG_URL}`,
      logs: [
        `> PUT ${LONG_URL}`,
        "  at 9f8e7d6c5b4a4c3d8e2f1a0b9c8d7e6f9f8e7d6c5b4a4c3d8e2f1a0b9c8d7e6f.chunk.js:1:284567",
      ],
    },
    { id: "c", label: "J", status: "skipped" },
    { id: "d", label: "Verify the checksum of every uploaded file", status: "running", startedAt: 0 },
    { id: "e", label: "", status: "pending" },
  ],
  activity: {
    status: "progress",
    title: `Uploading ${CAMERA_FILE}`,
    detail: `${LONG_FILE} to bartholomew-fitzgerald-northwind-industries-holdings-production.example.com. 1,284 of 12,846 files.`,
    value: 142,
  },
  marks: [
    { label: GERMAN, shape: "ring" },
    { label: "J", shape: "grace" },
    { label: FRENCH, shape: "lattice" },
    { label: "Đặng Thị Ngọc Hân", shape: "runes" },
    { label: "من نحن", shape: "halo" },
  ],
  cards: [
    GERMAN,
    "J",
    "Q3 Board Deck — FINAL (revised) v12",
    "Q3 Board Deck — FINAL (revised) v13",
    "نور الهدى عبد الرحمن",
    "Đặng Thị Ngọc Hân",
    "",
  ],
  sections: [
    "What happens to shared files when a subscription is cancelled before the billing period ends",
    GERMAN,
    "Donaudampfschifffahrtsgesellschaftskapitän",
    "J",
    "كيفية التثبيت",
    "Đặng Thị Ngọc Hân",
  ],
  phrases: [
    "Đặng Thị Ngọc Hân",
    "J",
    "The quarterly Northwind Industries Holdings platform infrastructure and developer experience summit",
    "نور الهدى عبد الرحمن",
    "",
  ],
  headline: `Benachrichtigungseinstellungen für ${LONG_EMAIL} ${CODER} نور الهدى`,
  spiral: `${CODER} · نور الهدى عبد الرحمن · Đặng Thị Ngọc Hân · Aleksandra Wiśniewska-Kowalczyk · `,
  reel: [
    "Northwind Industries Holdings",
    GERMAN,
    "J",
    "نور الهدى عبد الرحمن",
    "Đặng Thị Ngọc Hân",
    "bartholomew-fitzgerald-northwind",
  ],
};

const empty: Fixture = {
  people: [],
  options: [],
  views: [],
  tags: [],
  trail: [],
  toasts: [],
  menu: [],
  badges: [{ count: 0 }, { label: "" }, { label: "Inbox", count: 0 }],
  pages: { count: 0, current: 1, previous: "", next: "" },
  dialog: { trigger: "Open", title: "", body: "", confirm: "Delete", cancel: "Cancel" },
  hint: "",
  note: "",
  faq: [],
  field: { label: "Email", description: "", placeholder: "", value: "", error: "" },
  rules: [],
  code: { label: "Code", length: 4, value: "" },
  numbers: [
    { name: "Members", value: 0, locale: "en-US" },
    { name: "Rounded to zero", value: -0.2, locale: "en-US", format: { maximumFractionDigits: 0 } },
  ],
  rows: [],
  photos: [],
  button: { idle: "", busy: "", done: "", failed: "" },
  commands: [],
  steps: [],
  activity: { status: "progress", title: "", detail: "", value: 0 },
  marks: [],
  cards: [],
  sections: [],
  phrases: [],
  headline: "",
  spiral: "",
  reel: [],
};

const one: Fixture = {
  people: demo.people.slice(0, 1),
  options: demo.options.slice(0, 1),
  views: demo.views.slice(0, 1),
  tags: ["q"],
  trail: ["Home"],
  toasts: demo.toasts.slice(0, 1),
  menu: demo.menu.slice(0, 1),
  badges: [{ count: 1 }, { label: "Member", count: 1 }],
  pages: { count: 1, current: 1, previous: "Previous", next: "Next" },
  dialog: demo.dialog,
  hint: "J",
  note: "J",
  faq: demo.faq.slice(0, 1),
  field: { ...demo.field, value: "a@b.test" },
  rules: demo.rules.slice(0, 1),
  code: { label: "Code", length: 4, value: "1" },
  numbers: [{ name: "Members", value: 1, locale: "en-US" }],
  rows: [{ ...demo.rows[0], actions: ["Delete"] }],
  photos: demo.photos.slice(0, 1),
  button: demo.button,
  commands: demo.commands.slice(0, 1),
  steps: demo.steps.slice(0, 1),
  activity: { status: "progress", title: "Uploading", detail: "1 file", value: 1 },
  marks: demo.marks.slice(0, 1),
  cards: demo.cards.slice(0, 1),
  sections: demo.sections.slice(0, 1),
  phrases: ["J"],
  headline: "J",
  spiral: "J",
  reel: demo.reel.slice(0, 1),
};

const firstNames = [
  "Aleksandra",
  "Jo",
  "Bartholomew",
  "Mia",
  "Konstantin",
  "Ana",
  "Christopher",
  "Li",
  "Seán",
];
const lastNames = [
  "Wiśniewska",
  "Park",
  "Fitzgerald",
  "Chen",
  "Oberhauser-Wettstein",
  "Ruiz",
  "Ng",
  "O'Brien",
];
const many = <T>(count: number, make: (index: number) => T) =>
  Array.from({ length: count }, (_, i) => make(i));
const nameAt = (i: number) =>
  `${firstNames[i % firstNames.length]} ${lastNames[(i * 5 + Math.floor(i / 9)) % lastNames.length]}`;

/* 1,000 where a consumer would pass an unpaginated list, and the believable top end elsewhere. */
const huge: Fixture = {
  ...demo,
  people: many(1284, (i) => ({ name: nameAt(i), email: `member.${i + 1}@example.com` })),
  options: options(many(1000, (i) => `${nameAt(i)} (${i + 1})`)),
  views: options(many(14, (i) => `Workspace ${i + 1}`)),
  tags: many(200, (i) => `customer-${i + 1}`),
  trail: many(24, (i) => `Folder ${i + 1}`),
  toasts: many(40, (i) => ({ type: "default", title: `File ${i + 1} of 40 uploaded`, body: "Synced." })),
  menu: many(120, (i) => ({ label: `Move to ${nameAt(i)}’s folder` })),
  badges: [{ count: 1000000 }, { count: 1000000, max: 99 }, { label: "Members", count: 1284 }],
  pages: { count: 1000000, current: 500000, previous: "Previous", next: "Next" },
  faq: many(200, (i) => ({ title: `Question ${i + 1}`, body: "The source lives in your project." })),
  rules: many(12, (i) => `Policy rule ${i + 1}`),
  numbers: [{ name: "Views", value: 1284567890123, locale: "en-US" }],
  rows: many(1000, (i) => ({ ...demo.rows[i % 2], from: nameAt(i) })),
  photos: many(400, (i) => ({ ...demo.photos[i % 3], caption: `Photo ${i + 1}` })),
  commands: many(1000, (i) => ({
    label: `Open ${nameAt(i)}’s profile`,
    description: `member.${i + 1}@example.com`,
    group: "People",
  })),
  steps: many(400, (i) => ({
    id: `step-${i}`,
    label: `Migrate table ${i + 1}`,
    status: i < 399 ? "done" : "failed",
    durationMs: 1200 + i,
    logs: i === 399 ? many(5000, (line) => `row ${line + 1} copied`) : undefined,
  })),
  marks: many(24, (i) => ({
    label: `Chapter ${i + 1}`,
    shape: (["ring", "grace", "lattice", "runes"] as const)[i % 4],
  })),
  cards: many(24, (i) => `Project ${i + 1}`),
  sections: many(60, (i) => `Section ${i + 1}`),
  phrases: many(100, (i) => nameAt(i)),
  headline: many(40, (i) => `Sentence ${i + 1} of a pasted announcement.`).join(" "),
  spiral: many(40, (i) => `Sentence ${i + 1} of a pasted announcement`).join(" · "),
  reel: many(100, (i) => `Provider ${i + 1}`),
};

export const fixtures: Record<DataState, Fixture> = { demo, worst, empty, one, huge };
