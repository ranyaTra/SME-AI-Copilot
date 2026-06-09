/**
 * Seed Script — Smart Business Suite
 * Populates MongoDB with realistic demo data for a Tunisian digital agency
 * Run with: node seed.js
 */

require("dotenv").config();
const mongoose = require("mongoose");
const Client = require("./models/Client");
const Project = require("./models/Project");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/smart-business-suite";

// ─────────────────────────────────────────────
// CLIENTS — mix of leads, actives, VIPs, churned
// ─────────────────────────────────────────────
const clientsData = [
  {
    name: "Sami Trabelsi",
    company: "TechShop Tunis",
    sector: "e-commerce",
    email: "sami@techshop.tn",
    phone: "+216 20 111 222",
    status: "vip",
    budget: 3200,
    services: ["web-dev", "seo", "ads"],
    source: "referral",
    lastContact: new Date("2026-05-28"),
    daysSinceLastOrder: 5,
    notes: "Very satisfied client. Interested in analytics upgrade.",
  },
  {
    name: "Leila Mansour",
    company: "Bloom Cosmetics",
    sector: "retail",
    email: "leila@bloomcosmetics.tn",
    phone: "+216 55 222 333",
    status: "active",
    budget: 1800,
    services: ["social-media", "branding", "email-marketing"],
    source: "social-media",
    lastContact: new Date("2026-05-20"),
    daysSinceLastOrder: 13,
    notes: "Launching new product line in July.",
  },
  {
    name: "Mehdi Karoui",
    company: "Karoui Real Estate",
    sector: "real-estate",
    email: "mehdi@karoui-immo.tn",
    phone: "+216 98 333 444",
    status: "active",
    budget: 2500,
    services: ["web-dev", "ads", "seo"],
    source: "website",
    lastContact: new Date("2026-04-15"),
    daysSinceLastOrder: 54,
    notes: "Has not reordered in 54 days — at risk of churn.",
  },
  {
    name: "Yasmine Belhaj",
    company: "Le Petit Gourmet",
    sector: "restaurant",
    email: "yasmine@lepetitgourmet.tn",
    phone: "+216 22 444 555",
    status: "active",
    budget: 900,
    services: ["social-media", "branding"],
    source: "event",
    lastContact: new Date("2026-06-01"),
    daysSinceLastOrder: 7,
  },
  {
    name: "Amine Gharbi",
    company: "EduPro Academy",
    sector: "education",
    email: "amine@edupro.tn",
    phone: "+216 71 555 666",
    status: "vip",
    budget: 4100,
    services: ["web-dev", "seo", "analytics", "email-marketing"],
    source: "referral",
    lastContact: new Date("2026-06-05"),
    daysSinceLastOrder: 3,
    notes: "Top revenue client. Very engaged.",
  },
  {
    name: "Rania Sfar",
    company: "Sfar Clinic",
    sector: "healthcare",
    email: "rania@sfarclinic.tn",
    phone: "+216 74 666 777",
    status: "churned",
    budget: 0,
    services: [],
    source: "cold-outreach",
    lastContact: new Date("2026-02-10"),
    daysSinceLastOrder: 118,
    notes: "Churned — moved to competitor. Potential for win-back.",
  },
  {
    name: "Khalil Nefzi",
    company: "Nefzi Startups",
    sector: "tech-startup",
    email: "khalil@nefzistartup.tn",
    status: "prospect",
    budget: 0,
    services: [],
    source: "website",
    lastContact: new Date("2026-06-07"),
    daysSinceLastOrder: 0,
    notes: "Inbound lead from contact form. Needs web platform + branding.",
  },
  {
    name: "Fatma Zouari",
    company: "Zouari Fashion",
    sector: "retail",
    email: "fatma@zouarifashion.tn",
    status: "lead",
    budget: 0,
    services: [],
    source: "social-media",
    lastContact: new Date("2026-06-06"),
    daysSinceLastOrder: 0,
    notes: "Reached out via Instagram DM.",
  },
];

// ─────────────────────────────────────────────
// PROJECTS — historical + ongoing data
// ─────────────────────────────────────────────
const buildProjects = (clientMap) => [
  // TechShop Tunis projects
  {
    title: "E-commerce Platform Rebuild",
    client: clientMap["TechShop Tunis"],
    service: "web-dev",
    status: "completed",
    value: 8500,
    type: "one-time",
    startDate: new Date("2025-11-01"),
    endDate: new Date("2026-01-15"),
    progress: 100,
  },
  {
    title: "Google Ads Campaign Q1",
    client: clientMap["TechShop Tunis"],
    service: "ads",
    status: "completed",
    value: 1200,
    type: "retainer",
    startDate: new Date("2026-01-01"),
    endDate: new Date("2026-03-31"),
    progress: 100,
  },
  {
    title: "SEO Retainer - Ongoing",
    client: clientMap["TechShop Tunis"],
    service: "seo",
    status: "in-progress",
    value: 800,
    type: "retainer",
    startDate: new Date("2026-04-01"),
    progress: 65,
  },
  // Bloom Cosmetics
  {
    title: "Instagram Brand Strategy",
    client: clientMap["Bloom Cosmetics"],
    service: "branding",
    status: "completed",
    value: 2200,
    type: "one-time",
    startDate: new Date("2026-02-01"),
    endDate: new Date("2026-03-01"),
    progress: 100,
  },
  {
    title: "Social Media Management - Monthly",
    client: clientMap["Bloom Cosmetics"],
    service: "social-media",
    status: "in-progress",
    value: 600,
    type: "retainer",
    startDate: new Date("2026-03-01"),
    progress: 80,
  },
  // Karoui Real Estate
  {
    title: "Corporate Website",
    client: clientMap["Karoui Real Estate"],
    service: "web-dev",
    status: "completed",
    value: 5500,
    type: "one-time",
    startDate: new Date("2025-12-01"),
    endDate: new Date("2026-02-28"),
    progress: 100,
  },
  {
    title: "Facebook/Instagram Ads",
    client: clientMap["Karoui Real Estate"],
    service: "ads",
    status: "completed",
    value: 1800,
    type: "retainer",
    startDate: new Date("2026-03-01"),
    endDate: new Date("2026-04-30"),
    progress: 100,
  },
  // EduPro Academy
  {
    title: "LMS Platform Development",
    client: clientMap["EduPro Academy"],
    service: "web-dev",
    status: "completed",
    value: 12000,
    type: "one-time",
    startDate: new Date("2025-10-01"),
    endDate: new Date("2026-01-31"),
    progress: 100,
  },
  {
    title: "SEO + Content Strategy",
    client: clientMap["EduPro Academy"],
    service: "seo",
    status: "in-progress",
    value: 1200,
    type: "retainer",
    startDate: new Date("2026-02-01"),
    progress: 90,
  },
  {
    title: "Email Marketing Automation",
    client: clientMap["EduPro Academy"],
    service: "email-marketing",
    status: "in-progress",
    value: 950,
    type: "retainer",
    startDate: new Date("2026-04-01"),
    progress: 50,
  },
  // Le Petit Gourmet
  {
    title: "Social Media Package",
    client: clientMap["Le Petit Gourmet"],
    service: "social-media",
    status: "in-progress",
    value: 450,
    type: "retainer",
    startDate: new Date("2026-05-01"),
    progress: 40,
  },
  // Sfar Clinic (churned)
  {
    title: "Healthcare Website",
    client: clientMap["Sfar Clinic"],
    service: "web-dev",
    status: "cancelled",
    value: 3200,
    type: "one-time",
    startDate: new Date("2025-12-01"),
    endDate: new Date("2026-02-01"),
    progress: 60,
  },
];

// ─────────────────────────────────────────────
// SEED FUNCTION
// ─────────────────────────────────────────────
async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB");

    // Clear existing data
    await Client.deleteMany({});
    await Project.deleteMany({});
    console.log("🗑️  Cleared existing data");

    // Insert clients
    const insertedClients = await Client.insertMany(clientsData);
    console.log(`✅ Inserted ${insertedClients.length} clients`);

    // Build client name → ID map
    const clientMap = {};
    insertedClients.forEach((c) => {
      clientMap[c.company] = c._id;
    });

    // Insert projects
    const projectsData = buildProjects(clientMap);
    const insertedProjects = await Project.insertMany(projectsData);
    console.log(`✅ Inserted ${insertedProjects.length} projects`);

    console.log("\n🎉 Database seeded successfully!");
    console.log("──────────────────────────────");
    console.log(`  Clients : ${insertedClients.length}`);
    console.log(`  Projects: ${insertedProjects.length}`);
    console.log("──────────────────────────────");
  } catch (err) {
    console.error("❌ Seed error:", err);
  } finally {
    await mongoose.disconnect();
    console.log("🔌 Disconnected from MongoDB");
  }
}

seed();
