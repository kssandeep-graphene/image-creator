# AI Image Creator

A Next.js application for generating images using various AI models including Gemini 2.5 Flash, Imagen 4 Ultra, and Seedream V4. Built with TypeScript, Tailwind CSS, and Azure Blob Storage.

## Features

- **Multi-Model Support**: Generate images using Gemini, Imagen, and Seedream models
- **Project Management**: Organize your image generation projects
- **Image Repository**: Browse, filter, and manage generated and uploaded images
- **Azure Storage Integration**: Scalable image storage with CDN support
- **Image Optimization**: Automatic thumbnail generation and optimization
- **Modern UI**: Clean, responsive interface with dark theme sidebar

## Getting Started

### Prerequisites

- Node.js 18+ 
- Python 3.8+
- PostgreSQL database
- Azure Storage Account

### Environment Setup

1. Copy the environment template:
   ```bash
   cp .env.template .env.local
   ```

2. Fill in the required environment variables:
   - Database connection strings
   - Azure Storage credentials
   - API keys for AI models
   - CDN endpoints

### Database Setup

1. Install Prisma CLI:
   ```bash
   npm install -g prisma
   ```

2. Generate Prisma client:
   ```bash
   npx prisma generate
   ```

3. Run database migrations:
   ```bash
   npx prisma db push
   ```

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. All AI model integrations are handled natively in JavaScript/TypeScript using official SDKs.

### Development

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## Architecture

### Tech Stack

- **Frontend**: Next.js 15, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, Prisma ORM
- **Database**: PostgreSQL
- **Storage**: Azure Blob Storage with CDN
- **AI Models**: Native JavaScript SDKs (@google/generative-ai, @google-cloud/aiplatform)
- **Image Processing**: Sharp.js for optimization and thumbnails

### Project Structure

```
src/
├── app/                 # Next.js App Router pages and API routes
│   ├── api/            # API endpoints
│   ├── projects/       # Project management pages
│   └── repository/     # Image repository page
├── components/         # React components
│   ├── layout/         # Layout components
│   ├── projects/       # Project-related components
│   └── images/         # Image-related components
├── lib/                # Utility libraries
│   ├── azure-storage.ts
│   ├── ai-models.ts
│   └── prisma.ts
├── types/              # TypeScript type definitions
└── utils/              # Helper functions
```

## AI Models

### Gemini 2.5 Flash Image Preview
- **Type**: Text-to-Image, Image-to-Image
- **Features**: Fast generation, flexible prompting
- **Requirements**: Google Cloud API key

### Imagen 4 Ultra
- **Type**: Text-to-Image only
- **Features**: High-quality images, aspect ratio control
- **Aspect Ratios**: 1:1, 9:16, 16:9, 3:4, 4:3

### Seedream V4
- **Type**: Text-to-Image
- **Features**: Custom dimensions support
- **Max Resolution**: 2048x2048

### Seedream V4 Edit
- **Type**: Image-to-Image only
- **Features**: Edit existing images with prompts
- **Max Resolution**: 3183x3183

## API Endpoints

### Projects
- `GET /api/projects` - List all projects
- `POST /api/projects` - Create new project
- `GET /api/projects/[id]` - Get project details
- `PATCH /api/projects/[id]` - Update project
- `DELETE /api/projects/[id]` - Delete project

### Images
- `GET /api/images` - List images with filtering
- `POST /api/images` - Create image record
- `POST /api/upload` - Upload images

### Generation
- `POST /api/generate` - Generate images with AI models

## Configuration

### Environment Variables

See `.env.template` for all required configuration options.

Key variables:
- `DATABASE_URL`: PostgreSQL connection string
- `AZURE_STORAGE_CONNECTION_STRING`: Azure Storage credentials
- `GOOGLE_APPLICATION_CREDENTIALS`: Path to service account JSON file for Imagen
- `GOOGLE_CLOUD_PROJECT_ID`: GCP project ID for Imagen
- `GOOGLE_CLOUD_API_KEY`: For Gemini model access (optional)
- `WAVESPEED_API_KEY`: For Seedream model access

### Model Configuration

Each AI model has specific configuration options:
- Number of images (1-8)
- Aspect ratios (model dependent)
- Custom dimensions (Seedream only)
- Negative prompts (supported models)

## Performance Optimizations

- **CDN Integration**: Automatic CDN URL generation for fast image delivery
- **Thumbnail Generation**: Automatic thumbnail creation for fast loading
- **Image Optimization**: Sharp.js for efficient image processing
- **Lazy Loading**: Optimized image loading in galleries
- **Caching**: Built-in caching for generated images

## Deployment

### Azure Deployment

1. Set up Azure App Service
2. Configure environment variables
3. Set up Azure Blob Storage container
4. Configure Azure CDN endpoint
5. Deploy using GitHub Actions or Azure CLI

### Database Migration

For production deployment:

```bash
npx prisma migrate deploy
```

## Future Enhancements

The application is designed with modular architecture to support:

- **Authentication & Authorization**: Ready for NextAuth.js integration
- **User Management**: Database schema includes user tables
- **API Rate Limiting**: Environment variables configured
- **Additional AI Models**: Easy to extend model support
- **Batch Processing**: Queue system for large generation jobs

## Troubleshooting

### Common Issues

1. **Python Model Errors**: Check API keys and Python environment setup
2. **Database Connection**: Verify PostgreSQL connection string
3. **Azure Storage**: Confirm storage account access keys
4. **Image Upload Failures**: Check file size limits and format support

### Debugging

Enable detailed logging by setting:
```
LOG_LEVEL=debug
```

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request