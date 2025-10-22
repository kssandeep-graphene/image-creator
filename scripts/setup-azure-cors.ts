import { BlobServiceClient } from '@azure/storage-blob';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

async function setupCORS() {
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  
  if (!connectionString) {
    console.error('❌ AZURE_STORAGE_CONNECTION_STRING not found in .env file');
    process.exit(1);
  }

  console.log('Setting up CORS for Azure Blob Storage...\n');

  const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);

  try {
    // Set CORS rules
    const corsRules = [
      {
        allowedOrigins: '*', // Allow all origins (you can restrict this to specific domains in production)
        allowedMethods: 'GET,HEAD,OPTIONS',
        allowedHeaders: '*',
        exposedHeaders: '*',
        maxAgeInSeconds: 3600,
      },
    ];

    await blobServiceClient.setProperties({
      cors: corsRules,
    });

    console.log('✅ CORS configuration applied successfully!');
    console.log('\nCORS Rules:');
    console.log('  - Allowed Origins: * (all)');
    console.log('  - Allowed Methods: GET, HEAD, OPTIONS');
    console.log('  - Allowed Headers: *');
    console.log('  - Max Age: 3600 seconds');
    
    console.log('\n📝 Note: For production, consider restricting allowed origins to your specific domain(s)');
    
    // Verify CORS settings
    console.log('\nVerifying CORS settings...');
    const properties = await blobServiceClient.getProperties();
    
    if (properties.cors && properties.cors.length > 0) {
      console.log('✅ CORS verification successful!');
      console.log('\nCurrent CORS rules:');
      properties.cors.forEach((rule, index) => {
        console.log(`\nRule ${index + 1}:`);
        console.log(`  Allowed Origins: ${rule.allowedOrigins}`);
        console.log(`  Allowed Methods: ${rule.allowedMethods}`);
        console.log(`  Allowed Headers: ${rule.allowedHeaders}`);
        console.log(`  Exposed Headers: ${rule.exposedHeaders}`);
        console.log(`  Max Age: ${rule.maxAgeInSeconds}s`);
      });
    } else {
      console.log('⚠️  Could not verify CORS settings');
    }

  } catch (error) {
    console.error('\n❌ Error setting up CORS:', error);
    if (error instanceof Error) {
      console.error('Error message:', error.message);
    }
    process.exit(1);
  }
}

setupCORS().then(() => {
  console.log('\n✅ CORS setup complete!');
  process.exit(0);
});


