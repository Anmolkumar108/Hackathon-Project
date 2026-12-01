import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding ShopForge database...");

  const adminPasswordHash = await bcrypt.hash("Admin123!", 10);
  const customerPasswordHash = await bcrypt.hash("Customer123!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@shopforge.dev" },
    update: { name: "ShopForge Admin", role: "ADMIN" },
    create: {
      name: "ShopForge Admin",
      email: "admin@shopforge.dev",
      passwordHash: adminPasswordHash,
      phone: "+91-9800000001",
      role: "ADMIN",
    },
  });

  const customer1 = await prisma.user.upsert({
    where: { email: "customer@shopforge.dev" },
    update: { name: "Aarav Sharma" },
    create: {
      name: "Aarav Sharma",
      email: "customer@shopforge.dev",
      passwordHash: customerPasswordHash,
      phone: "+91-9876543210",
      role: "CUSTOMER",
    },
  });

  const customer2 = await prisma.user.upsert({
    where: { email: "priya@shopforge.dev" },
    update: { name: "Priya Nair" },
    create: {
      name: "Priya Nair",
      email: "priya@shopforge.dev",
      passwordHash: customerPasswordHash,
      phone: "+91-9876501234",
      role: "CUSTOMER",
    },
  });

  const existingAddr = await prisma.address.findFirst({ where: { userId: customer1.id } });
  if (!existingAddr) {
    await prisma.address.create({
      data: {
        userId: customer1.id,
        fullName: "Aarav Sharma",
        phone: "+91-9876543210",
        line1: "42 MG Road, Indiranagar",
        line2: "Apt 4B",
        city: "Bengaluru",
        state: "Karnataka",
        postalCode: "560038",
        country: "India",
        isDefault: true,
      },
    });
  }

  // Categories (6 total, including parent-child hierarchy)
  const electronics = await prisma.category.upsert({
    where: { slug: "electronics" },
    update: { name: "Electronics" },
    create: {
      name: "Electronics",
      slug: "electronics",
      description: "Audio gear, wearables, and everyday tech essentials",
      imageUrl: "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=800",
    },
  });

  const audio = await prisma.category.upsert({
    where: { slug: "audio-accessories" },
    update: { name: "Audio & Headphones", parentId: electronics.id },
    create: {
      name: "Audio & Headphones",
      slug: "audio-accessories",
      description: "Wireless headphones, earbuds, and studio monitors",
      imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800",
      parentId: electronics.id,
    },
  });

  const fashion = await prisma.category.upsert({
    where: { slug: "fashion" },
    update: { name: "Fashion & Apparel" },
    create: {
      name: "Fashion & Apparel",
      slug: "fashion",
      description: "Everyday apparel, footwear, and travel carry",
      imageUrl: "https://images.unsplash.com/photo-1445205170230-053b83016050?w=800",
    },
  });

  const footwear = await prisma.category.upsert({
    where: { slug: "footwear" },
    update: { name: "Footwear", parentId: fashion.id },
    create: {
      name: "Footwear",
      slug: "footwear",
      description: "Running shoes, sneakers, and daily trainers",
      imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800",
      parentId: fashion.id,
    },
  });

  const homeLiving = await prisma.category.upsert({
    where: { slug: "home-living" },
    update: { name: "Home & Living" },
    create: {
      name: "Home & Living",
      slug: "home-living",
      description: "Workspace ergonomics, lighting, and kitchen gear",
      imageUrl: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800",
    },
  });

  const fitness = await prisma.category.upsert({
    where: { slug: "fitness-outdoors" },
    update: { name: "Fitness & Outdoors" },
    create: {
      name: "Fitness & Outdoors",
      slug: "fitness-outdoors",
      description: "Training gear, hydration, and active lifestyle essentials",
      imageUrl: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800",
    },
  });

  const productsSeed = [
    {
      title: "AeroPulse ANC Wireless Headphones",
      slug: "aeropulse-anc-wireless-headphones",
      description: "Active noise-cancelling over-ear headphones with 40-hour battery life and USB-C fast charging.",
      sku: "SF-AUD-001",
      priceCents: 499900,
      compareAtPriceCents: 699900,
      stock: 25,
      images: ["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800"],
      specs: { Driver: "40mm Dynamic", Battery: "40 Hours", Connectivity: "Bluetooth 5.3" },
      isFeatured: true,
      categoryId: audio.id,
    },
    {
      title: "SonicBuds Pro True Wireless Earbuds",
      slug: "sonicbuds-pro-tws-earbuds",
      description: "Compact ANC earbuds with transparency mode, dual mics, and IPX5 sweat resistance.",
      sku: "SF-AUD-002",
      priceCents: 249900,
      compareAtPriceCents: 349900,
      stock: 40,
      images: ["https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800"],
      specs: { Battery: "28 Hours Total", Rating: "IPX5", Charging: "USB-C + Qi" },
      isFeatured: true,
      categoryId: audio.id,
    },
    {
      title: "StudioWave Bluetooth Portable Speaker",
      slug: "studiowave-bluetooth-speaker",
      description: "360-degree room-filling sound with deep bass radiator and waterproof fabric shell.",
      sku: "SF-AUD-003",
      priceCents: 329900,
      compareAtPriceCents: 429900,
      stock: 18,
      images: ["https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800"],
      specs: { Output: "30W RMS", Battery: "18 Hours", Waterproof: "IP67" },
      isFeatured: false,
      categoryId: audio.id,
    },
    {
      title: "KeyCraft TKL Mechanical Keyboard",
      slug: "keycraft-tkl-mechanical-keyboard",
      description: "Hot-swappable wireless mechanical keyboard with PBT keycaps and tactile switches.",
      sku: "SF-ELC-004",
      priceCents: 549900,
      compareAtPriceCents: 649900,
      stock: 14,
      images: ["https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800"],
      specs: { Layout: "80% TKL", Switches: "Gateron Brown", Mode: "Tri-Mode Wireless" },
      isFeatured: true,
      categoryId: electronics.id,
    },
    {
      title: "ChronoFit AMOLED Smartwatch",
      slug: "chronofit-amoled-smartwatch",
      description: "1.43-inch AMOLED display smartwatch with GPS tracking, SpO2 monitor, and 10-day battery.",
      sku: "SF-ELC-005",
      priceCents: 399900,
      compareAtPriceCents: 549900,
      stock: 22,
      images: ["https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800"],
      specs: { Display: "1.43 AMOLED", WaterResistance: "5 ATM", Battery: "10 Days" },
      isFeatured: true,
      categoryId: electronics.id,
    },
    {
      title: "VoltCore 65W GaN USB-C Charger",
      slug: "voltcore-65w-gan-charger",
      description: "Compact 3-port GaN fast charger capable of powering laptops, tablets, and phones simultaneously.",
      sku: "SF-ELC-006",
      priceCents: 199900,
      compareAtPriceCents: 249900,
      stock: 55,
      images: ["https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800"],
      specs: { Output: "65W PD 3.0", Ports: "2x USB-C, 1x USB-A" },
      isFeatured: false,
      categoryId: electronics.id,
    },
    {
      title: "PrecisionGlide Ergonomic Wireless Mouse",
      slug: "precisionglide-ergonomic-mouse",
      description: "Sculpted wireless mouse with silent clicks, MagSpeed scroll wheel, and 4000 DPI sensor.",
      sku: "SF-ELC-007",
      priceCents: 229900,
      compareAtPriceCents: 299900,
      stock: 32,
      images: ["https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800"],
      specs: { DPI: "4000", Connectivity: "Bluetooth + 2.4GHz" },
      isFeatured: false,
      categoryId: electronics.id,
    },
    {
      title: "DockPro 8-in-1 Aluminum USB-C Hub",
      slug: "dockpro-8in1-usbc-hub",
      description: "4K 60Hz HDMI, Gigabit Ethernet, 100W PD pass-through, and SD card reader in CNC aluminum.",
      sku: "SF-ELC-008",
      priceCents: 279900,
      compareAtPriceCents: null,
      stock: 4, // Low stock sample for admin alerts
      images: ["https://images.unsplash.com/photo-1625842268584-8f3296236761?w=800"],
      specs: { HDMI: "4K @ 60Hz", PowerDelivery: "100W" },
      isFeatured: false,
      categoryId: electronics.id,
    },
    {
      title: "StrideMax Cloud Running Shoes",
      slug: "stridemax-cloud-running-shoes",
      description: "Breathable engineered mesh running shoes with responsive nitrogen-infused foam midsole.",
      sku: "SF-FTW-009",
      priceCents: 379900,
      compareAtPriceCents: 499900,
      stock: 30,
      images: ["https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800"],
      specs: { Upper: "Breathable Mesh", Drop: "8mm", Weight: "245g" },
      isFeatured: true,
      categoryId: footwear.id,
    },
    {
      title: "UrbanWalk Classic Leather Sneakers",
      slug: "urbanwalk-classic-sneakers",
      description: "Minimalist everyday court sneakers crafted with full-grain leather and memory-foam insoles.",
      sku: "SF-FTW-010",
      priceCents: 349900,
      compareAtPriceCents: 449900,
      stock: 20,
      images: ["https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=800"],
      specs: { Material: "Full-Grain Leather", Sole: "Vulcanized Rubber" },
      isFeatured: false,
      categoryId: footwear.id,
    },
    {
      title: "TrailBlaze All-Terrain Hiking Sneakers",
      slug: "trailblaze-hiking-sneakers",
      description: "High-traction lugged outsole and water-repellent upper built for rocky trails and rain.",
      sku: "SF-FTW-011",
      priceCents: 449900,
      compareAtPriceCents: 549900,
      stock: 12,
      images: ["https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800"],
      specs: { Outsole: "All-Terrain Grip", Membrane: "Water-Repellent" },
      isFeatured: false,
      categoryId: footwear.id,
    },
    {
      title: "Essential Heavyweight Organic Tee",
      slug: "essential-heavyweight-organic-tee",
      description: "240 GSM combed organic cotton crew-neck t-shirt with relaxed tailored fit.",
      sku: "SF-FSH-012",
      priceCents: 79900,
      compareAtPriceCents: 99900,
      stock: 80,
      images: ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800"],
      specs: { Fabric: "100% Organic Cotton", Weight: "240 GSM" },
      isFeatured: false,
      categoryId: fashion.id,
    },
    {
      title: "Nomad 24L Weatherproof Laptop Backpack",
      slug: "nomad-24l-laptop-backpack",
      description: "Padded 16-inch laptop compartment, hidden passport pocket, and water-resistant ballistic nylon.",
      sku: "SF-FSH-013",
      priceCents: 299900,
      compareAtPriceCents: 399900,
      stock: 28,
      images: ["https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800"],
      specs: { Capacity: "24L", LaptopSleeve: "Up to 16 inch" },
      isFeatured: true,
      categoryId: fashion.id,
    },
    {
      title: "NordicWeave Merino Wool Hoodie",
      slug: "nordicweave-merino-hoodie",
      description: "Midweight breathable fleece-lined hoodie designed for layering and cool evenings.",
      sku: "SF-FSH-014",
      priceCents: 219900,
      compareAtPriceCents: 279900,
      stock: 35,
      images: ["https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800"],
      specs: { Blend: "Merino + Cotton", Fit: "Regular" },
      isFeatured: false,
      categoryId: fashion.id,
    },
    {
      title: "Lumina Architect LED Desk Lamp",
      slug: "lumina-architect-desk-lamp",
      description: "Stepless dimming and color-temperature control with glare-free asymmetric desk illumination.",
      sku: "SF-HOM-015",
      priceCents: 189900,
      compareAtPriceCents: 249900,
      stock: 19,
      images: ["https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800"],
      specs: { CRI: "95+", ColorTemp: "2700K - 6500K" },
      isFeatured: false,
      categoryId: homeLiving.id,
    },
    {
      title: "BrewCraft Pour-Over Coffee Carafe",
      slug: "brewcraft-pour-over-carafe",
      description: "Borosilicate glass coffee maker with double-layer stainless steel micro-mesh filter.",
      sku: "SF-HOM-016",
      priceCents: 129900,
      compareAtPriceCents: 169900,
      stock: 42,
      images: ["https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800"],
      specs: { Capacity: "600 ml", Material: "Borosilicate Glass" },
      isFeatured: false,
      categoryId: homeLiving.id,
    },
    {
      title: "ErgoRise Aluminum Laptop Stand",
      slug: "ergorise-aluminum-laptop-stand",
      description: "Foldable anodized aluminum stand with 6 height angles for improved posture and airflow.",
      sku: "SF-HOM-017",
      priceCents: 119900,
      compareAtPriceCents: 159900,
      stock: 3, // Low stock sample
      images: ["https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800"],
      specs: { Material: "Anodized Aluminum", MaxLoad: "10 kg" },
      isFeatured: false,
      categoryId: homeLiving.id,
    },
    {
      title: "ZenMat Felt & Cork Desk Pad",
      slug: "zenmat-felt-cork-desk-pad",
      description: "Extra-wide 90x40cm wool-felt desk mat with natural cork backing for smooth mouse tracking.",
      sku: "SF-HOM-018",
      priceCents: 89900,
      compareAtPriceCents: null,
      stock: 50,
      images: ["https://images.unsplash.com/photo-1593062096033-9a26b09da705?w=800"],
      specs: { Dimensions: "90 x 40 cm", Material: "Merino Felt + Cork" },
      isFeatured: false,
      categoryId: homeLiving.id,
    },
    {
      title: "HydroPeak Insulated Steel Bottle 1L",
      slug: "hydropeak-insulated-bottle-1l",
      description: "Double-wall vacuum-insulated 18/8 stainless steel bottle keeps drinks cold 24 hours.",
      sku: "SF-FIT-019",
      priceCents: 99900,
      compareAtPriceCents: 129900,
      stock: 60,
      images: ["https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800"],
      specs: { Capacity: "1000 ml", Insulation: "24h Cold / 12h Hot" },
      isFeatured: false,
      categoryId: fitness.id,
    },
    {
      title: "CoreGrip Natural Rubber Yoga Mat",
      slug: "coregrip-natural-rubber-yoga-mat",
      description: "6mm high-density eco rubber mat with non-slip wet grip surface and carry strap.",
      sku: "SF-FIT-020",
      priceCents: 159900,
      compareAtPriceCents: 219900,
      stock: 24,
      images: ["https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800"],
      specs: { Thickness: "6 mm", Material: "Natural Tree Rubber" },
      isFeatured: false,
      categoryId: fitness.id,
    },
    {
      title: "FlexBand Pro Resistance Loop Kit",
      slug: "flexband-pro-resistance-kit",
      description: "Set of 5 fabric-woven resistance bands ranging from light to heavy tension with travel pouch.",
      sku: "SF-FIT-021",
      priceCents: 69900,
      compareAtPriceCents: 89900,
      stock: 45,
      images: ["https://images.unsplash.com/photo-1598289431512-b97b0917aff7?w=800"],
      specs: { Levels: "5 Bands", Material: "Cotton-Latex Weave" },
      isFeatured: false,
      categoryId: fitness.id,
    },
    {
      title: "AeroJump Weighted Speed Jump Rope",
      slug: "aerojump-weighted-jump-rope",
      description: "Dual-bearing aluminum handles with tangle-free steel cable for HIIT and cardio sessions.",
      sku: "SF-FIT-022",
      priceCents: 59900,
      compareAtPriceCents: null,
      stock: 2, // Low stock sample
      images: ["https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800"],
      specs: { Bearings: "Dual Ball Bearing", Cable: "3m Adjustable" },
      isFeatured: false,
      categoryId: fitness.id,
    },
  ];

  for (const item of productsSeed) {
    await prisma.product.upsert({
      where: { slug: item.slug },
      update: {
        title: item.title,
        description: item.description,
        priceCents: item.priceCents,
        compareAtPriceCents: item.compareAtPriceCents,
        stock: item.stock,
        imagesJson: JSON.stringify(item.images),
        specsJson: JSON.stringify(item.specs),
        isFeatured: item.isFeatured,
        categoryId: item.categoryId,
      },
      create: {
        title: item.title,
        slug: item.slug,
        description: item.description,
        sku: item.sku,
        priceCents: item.priceCents,
        compareAtPriceCents: item.compareAtPriceCents,
        stock: item.stock,
        imagesJson: JSON.stringify(item.images),
        specsJson: JSON.stringify(item.specs),
        isFeatured: item.isFeatured,
        isActive: true,
        categoryId: item.categoryId,
      },
    });
  }

  const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

  await prisma.coupon.upsert({
    where: { code: "WELCOME15" },
    update: { isActive: true, expiresAt: nextYear },
    create: {
      code: "WELCOME15",
      discountType: "PERCENT",
      discountValue: 15,
      minOrderCents: 99900,
      maxDiscountCents: 100000,
      usageLimit: 500,
      expiresAt: nextYear,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "FLAT200" },
    update: { isActive: true, expiresAt: nextYear },
    create: {
      code: "FLAT200",
      discountType: "FIXED",
      discountValue: 20000,
      minOrderCents: 100000,
      maxDiscountCents: null,
      usageLimit: 200,
      expiresAt: nextYear,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "SAVE500" },
    update: { isActive: true, expiresAt: nextYear },
    create: {
      code: "SAVE500",
      discountType: "FIXED",
      discountValue: 50000,
      minOrderCents: 300000,
      maxDiscountCents: null,
      usageLimit: 100,
      expiresAt: nextYear,
      isActive: true,
    },
  });

  console.log("Seeded users:", {
    admin: admin.email,
    customers: [customer1.email, customer2.email],
    categories: 6,
    products: productsSeed.length,
    coupons: ["WELCOME15", "FLAT200", "SAVE500"],
  });
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });