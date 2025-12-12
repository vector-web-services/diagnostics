import bcrypt from "bcrypt";
import { db } from "../server/db.js";
import { users, parents, children, specialistAssignments } from "../shared/schema.js";

async function seed() {
  console.log("🌱 Seeding database...");

  try {
    const hashedPassword = await bcrypt.hash("password123", 10);

    // Create Admin user
    const [adminUser] = await db.insert(users).values({
      email: "admin@asd.pl",
      password: hashedPassword,
      name: "Admin Użytkownik",
      role: "admin",
    }).returning();
    console.log("✅ Created admin user: admin@asd.pl / password123");

    // Create Concierge user
    const [conciergeUser] = await db.insert(users).values({
      email: "concierge@asd.pl",
      password: hashedPassword,
      name: "Concierge Użytkownik",
      role: "concierge",
    }).returning();
    console.log("✅ Created concierge user: concierge@asd.pl / password123");

    // Create Specialist user
    const [specialistUser] = await db.insert(users).values({
      email: "specialist@asd.pl",
      password: hashedPassword,
      name: "Dr. Jan Kowalski",
      role: "specialist",
    }).returning();
    console.log("✅ Created specialist user: specialist@asd.pl / password123");

    // Create Parent user
    const [parentUser] = await db.insert(users).values({
      email: "parent@asd.pl",
      password: hashedPassword,
      name: "Anna Nowak",
      role: "parent",
    }).returning();
    console.log("✅ Created parent user: parent@asd.pl / password123");

    // Create parent profile
    const [parentProfile] = await db.insert(parents).values({
      userId: parentUser.id,
      phone: "+48 123 456 789",
      addressLine1: "ul. Testowa 123",
      city: "Warszawa",
      postalCode: "00-001",
      country: "Polska",
      portalAccessGranted: true,
    }).returning();
    console.log("✅ Created parent profile");

    // Create children for the parent
    const [child1] = await db.insert(children).values({
      parentId: parentProfile.id,
      firstName: "Piotr",
      lastName: "Nowak",
      dateOfBirth: "2018-05-15",
      gender: "Męski",
      diagnosis: "Autyzm",
      stage: "Assessment",
    }).returning();
    console.log("✅ Created child: Piotr Nowak");

    const [child2] = await db.insert(children).values({
      parentId: parentProfile.id,
      firstName: "Zofia",
      lastName: "Nowak",
      dateOfBirth: "2020-03-22",
      gender: "Żeński",
      stage: "Initial",
    }).returning();
    console.log("✅ Created child: Zofia Nowak");

    // Assign specialist to child1
    await db.insert(specialistAssignments).values({
      childId: child1.id,
      specialistId: specialistUser.id,
      assignedBy: conciergeUser.id,
      role: "primary",
      isActive: true,
    });
    console.log("✅ Assigned specialist to Piotr Nowak");

    console.log("\n🎉 Database seeded successfully!");
    console.log("\n📝 Test credentials:");
    console.log("  Admin:      admin@asd.pl / password123");
    console.log("  Concierge:  concierge@asd.pl / password123");
    console.log("  Specialist: specialist@asd.pl / password123");
    console.log("  Parent:     parent@asd.pl / password123");
    
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }

  process.exit(0);
}

seed();
