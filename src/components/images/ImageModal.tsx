'use client';

import { useState } from 'react';
import { X, Download, Copy, ExternalLink, Check } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Image as ImageType, Generation } from '@/types';

interface ImageModalProps {
  image: ImageType;
  generation?: Generation;
  isOpen: boolean;
  onClose: () => void;
  onDownload?: (image: ImageType) => void;
}

export function ImageModal({
  image,
  generation,
  isOpen,
  onClose,
  onDownload,
}: ImageModalProps) {
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  if (!isOpen) return null;

  const handleCopyPrompt = async (prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy prompt:', err);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal Content */}
      <div className="relative bg-white rounded-lg shadow-xl max-w-6xl max-h-[90vh] w-full mx-4 overflow-hidden">
        <div className="flex h-full">
          {/* Image Section */}
          <div className="flex-1 bg-gray-100 flex items-center justify-center relative">
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            )}
            
            <img
              src={image.cdnUrl || image.url}
              alt={image.originalName || image.filename}
              className={cn(
                'max-w-full max-h-full object-contain transition-opacity',
                isLoading ? 'opacity-0' : 'opacity-100'
              )}
              onLoad={() => setIsLoading(false)}
            />
            
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Info Panel */}
          <div className="w-96 bg-white border-l border-gray-200 flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Image Details
              </h2>
              <div className="flex items-center gap-2 mb-4">
                <span className={cn(
                  'text-xs px-2 py-1 rounded-full text-white font-medium',
                  image.isUploaded ? 'bg-green-500' : 'bg-blue-500'
                )}>
                  {image.isUploaded ? 'Uploaded' : 'Generated'}
                </span>
                {image.isBaseImage && (
                  <span className="text-xs px-2 py-1 rounded-full bg-purple-500 text-white font-medium">
                    Base Image
                  </span>
                )}
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Basic Info */}
              <div>
                <h3 className="font-medium text-gray-900 mb-3">Basic Information</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Filename:</span>
                    <span className="text-gray-900 font-mono text-xs">
                      {image.originalName || image.filename}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Size:</span>
                    <span className="text-gray-900">{formatFileSize(image.size)}</span>
                  </div>
                  {image.width && image.height && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Dimensions:</span>
                      <span className="text-gray-900">{image.width} × {image.height}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-gray-500">Created:</span>
                    <span className="text-gray-900">
                      {new Date(image.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Generation Details */}
              {generation && (
                <div>
                  <h3 className="font-medium text-gray-900 mb-3">Generation Details</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm text-gray-500 mb-1">Model:</label>
                      <span className="text-sm text-gray-900 bg-gray-100 px-2 py-1 rounded font-mono">
                        {generation.model}
                      </span>
                    </div>
                    
                    {generation.aspectRatio && (
                      <div>
                        <label className="block text-sm text-gray-500 mb-1">Aspect Ratio:</label>
                        <span className="text-sm text-gray-900">{generation.aspectRatio}</span>
                      </div>
                    )}
                    
                    {(generation.width || generation.height) && (
                      <div>
                        <label className="block text-sm text-gray-500 mb-1">Target Size:</label>
                        <span className="text-sm text-gray-900">
                          {generation.width} × {generation.height}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Prompt */}
              {generation?.prompt && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium text-gray-900">Prompt</h3>
                    <button
                      onClick={() => handleCopyPrompt(generation.prompt)}
                      className="flex items-center gap-1 px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded transition-colors"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3 h-3" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-700 max-h-32 overflow-y-auto">
                    {generation.prompt}
                  </div>
                </div>
              )}

              {/* Negative Prompt */}
              {generation?.negativePrompt && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium text-gray-900">Negative Prompt</h3>
                    <button
                      onClick={() => handleCopyPrompt(generation.negativePrompt!)}
                      className="flex items-center gap-1 px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded transition-colors"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3 h-3" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <div className="bg-red-50 rounded-lg p-3 text-sm text-red-700 max-h-32 overflow-y-auto">
                    {generation.negativePrompt}
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="p-6 border-t border-gray-200 flex gap-3">
              <button
                onClick={() => onDownload?.(image)}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
              <button
                onClick={() => window.open(image.cdnUrl || image.url, '_blank')}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                title="Open in new tab"
              >
                <ExternalLink className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
