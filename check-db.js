const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('=== Checking Database ===\n');
  
  // Check projects
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
  });
  
  console.log(`Found ${projects.length} projects:`);
  projects.forEach(p => {
    console.log(`  - ${p.projectId} (${p.name}) - ID: ${p.id}`);
  });
  
  // Check images
  const images = await prisma.image.findMany({
    orderBy: { createdAt: 'desc' },
    take: 10,
    include: {
      project: {
        select: {
          projectId: true,
          name: true,
        },
      },
    },
  });
  
  console.log(`\nFound ${images.length} images:`);
  images.forEach(img => {
    console.log(`  - ${img.filename}`);
    console.log(`    URL: ${img.url.substring(0, 80)}...`);
    console.log(`    Thumbnail: ${img.thumbnailUrl?.substring(0, 80)}...`);
    console.log(`    Project: ${img.project?.projectId || 'None'} (${img.project?.name || 'N/A'})`);
    console.log('');
  });
  
  // Check the specific test project
  const testProject = await prisma.project.findFirst({
    where: {
      projectId: {
        contains: 'TEST_PERSIST',
      },
    },
    include: {
      images: true,
    },
  });
  
  if (testProject) {
    console.log(`\n=== Test Project Found ===`);
    console.log(`Project ID: ${testProject.projectId}`);
    console.log(`Database ID: ${testProject.id}`);
    console.log(`Name: ${testProject.name}`);
    console.log(`Images: ${testProject.images.length}`);
    testProject.images.forEach((img, i) => {
      console.log(`  Image ${i+1}: ${img.thumbnailUrl}`);
    });
  } else {
    console.log('\n❌ Test project NOT found in database!');
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());


