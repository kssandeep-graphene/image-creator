'use client';

import { useState } from 'react';
import { Eye, Download, Copy, Trash2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Image as ImageType } from '@/types';

interface ImageThumbnailProps {
  image: ImageType;
  onView?: (image: ImageType) => void;
  onDownload?: (image: ImageType) => void;
  onDelete?: (imageId: string) => void;
  showActions?: boolean;
  className?: string;
}

export function ImageThumbnail({
  image,
  onView,
  onDownload,
  onDelete,
  showActions = true,
  className,
}: ImageThumbnailProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const handleImageLoad = () => {
    setIsLoading(false);
  };

  const handleImageError = () => {
    setIsLoading(false);
    setError(true);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className={cn('group relative bg-white rounded-lg overflow-hidden border border-gray-200 hover:shadow-lg transition-all', className)}>
      {/* Image Container */}
      <div className="relative aspect-square bg-gray-100">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        )}
        
        {error ? (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
            <div className="text-gray-400 text-sm text-center p-4">
              <div className="mb-2">Failed to load image</div>
              <div className="text-xs">{image.filename}</div>
            </div>
          </div>
        ) : (
          <img
            src={image.thumbnailUrl || image.cdnUrl || image.url}
            alt={image.originalName || image.filename}
            className={cn(
              'w-full h-full object-cover transition-opacity',
              isLoading ? 'opacity-0' : 'opacity-100'
            )}
            onLoad={handleImageLoad}
            onError={handleImageError}
          />
        )}

        {/* Overlay Actions */}
        {showActions && (
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all flex items-center justify-center">
            <div className="opacity-0 group-hover:opacity-100 transition-all flex items-center space-x-2">
              <button
                onClick={() => onView?.(image)}
                className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors shadow-lg"
                title="View Image"
              >
                <Eye className="w-4 h-4 text-gray-700" />
              </button>
              <button
                onClick={() => onDownload?.(image)}
                className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors shadow-lg"
                title="Download"
              >
                <Download className="w-4 h-4 text-gray-700" />
              </button>
              {onDelete && (
                <button
                  onClick={() => onDelete(image.id)}
                  className="p-2 bg-white rounded-full hover:bg-red-50 transition-colors shadow-lg"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4 text-red-600" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Image Type Badge */}
        <div className="absolute top-2 left-2">
          <span className={cn(
            'text-xs px-2 py-1 rounded-full text-white font-medium',
            image.isUploaded ? 'bg-green-500' : 'bg-blue-500'
          )}>
            {image.isUploaded ? 'Uploaded' : 'Generated'}
          </span>
        </div>

        {/* Base Image Badge */}
        {image.isBaseImage && (
          <div className="absolute top-2 right-2">
            <span className="text-xs px-2 py-1 rounded-full bg-purple-500 text-white font-medium">
              Base
            </span>
          </div>
        )}
      </div>

      {/* Image Info */}
      <div className="p-3">
        <div className="text-sm font-medium text-gray-900 truncate mb-1">
          {image.originalName || image.filename}
        </div>
        
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>{formatFileSize(image.size)}</span>
          {image.width && image.height && (
            <span>{image.width} × {image.height}</span>
          )}
        </div>
        
        <div className="text-xs text-gray-400 mt-1">
          {new Date(image.createdAt).toLocaleDateString()}
        </div>
      </div>
    </div>
  );
}
