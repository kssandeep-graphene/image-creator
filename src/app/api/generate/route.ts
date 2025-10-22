import { NextRequest, NextResponse } from 'next/server';
import { aiModelService, ModelGenerationRequest } from '@/lib/ai-models';
import { azureStorage } from '@/lib/azure-storage';
import { prisma } from '@/lib/prisma';
import sharp from 'sharp';

// Extended request type with project information
interface GenerateRequest extends ModelGenerationRequest {
  projectId?: string;
  projectName?: string;
  projectDescription?: string;
  projectRules?: string[];
  inputPrompt?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: GenerateRequest = await request.json();

    // Validate required fields
    if (!body.model || !body.prompt) {
      return NextResponse.json(
        { error: 'Model and prompt are required' },
        { status: 400 }
      );
    }

    // Validate model support for the request type
    const hasBaseImages = body.baseImages && body.baseImages.length > 0;
    
    if (hasBaseImages) {
      // Image-to-image generation
      if (!['gemini-2.5-flash-image-preview', 'seedream-v4-edit'].includes(body.model)) {
        return NextResponse.json(
          { error: 'Selected model does not support image-to-image generation' },
          { status: 400 }
        );
      }
    } else {
      // Text-to-image generation
      if (body.model === 'seedream-v4-edit') {
        return NextResponse.json(
          { error: 'Seedream V4 Edit requires base images' },
          { status: 400 }
        );
      }
    }

    console.log('Starting image generation with:', {
      model: body.model,
      prompt: body.prompt.substring(0, 100) + '...',
      numberOfImages: body.numberOfImages || 1,
    });

    // Generate images using native JavaScript AI models
    const result = await aiModelService.generateImages(body);

    if (!result.success) {
      console.error('Image generation failed:', result.error);
      return NextResponse.json(
        { error: result.error || 'Image generation failed' },
        { status: 500 }
      );
    }

    if (!result.images || result.images.length === 0) {
      return NextResponse.json(
        { error: 'No images were generated' },
        { status: 500 }
      );
    }

    console.log(`Successfully generated ${result.images.length} images`);

    // Process and upload images to Azure Blob Storage
    const uploadedImages = [];

    for (const [index, image] of result.images.entries()) {
      try {
        let imageBuffer: Buffer;
        
        // Check if it's a data URL (base64)
        if (image.url.startsWith('data:')) {
          // Extract base64 data from data URL
          const base64Data = image.url.split(',')[1];
          imageBuffer = Buffer.from(base64Data, 'base64');
          console.log(`Processing base64 image ${index + 1}`);
        } else {
          // Download the generated image from URL
          const response = await fetch(image.url);
          if (!response.ok) {
            console.error(`Failed to download image ${index + 1}:`, response.statusText);
            continue;
          }
          imageBuffer = Buffer.from(await response.arrayBuffer());
          console.log(`Downloaded image ${index + 1} from URL`);
        }
        
        // Get image metadata using Sharp
        const metadata = await sharp(imageBuffer).metadata();
        const { width, height, format } = metadata;

        // Generate thumbnail
        const thumbnailBuffer = await sharp(imageBuffer)
          .resize(300, 300, { 
            fit: 'cover', 
            position: 'center' 
          })
          .jpeg({ quality: 85 })
          .toBuffer();

        // Upload original image to Azure Blob Storage
        const mimeType = format === 'jpeg' ? 'image/jpeg' : `image/${format}`;
        const originalName = `generated_${Date.now()}_${index + 1}.${format || 'jpg'}`;
        
        const uploadResult = await azureStorage.uploadImage(
          imageBuffer,
          originalName,
          mimeType
        );

        // Upload thumbnail
        const thumbnailResult = await azureStorage.uploadThumbnail(
          thumbnailBuffer,
          uploadResult.filename
        );

        console.log(`Upload result for image ${index + 1}:`, {
          url: uploadResult.url,
          cdnUrl: uploadResult.cdnUrl,
          thumbnailUrl: thumbnailResult.cdnUrl || thumbnailResult.url,
          thumbnailFilename: thumbnailResult.filename
        });

        uploadedImages.push({
          id: `temp_${Date.now()}_${index}`, // Temporary ID, will be replaced when saved to DB
          filename: uploadResult.filename,
          originalName,
          url: uploadResult.url,
          cdnUrl: uploadResult.cdnUrl,
          thumbnailUrl: thumbnailResult.cdnUrl || thumbnailResult.url,
          mimeType,
          size: imageBuffer.length,
          width: width || 0,
          height: height || 0,
          isUploaded: false,
          isBaseImage: false,
          createdAt: new Date().toISOString(),
        });

        console.log(`Uploaded image ${index + 1} to Azure Storage`);
      } catch (uploadError) {
        console.error(`Failed to process image ${index + 1}:`, uploadError);
        // Continue with other images
      }
    }

    if (uploadedImages.length === 0) {
      return NextResponse.json(
        { error: 'Failed to upload any generated images' },
        { status: 500 }
      );
    }

    // Save images and generation to database
    let projectId = body.projectId;
    
    try {
      // Create or get project
      if (!projectId) {
        // Auto-create a project with default values
        const timestamp = new Date().toISOString().split('T')[0].replace(/-/g, '');
        const defaultProjectId = `GEN_${timestamp}_${Date.now().toString().slice(-6)}`;
        
        const project = await prisma.project.create({
          data: {
            projectId: defaultProjectId,
            name: body.projectName || `Generated Project ${new Date().toLocaleString()}`,
            description: body.projectDescription || 'Auto-generated project from image generation',
            rules: body.projectRules || [],
            inputPrompt: body.inputPrompt || body.prompt,
            outputPrompt: body.prompt,
          },
        });
        
        projectId = project.id;
        console.log('Auto-created project:', project.projectId);
      } else {
        // Verify project exists or create it
        const existingProject = await prisma.project.findUnique({
          where: { projectId },
        });
        
        if (!existingProject) {
          const project = await prisma.project.create({
            data: {
              projectId,
              name: body.projectName || `Project ${projectId}`,
              description: body.projectDescription,
              rules: body.projectRules || [],
              inputPrompt: body.inputPrompt || body.prompt,
              outputPrompt: body.prompt,
            },
          });
          projectId = project.id;
          console.log('Created new project:', projectId);
        } else {
          projectId = existingProject.id;
        }
      }

      // Create Generation record
      const generation = await prisma.generation.create({
        data: {
          projectId,
          prompt: body.prompt,
          negativePrompt: body.negativePrompt,
          model: body.model,
          aspectRatio: body.aspectRatio,
          width: body.width,
          height: body.height,
          numberOfImages: body.numberOfImages || 1,
          status: 'COMPLETED',
          requestId: result.requestId,
          completedAt: new Date(),
        },
      });

      console.log('Created generation record:', generation.id);

      // Save image references to database
      const savedImages = await Promise.all(
        uploadedImages.map(async (img) => {
          const dbImage = await prisma.image.create({
            data: {
              filename: img.filename,
              originalName: img.originalName,
              url: img.url,
              cdnUrl: img.cdnUrl,
              thumbnailUrl: img.thumbnailUrl,
              mimeType: img.mimeType,
              size: img.size,
              width: img.width || 0,
              height: img.height || 0,
              isUploaded: false, // Generated image
              isBaseImage: false,
              projectId,
            },
          });

          // Link image to generation
          await prisma.generation.update({
            where: { id: generation.id },
            data: {
              generatedImages: {
                connect: { id: dbImage.id },
              },
            },
          });

          console.log('Saved image to database:', dbImage.id);

          return {
            ...img,
            id: dbImage.id, // Replace temp ID with real database ID
          };
        })
      );

      console.log(`Successfully saved ${savedImages.length} images to database`);

      return NextResponse.json({
        success: true,
        images: savedImages,
        projectId: projectId,
        generationId: generation.id,
        generationDetails: {
          model: body.model,
          prompt: body.prompt,
          negativePrompt: body.negativePrompt,
          numberOfImages: body.numberOfImages || 1,
          aspectRatio: body.aspectRatio,
          width: body.width,
          height: body.height,
          hasBaseImages,
          requestId: result.requestId,
        },
      });
    } catch (dbError) {
      console.error('Database error:', dbError);
      // Still return the images even if DB save fails
      return NextResponse.json({
        success: true,
        images: uploadedImages,
        warning: 'Images uploaded but not saved to database',
        generationDetails: {
          model: body.model,
          prompt: body.prompt,
          negativePrompt: body.negativePrompt,
          numberOfImages: body.numberOfImages || 1,
          aspectRatio: body.aspectRatio,
          width: body.width,
          height: body.height,
          hasBaseImages,
          requestId: result.requestId,
        },
      });
    }

  } catch (error) {
    console.error('Image generation API error:', error);
    
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Internal server error',
        details: 'Failed to generate images'
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Image generation API endpoint',
    methods: ['POST'],
    requiredFields: ['model', 'prompt'],
    optionalFields: [
      'negativePrompt', 
      'numberOfImages', 
      'aspectRatio', 
      'width', 
      'height', 
      'baseImages'
    ],
    supportedModels: [
      'gemini-2.5-flash-image-preview',
      'imagen-4-ultra',
      'seedream-v4',
      'seedream-v4-edit'
    ],
  });
}