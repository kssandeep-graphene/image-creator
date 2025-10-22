import { NextRequest, NextResponse } from 'next/server';
import { azureStorage } from '@/lib/azure-storage';
import { prisma } from '@/lib/prisma';
import sharp from 'sharp';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];
    const projectId = formData.get('projectId') as string;
    const isBaseImage = formData.get('isBaseImage') === 'true';

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'No files provided' },
        { status: 400 }
      );
    }

    // Validate project exists if projectId is provided
    if (projectId) {
      const project = await prisma.project.findUnique({
        where: { id: projectId },
      });

      if (!project) {
        return NextResponse.json(
          { error: 'Project not found' },
          { status: 404 }
        );
      }
    }

    const maxFileSize = parseInt(process.env.MAX_IMAGE_SIZE || '10485760'); // 10MB
    const uploadedImages = [];

    for (const file of files) {
      try {
        // Validate file size
        if (file.size > maxFileSize) {
          console.warn(`File ${file.name} exceeds maximum size limit`);
          continue;
        }

        // Validate file type
        if (!file.type.startsWith('image/')) {
          console.warn(`File ${file.name} is not an image`);
          continue;
        }

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(new Uint8Array(arrayBuffer)) as Buffer;
        
        // Get image metadata
        const metadata = await sharp(buffer).metadata();
        const { width, height, format } = metadata;

        // Generate optimized image if needed
        let processedBuffer = buffer;
        if (format !== 'jpeg' && format !== 'png' && format !== 'webp') {
          processedBuffer = await sharp(buffer)
            .jpeg({ quality: 90 })
            .toBuffer();
        }

        // Generate thumbnail
        const thumbnailBuffer = await sharp(processedBuffer)
          .resize(
            parseInt(process.env.THUMBNAIL_WIDTH || '300'),
            parseInt(process.env.THUMBNAIL_HEIGHT || '300'),
            { 
              fit: 'cover', 
              position: 'center' 
            }
          )
          .jpeg({ quality: 85 })
          .toBuffer();

        // Upload to Azure Blob Storage
        const uploadResult = await azureStorage.uploadImage(
          processedBuffer,
          file.name,
          file.type,
          projectId
        );

        // Upload thumbnail
        const thumbnailResult = await azureStorage.uploadThumbnail(
          thumbnailBuffer,
          uploadResult.filename
        );

        // Save to database
        const image = await prisma.image.create({
          data: {
            filename: uploadResult.filename,
            originalName: file.name,
            url: uploadResult.url,
            thumbnailUrl: thumbnailResult.cdnUrl || thumbnailResult.url,
            cdnUrl: uploadResult.cdnUrl,
            mimeType: file.type,
            size: processedBuffer.length,
            width: width || 0,
            height: height || 0,
            isUploaded: true,
            isBaseImage,
            projectId: projectId || null,
          },
        });

        uploadedImages.push(image);
        console.log(`Successfully uploaded: ${file.name}`);

      } catch (fileError) {
        console.error(`Failed to upload ${file.name}:`, fileError);
        // Continue with other files
      }
    }

    if (uploadedImages.length === 0) {
      return NextResponse.json(
        { error: 'No files were successfully uploaded' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      uploadedCount: uploadedImages.length,
      images: uploadedImages,
    });

  } catch (error) {
    console.error('Upload API error:', error);
    return NextResponse.json(
      { error: 'Failed to upload files' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'File upload API endpoint',
    methods: ['POST'],
    supportedFormats: ['JPEG', 'PNG', 'WebP'],
    maxFileSize: process.env.MAX_IMAGE_SIZE || '10MB',
    requiredFields: ['files'],
    optionalFields: ['projectId', 'isBaseImage'],
  });
}
