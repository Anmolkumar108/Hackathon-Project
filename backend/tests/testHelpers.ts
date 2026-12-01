import { prisma } from "../src/config/prisma";
import { hashPassword } from "../src/common/utils/password";

export async function resetDatabase() {
  await prisma.review.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.wishlistItem.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.address.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();
}

export async function seedTestCatalog() {
  const catElectronics = await prisma.category.create({
    data: {
      name: "Electronics",
      slug: "electronics",
      description: "Tech gadgets",
    },
  });

  const catAudio = await prisma.category.create({
    data: {
      name: "Audio",
      slug: "audio",
      parentId: catElectronics.id,
    },
  });

  const headphones = await prisma.product.create({
    data: {
      title: "AeroPulse Headphones",
      slug: "aeropulse-headphones",
      description: "Wireless ANC headphones",
      sku: "TEST-AUD-001",
      priceCents: 50000,
      compareAtPriceCents: 65000,
      stock: 5,
      imagesJson: JSON.stringify(["https://example.com/hp.jpg"]),
      specsJson: JSON.stringify({ Battery: "40h" }),
      isFeatured: true,
      isActive: true,
      categoryId: catAudio.id,
    },
  });

  const laptop = await prisma.product.create({
    data: {
      title: "ProBook Stand",
      slug: "probook-stand",
      description: "Aluminum laptop stand",
      sku: "TEST-ELC-002",
      priceCents: 120000,
      compareAtPriceCents: null,
      stock: 10,
      imagesJson: JSON.stringify(["https://example.com/stand.jpg"]),
      specsJson: JSON.stringify({ Material: "Aluminum" }),
      isFeatured: false,
      isActive: true,
      categoryId: catElectronics.id,
    },
  });

  return { catElectronics, catAudio, headphones, laptop };
}

export async function createTestAdmin() {
  const passwordHash = await hashPassword("Admin123!");
  return prisma.user.create({
    data: {
      name: "Admin User",
      email: "admin-test@shopforge.dev",
      passwordHash,
      role: "ADMIN",
    },
  });
}