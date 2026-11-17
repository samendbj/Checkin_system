import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.activity.count();
  if (existing > 0) {
    console.log('Database already has data, skipping seed.');
    return;
  }

  const activities = await Promise.all([
    prisma.activity.create({
      data: {
        title: 'English Conversation Club',
        time: '2:00 PM - 3:30 PM',
        host: 'Meriem B.',
        room: 'Main Hall',
      },
    }),
    prisma.activity.create({
      data: {
        title: 'Introduction to Python Programming',
        time: '4:00 PM - 5:30 PM',
        host: 'Amine S.',
        room: 'MakerSpace',
      },
    }),
    prisma.activity.create({
      data: {
        title: 'Youth Leadership & Public Speaking',
        time: '11:00 AM - 12:30 PM',
        host: 'John D.',
        room: 'Conference Room',
      },
    }),
    prisma.activity.create({
      data: {
        title: 'Web Design Bootcamp',
        time: '3:00 PM - 4:30 PM',
        host: 'Yassine M.',
        room: 'Computer Lab',
      },
    }),
  ]);

  const [eng, python, leadership, web] = activities;

  await prisma.participant.createMany({
    data: [
      { name: 'Anis Sousse', phone: '55123456', activityId: eng.id },
      { name: 'Anis Sousse', phone: '55123456', activityId: python.id },
      { name: 'Anis Sousse', phone: '55123456', activityId: web.id },
      { name: 'Fatma Gharbi', phone: '99888777', activityId: python.id },
      { name: 'Youssef Kacem', phone: '22334455', activityId: leadership.id },
      { name: 'Meriem Mansour', phone: '98765432', activityId: eng.id },
    ],
  });

  console.log('Seed complete:', activities.length, 'activities created.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
