import { PrismaClient, Category, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Safety check: Only allow seeding in development environment
const allowedEnvironments = ["development", "test"];
const currentEnv = process.env.NODE_ENV || "development";

if (!allowedEnvironments.includes(currentEnv)) {
  console.error(`ERROR: Seeding is not allowed in ${currentEnv} environment.`);
  console.error("Set NODE_ENV=development or NODE_ENV=test to run seed.");
  process.exit(1);
}

const dishes = [
  // NOODLES
  {
    name: "Pho Bo",
    description:
      "Traditional Vietnamese beef noodle soup with aromatic herbs, rice noodles, and tender sliced beef in a rich bone broth.",
    price: 12.99,
    category: Category.NOODLES,
    image: "https://cdn2.fptshop.com.vn/unsafe/1920x0/filters:format(webp):quality(75)/2024_1_26_638418715174070559_pho-bo-anh-dai-dien.jpg",
    isAvailable: true,
  },
  {
    name: "Pad Thai",
    description:
      "Classic Thai stir-fried rice noodles with shrimp, tofu, eggs, and bean sprouts in a tangy tamarind sauce.",
    price: 14.99,
    category: Category.NOODLES,
    image: "https://www.seriouseats.com/thmb/gLZ3ZlKXVTGpgspZvvS8Afnw2TA=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/20250214-SEA-PadThai-AmandaSuarez-hero-4251c730d61a40ba935f2d43153d6862.jpg",
    isAvailable: true,
  },
  {
    name: "Spicy Miso Ramen",
    description:
      "Rich and creamy miso-based broth with chewy noodles, chashu pork, soft-boiled egg, and spicy chili oil.",
    price: 15.99,
    category: Category.NOODLES,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRdP0SoX-SaGEItJ6vW2YFlQKz5kwrBNmjcOA&s",
    isAvailable: true,
  },
  // RICE
  {
    name: "Com Tam",
    description:
      "Vietnamese broken rice served with grilled pork chop, shredded pork skin, and a fried egg with fish sauce.",
    price: 13.99,
    category: Category.RICE,
    image: "https://lalago.vn/wp-content/uploads/2025/06/com-tam-hoi-an-1.jpg",
    isAvailable: true,
  },
  {
    name: "Bibimbap",
    description:
      "Korean rice bowl topped with sauteed vegetables, beef, a fried egg, and spicy gochujang sauce.",
    price: 14.99,
    category: Category.RICE,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTB32qrCC4gzonTMGeXpoX9jUO8QSj2dQsNQA&s",
    isAvailable: true,
  },
  {
    name: "Katsu Curry Rice",
    description:
      "Japanese-style curry with crispy breaded pork cutlet served over steamed rice with pickled vegetables.",
    price: 16.99,
    category: Category.RICE,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT9zmqmHfd9rD6CFN-b8UrdV3G2fHvmmI1MiQ&s",
    isAvailable: true,
  },
  // APPETIZERS
  {
    name: "Vietnamese Spring Rolls",
    description:
      "Fresh rice paper rolls filled with shrimp, pork, vermicelli, and herbs served with peanut dipping sauce.",
    price: 8.99,
    category: Category.APPETIZERS,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT9zmqmHfd9rD6CFN-b8UrdV3G2fHvmmI1MiQ&s",
    isAvailable: true,
  },
  {
    name: "Gyoza",
    description:
      "Pan-fried Japanese dumplings filled with seasoned pork and cabbage, served with soy dipping sauce.",
    price: 9.99,
    category: Category.APPETIZERS,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS7ZCE9uPWOv3g-gbpx_xCq3xTbdhZgD72c3g&s",
    isAvailable: true,
  },
  // SOUPS
  {
    name: "Tom Yum Goong",
    description:
      "Spicy and sour Thai soup with shrimp, mushrooms, lemongrass, galangal, and fresh lime juice.",
    price: 11.99,
    category: Category.SOUPS,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTJ0-A7Laz4Rf9dtYCzz3uSJWsUOJrzsHIEAQ&s",
    isAvailable: true,
  },
  {
    name: "Miso Soup",
    description:
      "Traditional Japanese soup with silky tofu, wakame seaweed, and green onions in a savory miso broth.",
    price: 5.99,
    category: Category.SOUPS,
    image: "https://cdn.apartmenttherapy.info/image/upload/f_jpg,q_auto:eco,c_fill,g_auto,w_1500,ar_1:1/k%2FPhoto%2FRecipes%2F2024-01-miso-soup%2Fmiso-soup-030",
    isAvailable: true,
  },
  // DESSERTS
  {
    name: "Mango Sticky Rice",
    description:
      "Sweet Thai dessert with ripe mango slices, coconut-infused sticky rice, and creamy coconut sauce.",
    price: 8.99,
    category: Category.DESSERTS,
    image: "https://www.allrecipes.com/thmb/dDEZtABzmstRfYwbs4DfMREcRhg=/0x512/filters:no_upscale():max_bytes(150000):strip_icc()/AR-150313-thai-sweet-sticky-rice-with-mango-khao-neeo-mamuang-ddmfs-4x3-hero-0da7a9b26cce4d07aea44f2f2b6abd95.jpg",
    isAvailable: true,
  },
  {
    name: "Mochi Ice Cream",
    description:
      "Assorted Japanese rice cake balls filled with creamy green tea, strawberry, and mango ice cream.",
    price: 7.99,
    category: Category.DESSERTS,
    image: "https://www.rainbownourishments.com/wp-content/uploads/2023/06/vegan-strawberry-mochi-ice-cream-1.jpg",
    isAvailable: true,
  },
  // DRINKS
  {
    name: "Thai Iced Tea",
    description:
      "Sweet and creamy Thai tea with condensed milk, served over ice with a vibrant orange color.",
    price: 4.99,
    category: Category.DRINKS,
    image: "https://cinnamonsnail.com/wp-content/uploads/2024/01/Thai-Iced-Tea.jpg",
    isAvailable: true,
  },
  {
    name: "Vietnamese Iced Coffee",
    description:
      "Strong dark roast coffee with sweetened condensed milk, served over ice for a refreshing kick.",
    price: 5.99,
    category: Category.DRINKS,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS2wMbquoejQ4VGnfQAo9fy3AJXeVMUB1TsHA&s",
    isAvailable: true,
  },
];

async function main() {
  console.log(`Seeding database (${currentEnv} environment)...`);

  // --- 1. Seed Admin User ---
  const adminEmail = "admin@asianfood.com";
  const adminExists = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!adminExists) {
    const hashedPassword = await bcrypt.hash("Admin123!", 10);
    await prisma.user.create({
      data: {
        email: adminEmail,
        password: hashedPassword,
        name: "System Admin",
        phone: "0000000000",
        role: Role.ADMIN,
      },
    });
    console.log(`✅ Created Admin User: ${adminEmail}`);
    console.log(`   Password: Admin123!`);
  } else {
    console.log(`ℹ️ Admin User already exists: ${adminEmail}`);
  }

  // --- 2. Seed Dishes ---
  // FIX: Clear dependent data first (OrderItems) to prevent Foreign Key errors
  console.log("Cleaning up dependent data...");
  await prisma.orderItem.deleteMany();
  // Optional: Uncomment below if you want to clear orders as well
  // await prisma.order.deleteMany();

  // Clear existing dishes
  const deleted = await prisma.dish.deleteMany();
  console.log(`Cleared ${deleted.count} existing dishes`);

  // Create all dishes in a single batch operation (more efficient than individual creates)
  const created = await prisma.dish.createMany({
    data: dishes,
    skipDuplicates: true,
  });

  console.log(`Seeded ${created.count} dishes successfully!`);
}

main()
  .catch((e) => {
    console.error("Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });