import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const type = searchParams.get('type'); // 'uploaded' | 'generated' | 'all'
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    const where: any = {};
    
    if (projectId && projectId !== 'all') {
      where.projectId = projectId;
    }
    
    if (type === 'uploaded') {
      where.isUploaded = true;
    } else if (type === 'generated') {
      where.isUploaded = false;
    }

    const [images, total] = await Promise.all([
      prisma.image.findMany({
        where,
        include: {
          project: {
            select: {
              id: true,
              name: true,
              projectId: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: limit,
        skip: offset,
      }),
      prisma.image.count({ where }),
    ]);

    return NextResponse.json({
      images,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    });
  } catch (error) {
    console.error('Failed to fetch images:', error);
    return NextResponse.json(
      { error: 'Failed to fetch images' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    // Validate required fields
    if (!data.filename || !data.url || !data.mimeType || !data.size) {
      return NextResponse.json(
        { error: 'Missing required image fields' },
        { status: 400 }
      );
    }

    const image = await prisma.image.create({
      data: {
        filename: data.filename,
        originalName: data.originalName,
        url: data.url,
        thumbnailUrl: data.thumbnailUrl,
        cdnUrl: data.cdnUrl,
        mimeType: data.mimeType,
        size: data.size,
        width: data.width,
        height: data.height,
        isUploaded: data.isUploaded || false,
        isBaseImage: data.isBaseImage || false,
        projectId: data.projectId,
      },
    });

    return NextResponse.json({ image }, { status: 201 });
  } catch (error) {
    console.error('Failed to create image record:', error);
    return NextResponse.json(
      { error: 'Failed to create image record' },
      { status: 500 }
    );
  }
}
