import mongoose from "mongoose";
import { env } from "../config/env";
import { UserModel, hashPassword } from "../models/user.model";
import { CategoryModel } from "../models/category.model";
import { MedicineModel } from "../models/medicine.model";
import { slugify } from "../utils/slugify";

const SEED_USERS = [
  { name: "RxCart Admin", email: "admin@rxcart.com", password: "Admin@Pass1", role: "admin" as const },
  { name: "Priya Pharmacist", email: "pharmacist@rxcart.com", password: "Pharma@Pass1", role: "pharmacist" as const },
];

const CATEGORIES = [
  { name: "Pain Relief", description: "Analgesics and anti-inflammatory medicines" },
  { name: "Antibiotics", description: "Prescription-only antibacterial medicines" },
  { name: "Cold & Flu", description: "Relief for cough, cold and allergies" },
  { name: "Vitamins & Supplements", description: "Daily nutrition and immunity" },
  { name: "Chronic Care", description: "Blood pressure, diabetes and long-term care" },
  { name: "First Aid", description: "Wound care and emergency basics" },
];

const MEDICINES = [
  { name: "Paracetamol", strength: "500 mg", generic: "Acetaminophen", cat: "Pain Relief", price: 30, stock: 500, rx: false, form: "tablet" as const, maxOrder: 20 },
  { name: "Ibuprofen", strength: "400 mg", generic: "Ibuprofen", cat: "Pain Relief", price: 45, stock: 300, rx: false, form: "tablet" as const, maxOrder: 20 },
  { name: "Cetirizine", strength: "10 mg", generic: "Cetirizine HCl", cat: "Cold & Flu", price: 25, stock: 400, rx: false, form: "tablet" as const, maxOrder: 30 },
  { name: "Cough Syrup DX", strength: "100 ml", generic: "Dextromethorphan", cat: "Cold & Flu", price: 180, stock: 150, rx: false, form: "syrup" as const, maxOrder: 5 },
  { name: "Vitamin C", strength: "500 mg", generic: "Ascorbic Acid", cat: "Vitamins & Supplements", price: 250, stock: 200, rx: false, form: "tablet" as const, maxOrder: 10 },
  { name: "ORS Sachets", strength: "21 g", generic: "Oral Rehydration Salts", cat: "First Aid", price: 20, stock: 1000, rx: false, form: "other" as const, maxOrder: 50 },
  { name: "Antiseptic Cream", strength: "30 g", generic: "Chlorhexidine", cat: "First Aid", price: 120, stock: 250, rx: false, form: "cream" as const, maxOrder: 10 },
  { name: "Amoxicillin", strength: "500 mg", generic: "Amoxicillin", cat: "Antibiotics", price: 150, stock: 200, rx: true, form: "capsule" as const, maxOrder: 3, max30: 6 },
  { name: "Azithromycin", strength: "500 mg", generic: "Azithromycin", cat: "Antibiotics", price: 220, stock: 150, rx: true, form: "tablet" as const, maxOrder: 2, max30: 4 },
  { name: "Amlodipine", strength: "5 mg", generic: "Amlodipine Besylate", cat: "Chronic Care", price: 90, stock: 300, rx: true, form: "tablet" as const, maxOrder: 3, max30: 3 },
  { name: "Metformin", strength: "500 mg", generic: "Metformin HCl", cat: "Chronic Care", price: 110, stock: 350, rx: true, form: "tablet" as const, maxOrder: 3, max30: 3 },
  { name: "Salbutamol Inhaler", strength: "100 mcg", generic: "Salbutamol", cat: "Chronic Care", price: 450, stock: 100, rx: true, form: "inhaler" as const, maxOrder: 2, max30: 2 },
  { name: "Tramadol", strength: "50 mg", generic: "Tramadol HCl", cat: "Pain Relief", price: 130, stock: 80, rx: true, form: "capsule" as const, maxOrder: 1, max30: 2 },
];

// Slugs that have a real photo downloaded into frontend/public/medicines/.
// Everything else falls back to the designed tile in the UI.
const PHOTO_SLUGS = new Set([
  "paracetamol-500-mg",
  "ibuprofen-400-mg",
  "amoxicillin-500-mg",
  "salbutamol-inhaler-100-mcg",
]);

const imageFor = (slug: string): string | undefined =>
  PHOTO_SLUGS.has(slug) ? `/medicines/${slug}.jpg` : undefined;

const run = async () => {
  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log("Connected to MongoDB");

    for (const u of SEED_USERS) {
      const exists = await UserModel.findOne({ email: u.email });
      if (exists) {
        console.log(`User exists, skipping: ${u.email}`);
        continue;
      }
      await UserModel.create({
        name: u.name,
        email: u.email,
        passwordHash: await hashPassword(u.password),
        role: u.role,
      });
      console.log(`Seeded ${u.role}: ${u.email} / ${u.password}`);
    }

    await MedicineModel.deleteMany({});
    await CategoryModel.deleteMany({});
    console.log("Old catalog removed");

    const cats = await CategoryModel.create(
      CATEGORIES.map((c) => ({ ...c, slug: slugify(c.name) }))
    );
    console.log(`Seeded ${cats.length} categories`);

    const catBySlug = new Map(cats.map((c) => [c.name, c._id]));

    const meds = await MedicineModel.create(
      MEDICINES.map((m) => {
        const slug = slugify(`${m.name} ${m.strength}`);
        return {
          name: `${m.name} ${m.strength}`,
          slug,
          genericName: m.generic,
          description: `${m.name} (${m.generic}) ${m.strength} — ${m.form}.`,
          category: catBySlug.get(m.cat),
          price: m.price,
          stock: m.stock,
          requiresPrescription: m.rx,
          maxQtyPerOrder: m.maxOrder,
          maxQtyPer30Days: m.max30,
          dosageForm: m.form,
          strength: m.strength,
          imageUrl: imageFor(slug),
        };
      })
    );
    console.log(`Seeded ${meds.length} medicines`);

    console.log("Done ✔");
    process.exit(0);
  } catch (err) {
    console.error("Seed failed:", err);
    process.exit(1);
  }
};

run();
