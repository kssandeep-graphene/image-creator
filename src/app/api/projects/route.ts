import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { CreateProjectData } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeArchived = searchParams.get('includeArchived') === 'true';

    const projects = await prisma.project.findMany({
      where: includeArchived ? {} : { isArchived: false },
      include: {
        images: {
          select: {
            id: true,
            filename: true,
            url: true,
            thumbnailUrl: true,
            isUploaded: true,
            isBaseImage: true,
            createdAt: true,
          },
        },
        generations: {
          select: {
            id: true,
            model: true,
            status: true,
            createdAt: true,
            completedAt: true,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    return NextResponse.json({ projects });
  } catch (error) {
    console.error('Failed to fetch projects:', error);
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const data: CreateProjectData = await request.json();

    // Validate required fields
    if (!data.projectId || !data.name) {
      return NextResponse.json(
        { error: 'Project ID and name are required' },
        { status: 400 }
      );
    }

    // Check if project ID already exists
    const existingProject = await prisma.project.findUnique({
      where: { projectId: data.projectId },
    });

    if (existingProject) {
      return NextResponse.json(
        { error: 'Project ID already exists' },
        { status: 409 }
      );
    }

    // Create the project
    const project = await prisma.project.create({
      data: {
        projectId: data.projectId,
        name: data.name,
        description: data.description || null,
        rules: data.rules || [],
        inputPrompt: data.inputPrompt || null,
        outputPrompt: data.outputPrompt || null,
      },
      include: {
        images: true,
        generations: true,
      },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    console.error('Failed to create project:', error);
    return NextResponse.json(
      { error: 'Failed to create project' },
      { status: 500 }
    );
  }
}
