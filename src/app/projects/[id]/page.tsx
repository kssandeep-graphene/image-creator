'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Layout } from '@/components/layout/Layout';
import { ArrowLeft, Edit, Archive, Trash2, Download, Calendar, ImageIcon } from 'lucide-react';
import { Image as ImageType } from '@/types';
import { ImageModal } from '@/components/images/ImageModal';

interface ProjectDetailsProps {
  params: Promise<{ id: string }>;
}

interface Project {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  rules: string[];
  inputPrompt?: string;
  outputPrompt?: string;
  createdAt: string;
  updatedAt: string;
  isArchived: boolean;
  images: ImageType[];
  generations: Array<{
    id: string;
    model: string;
    status: string;
    createdAt: string;
    completedAt?: string;
  }>;
}

export default function ProjectDetailPage({ params }: ProjectDetailsProps) {
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<ImageType | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);

  useEffect(() => {
    params.then(({ id }) => setProjectId(id));
  }, [params]);

  useEffect(() => {
    if (!projectId) return;

    const loadProject = async () => {
      setLoading(true);
      setError(null);
      
      try {
        console.log('Fetching project:', projectId);
        const response = await fetch(`/api/projects/${projectId}`);
        
        if (!response.ok) {
          if (response.status === 404) {
            setError('Project not found');
          } else {
            throw new Error(`Failed to fetch project: ${response.statusText}`);
          }
          return;
        }
        
        const data = await response.json();
        console.log('Fetched project:', data.project);
        setProject(data.project);
      } catch (err) {
        console.error('Error loading project:', err);
        setError(err instanceof Error ? err.message : 'Failed to load project');
      } finally {
        setLoading(false);
      }
    };

    loadProject();
  }, [projectId]);

  const handleBack = () => {
    router.push('/projects');
  };

  const handleEdit = () => {
    if (project) {
      router.push(`/projects/${project.id}/edit`);
    }
  };

  const handleArchive = async () => {
    if (!project) return;

    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isArchived: !project.isArchived }),
      });

      if (!response.ok) {
        throw new Error('Failed to archive project');
      }

      setProject(prev => prev ? { ...prev, isArchived: !prev.isArchived } : null);
    } catch (err) {
      console.error('Error archiving project:', err);
      alert('Failed to archive project');
    }
  };

  const handleDelete = async () => {
    if (!project) return;
    
    if (!confirm(`Are you sure you want to delete "${project.name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete project');
      }

      router.push('/projects');
    } catch (err) {
      console.error('Error deleting project:', err);
      alert('Failed to delete project');
    }
  };

  const handleDownloadImage = (image: ImageType) => {
    const link = document.createElement('a');
    link.href = image.cdnUrl || image.url;
    link.download = image.originalName || image.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading project...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !project) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="text-red-500 text-6xl mb-4">⚠️</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {error || 'Project not found'}
            </h2>
            <p className="text-gray-600 mb-6">
              The project you're looking for doesn't exist or has been deleted.
            </p>
            <button
              onClick={handleBack}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Back to Projects
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-8">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={handleBack}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Projects
          </button>

          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
                {project.isArchived && (
                  <span className="px-3 py-1 bg-gray-200 text-gray-700 text-sm rounded-full">
                    Archived
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 mb-2">
                Project ID: <span className="font-mono">{project.projectId}</span>
              </p>
              {project.description && (
                <p className="text-gray-600">{project.description}</p>
              )}
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleEdit}
                className="flex items-center gap-2 px-4 py-2 text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
              >
                <Edit className="w-4 h-4" />
                Edit
              </button>
              <button
                onClick={handleArchive}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Archive className="w-4 h-4" />
                {project.isArchived ? 'Unarchive' : 'Archive'}
              </button>
              <button
                onClick={handleDelete}
                className="flex items-center gap-2 px-4 py-2 text-red-600 border border-red-600 rounded-lg hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </div>
        </div>

        {/* Project Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Rules */}
          {project.rules.length > 0 && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Generation Rules</h2>
              <ul className="space-y-2">
                {project.rules.map((rule, index) => (
                  <li key={index} className="flex items-start text-sm text-gray-700">
                    <span className="text-blue-600 mr-2 font-bold">{index + 1}.</span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Prompts */}
          <div className="bg-white rounded-lg shadow p-6 lg:col-span-2">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Prompts</h2>
            {project.inputPrompt && (
              <div className="mb-4">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Input Prompt</h3>
                <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{project.inputPrompt}</p>
              </div>
            )}
            {project.outputPrompt && (
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">Final Prompt</h3>
                <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg whitespace-pre-wrap">{project.outputPrompt}</p>
              </div>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-6 text-center">
            <div className="text-3xl font-bold text-blue-600">{project.images.length}</div>
            <div className="text-sm text-gray-600 mt-1">Generated Images</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6 text-center">
            <div className="text-3xl font-bold text-green-600">{project.generations.length}</div>
            <div className="text-sm text-gray-600 mt-1">Generations</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6 text-center">
            <div className="flex items-center justify-center text-gray-600">
              <Calendar className="w-5 h-5 mr-2" />
              <span className="text-sm">
                {new Date(project.createdAt).toLocaleDateString()}
              </span>
            </div>
            <div className="text-sm text-gray-500 mt-1">Created</div>
          </div>
        </div>

        {/* Generated Images */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Generated Images</h2>
          
          {project.images.length === 0 ? (
            <div className="text-center py-12">
              <ImageIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No images generated yet</p>
              <p className="text-sm text-gray-500 mt-2">
                Create images for this project from the generation page
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {project.images.map((image) => (
                <div
                  key={image.id}
                  className="relative group aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-pointer border border-gray-200 hover:border-blue-500 transition-colors"
                  onClick={() => setSelectedImage(image)}
                >
                  <img
                    src={image.thumbnailUrl || image.url}
                    alt="Generated"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownloadImage(image);
                      }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity bg-white text-gray-900 p-2 rounded-full hover:bg-gray-100"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Image Modal */}
      {selectedImage && (
        <ImageModal
          image={selectedImage}
          isOpen={!!selectedImage}
          onClose={() => setSelectedImage(null)}
          onDownload={handleDownloadImage}
        />
      )}
    </Layout>
  );
}

