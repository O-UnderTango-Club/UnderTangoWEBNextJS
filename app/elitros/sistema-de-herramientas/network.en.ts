import * as source from "./network";
import type { Tool } from "./network";

// Share the original graph, camera positions, colors and tour with the Spanish page.
export const groups = {
  criterio: { ...source.groups.criterio, name: "Direction & decisions" },
  inteligencia: { ...source.groups.inteligencia, name: "AI & research" },
  memoria: { ...source.groups.memoria, name: "Data & materials" },
  accion: { ...source.groups.accion, name: "Communication & delivery" },
};

const tools: Record<string, Pick<Tool, "name" | "short" | "role" | "detail">> = {
  direccion: {
    name: "Human direction", short: "Pablo & team",
    role: "We set the goal and make the decisions.",
    detail: "Pablo and the team explain the context, set priorities and decide what we can record, share or publish.",
  },
  protocolos: {
    name: "Protocols", short: "Shared rules",
    role: "Shared rules keep the work consistent across people and tools.",
    detail: "Our protocols tell us where to save work, how to check it and when to ask for approval. They distinguish a lead from a booking and a booking from a payment. They also tell us whether something is ready, sent or published.",
  },
  chatgpt: {
    name: "ChatGPT / Codex", short: "AI assistance",
    role: "We use AI to turn a request into a plan of action.",
    detail: "ChatGPT and Codex help us interpret requests, find records, prepare materials and carry out approved tasks. We check the results before we mark work as complete.",
  },
  gemini: {
    name: "Gemini", short: "Second opinion",
    role: "Gemini gives us another perspective.",
    detail: "We use it to explore questions, compare ideas and review our thinking. A team member decides which suggestions to bring into the project.",
  },
  supabase: {
    name: "Supabase", short: "Project records",
    role: "Supabase holds the official record of our work.",
    detail: "We track projects, follow-ups, negotiations, commitments and transactions here. We validate changes, keep an audit trail and check for conflicting edits.",
  },
  panel: {
    name: "UnderTango dashboard", short: "Daily work",
    role: "The dashboard shows what comes next and where each task stands.",
    detail: "We use it to view and update records in Supabase. We rank individual tasks within each area of work, while the project gives each task its context.",
  },
  github: {
    name: "GitHub", short: "Code & history",
    role: "GitHub keeps a version history for each digital project.",
    detail: "The team can see what changed, review the code and consult technical documentation. Our written procedures guide each change and the checks we run before release.",
  },
  vercel: {
    name: "Vercel", short: "Web releases",
    role: "Vercel turns a version of our code into a working website.",
    detail: "Vercel builds and deploys the site from GitHub. Once the build finishes, we open the public link and test what a visitor can actually do.",
  },
  drive: {
    name: "Google Drive", short: "Shared files",
    role: "Drive keeps the team’s working files together.",
    detail: "We organize presentations, budgets, images and shared files here. Each task’s current status stays in Supabase.",
  },
  docs: {
    name: "Google Docs", short: "Coauthoring",
    role: "We draft proposals and edit documents together.",
    detail: "We use Google Docs for work that calls for several editors. Drive organizes these files. We write most of the documents displayed on our website in Notion.",
  },
  notion: {
    name: "Notion", short: "Web content",
    role: "Notion holds the documents we edit for the website.",
    detail: "The website draws reviews, talks and other texts from a shared source in Notion. We keep technical procedures in GitHub and project records in Supabase.",
  },
  web: {
    name: "Web search", short: "Research & checks",
    role: "We look up sources and check what visitors can see.",
    detail: "Search and browser tools help us verify current information, review documents and test connected services. We follow the public links to make sure each release works.",
  },
  sheets: {
    name: "Google Sheets", short: "Data & budgets",
    role: "Sheets helps us calculate costs and analyze budgets.",
    detail: "We use spreadsheets to check figures and reconstruct records. We track estimates, outstanding invoices and cash on hand separately.",
  },
  gmail: {
    name: "Gmail", short: "Correspondence",
    role: "Gmail connects each proposal with its recipient.",
    detail: "We keep inquiries, correspondence and attachments here. A draft stays a draft until someone approves it. We then send it and check that it went out.",
  },
  calendar: {
    name: "Google Calendar", short: "Schedule",
    role: "Calendar shows when we have committed to be somewhere.",
    detail: "We schedule meetings, rehearsals, shows and events once they have a date and time. We track tasks and follow-ups in Supabase.",
  },
};

const links: Record<string, string> = {
  "direccion:protocolos": "The team sets rules and priorities",
  "direccion:chatgpt": "The team supplies context and approves actions",
  "direccion:gemini": "The team asks questions and compares ideas",
  "direccion:supabase": "The team checks records and decides what to keep",
  "direccion:github": "We review code changes before merging them",
  "direccion:vercel": "We approve releases and test the public site",
  "direccion:drive": "We decide which files to share and with whom",
  "direccion:docs": "We write and review proposals together",
  "direccion:notion": "We select and edit website content",
  "direccion:web": "We compare sources and check results",
  "direccion:sheets": "We check costs and make budget decisions",
  "direccion:gmail": "We decide which messages to send and to whom",
  "direccion:calendar": "We confirm dates and times with participants",
  "protocolos:chatgpt": "Protocols guide how we carry out and check each task",
  "protocolos:supabase": "Protocols define how we record our work",
  "protocolos:github": "GitHub stores our rules and their revision history",
  "gemini:chatgpt": "A team member brings selected ideas from Gemini into the conversation",
  "chatgpt:supabase": "AI helps us retrieve records and log approved actions",
  "supabase:panel": "The dashboard displays the latest project records",
  "direccion:panel": "The team reviews and prioritizes tasks",
  "chatgpt:github": "Codex helps us prepare and review code changes",
  "github:vercel": "GitHub supplies the code for each release",
  "vercel:panel": "Vercel publishes the web interface",
  "chatgpt:drive": "AI helps us find and prepare shared materials",
  "chatgpt:notion": "AI helps us review and edit approved documents",
  "notion:vercel": "Notion supplies text to the website",
  "protocolos:notion": "Protocols determine which documents we edit for the web",
  "chatgpt:web": "AI helps us consult sources and check results",
  "web:vercel": "We test the published website in a browser",
  "drive:docs": "Drive organizes shared documents",
  "drive:sheets": "Drive organizes spreadsheets",
  "chatgpt:gmail": "AI helps us draft messages and send them with approval",
  "drive:gmail": "We attach or link files from Drive",
  "chatgpt:calendar": "AI helps us check availability and schedule events",
  "supabase:calendar": "Scheduled events connect project records to dates",
};

const steps: Record<string, { title: string; text: string }> = {
  direccion: {
    title: "1. A request",
    text: "Someone proposes a project. The team explains the context and agrees on the problem to solve.",
  },
  protocolos: {
    title: "2. Shared ground rules",
    text: "We define the scope, decide who can authorize each action and agree on how to check the result.",
  },
  chatgpt: {
    title: "3. A plan",
    text: "We use ChatGPT to break the work into steps and consult the tools we need. We can ask Gemini for a second opinion.",
  },
  supabase: {
    title: "4. A record",
    text: "We link each task to its project and record who is responsible and where it stands. The next person can pick up where the conversation ended.",
  },
  notion: {
    title: "5. The materials",
    text: "We edit web content in Notion. Drive holds shared files, Docs lets us write proposals together and Sheets helps us check the budget.",
  },
  github: {
    title: "6. The build",
    text: "When the project involves web development, we keep code and revisions in GitHub so the team can review each change.",
  },
  vercel: {
    title: "7. Release and testing",
    text: "We publish the approved version and test the public site. We use Gmail to share the result and Calendar to schedule commitments.",
  },
  panel: {
    title: "8. Closing the loop",
    text: "We record what we verified in Supabase. The dashboard shows the updated status so the team can decide what to do next.",
  },
};

export const nodes = source.nodes.map(node => ({ ...node, ...tools[node.id] }));
export const edges = source.edges.map(edge => ({
  ...edge, label: links[`${edge.from}:${edge.to}`] ?? edge.label,
}));
export const journey = source.journey.map(step => ({ ...step, ...steps[step.id] }));
