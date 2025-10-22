import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params;
    
    // Find project by user-defined projectId (not database id)
    const project = await prisma.project.findUnique({
      where: { projectId },
      include: {
        images: {
          where: {
            isUploaded: false, // Only generated images
          },
          orderBy: { createdAt: 'desc' },
        },
        generations: {
          include: {
            generatedImages: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ 
      project,
      images: project.images,
    });
  } catch (error) {
    console.error('Failed to fetch project images:', error);
    return NextResponse.json(
      { error: 'Failed to fetch project images' },
      { status: 500 }
    );
  }
}


