# Quick Setup Guide

This guide will help you get the AI Image Creator application up and running quickly.

## Prerequisites

- ✅ Node.js 18+
- ✅ PostgreSQL database
- ✅ Azure Storage Account
- ✅ API Keys for AI models

## Step-by-Step Setup

### 1. Environment Configuration

Copy the environment template and configure your values:

```bash
cp .env.template .env.local
```

**Required Environment Variables:**

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/imageCreator"
DIRECT_URL="postgresql://user:password@localhost:5432/imageCreator"

# Azure Storage
AZURE_STORAGE_CONNECTION_STRING="DefaultEndpointsProtocol=https;AccountName=youraccount;AccountKey=yourkey;EndpointSuffix=core.windows.net"
AZURE_STORAGE_CONTAINER_NAME="images"
AZURE_CDN_ENDPOINT="https://yourcdn.azureedge.net"

# Google Cloud AI
GOOGLE_APPLICATION_CREDENTIALS="/path/to/creds.json"
GOOGLE_CLOUD_PROJECT_ID="your_project_id"
GOOGLE_CLOUD_LOCATION="us-central1"
GOOGLE_CLOUD_API_KEY="your_google_api_key"  # Optional: Only needed for Gemini

# WaveSpeed AI
WAVESPEED_API_KEY="your_wavespeed_api_key"
```

### 2. Database Setup

Generate Prisma client and set up the database:

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

### 3. Install Dependencies

Install all required Node.js dependencies:

```bash
npm install
```

**Note**: This application uses native JavaScript/TypeScript implementations for AI models instead of Python scripts. All AI model integrations are handled directly in the Next.js environment using official SDKs.

### 4. Start Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to see the application.

## Architecture Overview

### Native JavaScript AI Integration

The application uses native JavaScript implementations for all AI models:

- **Gemini 2.5 Flash**: Uses `@google/generative-ai` SDK
- **Imagen 4 Ultra**: Uses `@google-cloud/aiplatform` SDK  
- **Seedream V4**: Uses direct HTTP API calls to WaveSpeed
- **Seedream V4 Edit**: Uses direct HTTP API calls to WaveSpeed

### Benefits of Native JavaScript

✅ **No Python Dependencies**: Eliminates Python environment setup
✅ **Better Performance**: No subprocess overhead
✅ **Easier Deployment**: Single Node.js runtime
✅ **Better Error Handling**: Native JavaScript error handling
✅ **Type Safety**: Full TypeScript support
✅ **Simpler Debugging**: All code in one language

## Verification Checklist

- [ ] Environment variables configured
- [ ] Database connected and migrated
- [ ] Azure Storage container created
- [ ] Application starts without errors
- [ ] Can navigate to projects page
- [ ] Can access image repository
- [ ] AI model API keys are valid

## Testing AI Models

You can test the AI models through the web interface:

1. **Create a Project**: Go to Projects → Create New Project
2. **Configure Generation**: Set up prompts and model parameters
3. **Generate Images**: Click the generate button to test each model
4. **Check Results**: View generated images in the repository

### Model Status & Setup

#### ✅ **Seedream V4 (Fully Working)**
- **Status**: ✅ Production Ready
- **API**: WaveSpeed API
- **Setup**: Get API key from [wavespeed.ai](https://wavespeed.ai)
- **Features**: Text-to-image, custom dimensions (width × height)
- **Test**: Use default settings, just add your WAVESPEED_API_KEY

#### ✅ **Seedream V4 Edit (Fully Working)**
- **Status**: ✅ Production Ready
- **API**: WaveSpeed API
- **Setup**: Same API key as Seedream V4
- **Features**: Image-to-image editing, custom dimensions
- **Test**: Upload base images, then generate

#### ✅ **Imagen 4 Ultra (Using Service Account)**
- **Status**: ✅ Implemented with service account authentication
- **API**: Google Cloud Vertex AI
- **Setup**: Requires service account credentials JSON file
  1. Create a service account in Google Cloud Console
  2. Grant "Vertex AI User" role
  3. Download the JSON key file
  4. Set `GOOGLE_APPLICATION_CREDENTIALS` to the path of the JSON file
- **Note**: Automatically generates access tokens from service account
- **Features**: Text-to-image, aspect ratios (1:1, 9:16, 16:9, 3:4, 4:3)

#### 🚧 **Gemini 2.5 Flash (Placeholder)**
- **Status**: 🚧 Not yet implemented
- **API**: Google Generative AI
- **Note**: Currently returns placeholder. Needs implementation.
- **Features**: Text-to-image, image-to-image

**Recommendation**: Use **Seedream V4** for reliable image generation.

## Troubleshooting

### Database Issues
- Ensure PostgreSQL is running
- Check connection string format
- Verify database exists

### Azure Storage Issues
- Verify storage account access keys
- Check container permissions
- Test CDN endpoint configuration

### AI Model Issues

#### "Failed to upload any generated images"
This usually means:
1. **Using Imagen without proper credentials**: Imagen requires service account credentials via `GOOGLE_APPLICATION_CREDENTIALS`
2. **Using Gemini**: Gemini is not yet implemented (placeholder URLs)
3. **Solution**: Switch to **Seedream V4** which is fully working

#### General AI Issues
- **API Keys**: Verify all API keys are correct and have proper permissions
- **Rate Limits**: Check if you've exceeded API rate limits
- **Network**: Ensure the server can reach external APIs
- **Model Availability**: Some models may have regional restrictions

#### Model-Specific Errors
- **Imagen authentication errors**: Ensure `GOOGLE_APPLICATION_CREDENTIALS` points to a valid service account JSON file
- **Gemini "placeholder URL"**: Gemini is not implemented yet, use Seedream instead
- **Seedream timeout**: Image generation can take 30-60 seconds, be patient

### Common Issues

```bash
# Check environment variables
echo $GOOGLE_APPLICATION_CREDENTIALS
echo $GOOGLE_CLOUD_PROJECT_ID
echo $WAVESPEED_API_KEY

# Check database connection
npm run db:studio

# Check application logs
npm run dev
```

## Next Steps

1. **Upload Base Images**: Go to Projects → Create Project → Upload base images
2. **Generate Images**: Configure generation settings and create your first images
3. **Browse Repository**: View all generated and uploaded images in the repository
4. **Customize Models**: Modify model parameters in the generation settings

## Support

For issues and questions:

1. Check the troubleshooting section
2. Review the logs in the developer console
3. Verify environment variables are correctly set
4. Ensure all external services (database, Azure, APIs) are accessible
5. Test AI models individually through the web interface

## Development Commands

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run db:studio    # Open Prisma Studio (database GUI)
npm run db:migrate   # Create new migration
npm run lint         # Run ESLint
npm run format       # Format code with Prettier
npm run type-check   # TypeScript type checking
```

## Deployment

### Production Considerations

- **Environment Variables**: Set all required environment variables in production
- **API Rate Limits**: Monitor and handle rate limiting for AI services
- **Error Handling**: Implement proper error handling for AI model failures
- **Caching**: Consider caching generated images and model responses
- **Monitoring**: Set up monitoring for AI model usage and performance