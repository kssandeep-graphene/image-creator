import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create sample projects
  const project1 = await prisma.project.upsert({
    where: { projectId: 'DEMO_2024_001' },
    update: {},
    create: {
      projectId: 'DEMO_2024_001',
      name: 'Fantasy Landscape Series',
      description: 'A collection of mystical fantasy landscapes featuring magical elements and ethereal lighting.',
      rules: [
        'High contrast, dramatic lighting',
        'Rich color palette with blues and purples', 
        'Include mystical elements (crystals, mist)',
        'Avoid modern elements or technology'
      ],
      inputPrompt: 'A breathtaking fantasy landscape with magical elements, dramatic lighting, ethereal atmosphere, high detail, cinematic composition',
      outputPrompt: 'A breathtaking fantasy landscape with magical elements, dramatic lighting, ethereal atmosphere, high detail, cinematic composition\n\nGeneration Rules:\n1. High contrast, dramatic lighting\n2. Rich color palette with blues and purples\n3. Include mystical elements (crystals, mist)\n4. Avoid modern elements or technology',
    },
  });

  const project2 = await prisma.project.upsert({
    where: { projectId: 'DEMO_2024_002' },
    update: {},
    create: {
      projectId: 'DEMO_2024_002',
      name: 'Portrait Studio',
      description: 'Professional portrait generation with various lighting setups and clean backgrounds.',
      rules: [
        'Professional studio lighting',
        'Clean, minimal background',
        'High resolution output',
        'Natural skin tones'
      ],
      inputPrompt: 'Professional portrait with studio lighting, clean background, natural pose',
      outputPrompt: 'Professional portrait with studio lighting, clean background, natural pose\n\nGeneration Rules:\n1. Professional studio lighting\n2. Clean, minimal background\n3. High resolution output\n4. Natural skin tones',
    },
  });

  const project3 = await prisma.project.upsert({
    where: { projectId: 'DEMO_2024_003' },
    update: {},
    create: {
      projectId: 'DEMO_2024_003',
      name: 'Abstract Art Collection',
      description: 'Modern abstract compositions with bold colors and shapes.',
      rules: [
        'Bold, vibrant colors',
        'Geometric or flowing shapes',
        'Modern aesthetic',
        'High contrast elements'
      ],
      inputPrompt: 'Abstract art with bold colors, geometric shapes, modern composition',
      outputPrompt: 'Abstract art with bold colors, geometric shapes, modern composition\n\nGeneration Rules:\n1. Bold, vibrant colors\n2. Geometric or flowing shapes\n3. Modern aesthetic\n4. High contrast elements',
      isArchived: true, // Example of archived project
    },
  });

  console.log('✅ Sample projects created:', {
    project1: project1.name,
    project2: project2.name,
    project3: project3.name,
  });

  // Create sample generations (for demonstration)
  const generation1 = await prisma.generation.create({
    data: {
      prompt: 'A mystical forest with glowing crystals and ethereal lighting',
      model: 'gemini-2.5-flash-image-preview',
      numberOfImages: 4,
      status: 'COMPLETED',
      projectId: project1.id,
      completedAt: new Date(),
    },
  });

  const generation2 = await prisma.generation.create({
    data: {
      prompt: 'Professional headshot with soft studio lighting',
      model: 'imagen-4-ultra',
      aspectRatio: '3:4',
      numberOfImages: 2,
      status: 'COMPLETED',
      projectId: project2.id,
      completedAt: new Date(),
    },
  });

  console.log('✅ Sample generations created:', {
    generation1: generation1.id,
    generation2: generation2.id,
  });

  // Create demo user for future auth implementation
  await prisma.user.upsert({
    where: { email: 'demo@imageCreator.com' },
    update: {},
    create: {
      email: 'demo@imageCreator.com',
      name: 'Demo User',
    },
  });

  console.log('✅ Demo user created');
  console.log('🎉 Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during database seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
