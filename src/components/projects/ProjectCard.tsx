'use client';

import { Archive, FolderOpen, Plus, Calendar, Image } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Project } from '@/types';

interface ProjectCardProps {
  project?: Project;
  isCreateNew?: boolean;
  onArchive?: (projectId: string) => void;
  onOpen?: (projectId: string) => void;
  onCreate?: () => void;
  className?: string;
}

export function ProjectCard({
  project,
  isCreateNew = false,
  onArchive,
  onOpen,
  onCreate,
  className,
}: ProjectCardProps) {
  if (isCreateNew) {
    return (
      <div
        className={cn(
          'border-2 border-dashed border-gray-300 rounded-lg p-8 hover:border-blue-500 hover:bg-blue-50 transition-all cursor-pointer group',
          className
        )}
        onClick={onCreate}
      >
        <div className="flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center group-hover:bg-blue-500 transition-colors">
            <Plus className="w-8 h-8 text-gray-500 group-hover:text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600">
              Create New Project
            </h3>
            <p className="text-gray-500 text-sm mt-1">
              Start generating amazing images
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!project) return null;

  const imageCount = project.images?.length || 0;
  const generationCount = project.generations?.length || 0;

  return (
    <div
      className={cn(
        'bg-white rounded-lg shadow-md hover:shadow-lg transition-all border border-gray-200 overflow-hidden cursor-pointer',
        className
      )}
      onClick={() => onOpen?.(project.id)}
    >
      {/* Project Color Header */}
      <div className="h-2 bg-gradient-to-r from-blue-500 to-purple-600" />

      {/* Content */}
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 line-clamp-1">
              {project.name}
            </h3>
            <p className="text-sm text-gray-500 font-mono bg-gray-100 px-2 py-1 rounded mt-1 inline-block">
              {project.projectId}
            </p>
          </div>
        </div>

        {/* Description */}
        {project.description && (
          <p className="text-gray-600 text-sm mb-4 line-clamp-2">
            {project.description}
          </p>
        )}

        {/* Stats */}
        <div className="flex items-center space-x-4 mb-4 text-sm text-gray-500">
          <div className="flex items-center">
            <Image className="w-4 h-4 mr-1" />
            <span>{imageCount} images</span>
          </div>
          <div className="flex items-center">
            <Calendar className="w-4 h-4 mr-1" />
            <span>{new Date(project.updatedAt).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Generation Rules Preview */}
        {project.rules.length > 0 && (
          <div className="mb-4">
            <div className="text-xs text-gray-500 mb-2">Rules:</div>
            <div className="flex flex-wrap gap-1">
              {project.rules.slice(0, 3).map((rule, index) => (
                <span
                  key={index}
                  className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded"
                >
                  {rule}
                </span>
              ))}
              {project.rules.length > 3 && (
                <span className="text-xs text-gray-500">
                  +{project.rules.length - 3} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <span className={cn(
            'text-xs px-2 py-1 rounded',
            project.isArchived 
              ? 'bg-gray-100 text-gray-600'
              : 'bg-green-100 text-green-700'
          )}>
            {project.isArchived ? 'Archived' : 'Active'}
          </span>
          
          <div className="flex space-x-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onArchive?.(project.id);
              }}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors"
              title={project.isArchived ? 'Unarchive' : 'Archive'}
            >
              <Archive className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
