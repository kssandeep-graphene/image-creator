'use client';

import { useState, useEffect } from 'react';
import { Search, Filter, Grid, List } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { ImageThumbnail } from '@/components/images/ImageThumbnail';
import { ImageModal } from '@/components/images/ImageModal';
import { Image, Generation } from '@/types';
import { cn } from '@/utils/cn';

export default function RepositoryPage() {
  const [images, setImages] = useState<Image[]>([]);
  const [filteredImages, setFilteredImages] = useState<Image[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'generated' | 'uploaded'>('all');
  const [selectedProject, setSelectedProject] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedImage, setSelectedImage] = useState<Image | null>(null);
  const [selectedGeneration, setSelectedGeneration] = useState<Generation | undefined>(undefined);

  useEffect(() => {
    // Simulate loading images - this will be replaced with actual API call
    const loadImages = async () => {
      setLoading(true);
      // Mock data for now
      const mockImages: Image[] = [
        {
          id: '1',
          filename: 'landscape_001.jpg',
          originalName: 'Mystical Forest',
          url: 'https://picsum.photos/800/600?random=1',
          thumbnailUrl: 'https://picsum.photos/300/300?random=1',
          cdnUrl: 'https://picsum.photos/800/600?random=1',
          mimeType: 'image/jpeg',
          size: 1024000,
          width: 800,
          height: 600,
          isUploaded: false,
          isBaseImage: false,
          createdAt: new Date('2024-01-20'),
          projectId: '1',
        },
        {
          id: '2',
          filename: 'portrait_001.jpg',
          originalName: 'Studio Portrait',
          url: 'https://picsum.photos/600/800?random=2',
          thumbnailUrl: 'https://picsum.photos/300/300?random=2',
          cdnUrl: 'https://picsum.photos/600/800?random=2',
          mimeType: 'image/jpeg',
          size: 856000,
          width: 600,
          height: 800,
          isUploaded: false,
          isBaseImage: false,
          createdAt: new Date('2024-01-18'),
          projectId: '2',
        },
        {
          id: '3',
          filename: 'reference_base.jpg',
          originalName: 'Base Reference Image',
          url: 'https://picsum.photos/1024/768?random=3',
          thumbnailUrl: 'https://picsum.photos/300/300?random=3',
          cdnUrl: 'https://picsum.photos/1024/768?random=3',
          mimeType: 'image/jpeg',
          size: 1200000,
          width: 1024,
          height: 768,
          isUploaded: true,
          isBaseImage: true,
          createdAt: new Date('2024-01-15'),
          projectId: '1',
        },
      ];

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      setImages(mockImages);
      setLoading(false);
    };

    loadImages();
  }, []);

  useEffect(() => {
    let filtered = images;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(image =>
        image.originalName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        image.filename.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by type
    if (filterType !== 'all') {
      filtered = filtered.filter(image =>
        filterType === 'generated' ? !image.isUploaded : image.isUploaded
      );
    }

    // Filter by project
    if (selectedProject !== 'all') {
      filtered = filtered.filter(image => image.projectId === selectedProject);
    }

    setFilteredImages(filtered);
  }, [images, searchTerm, filterType, selectedProject]);

  const handleImageView = (image: Image) => {
    setSelectedImage(image);
    // In a real app, we'd fetch the generation data associated with this image
    setSelectedGeneration(undefined);
  };

  const handleImageDownload = async (image: Image) => {
    try {
      const response = await fetch(image.cdnUrl || image.url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = image.originalName || image.filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to download image:', error);
    }
  };

  const handleImageDelete = async (imageId: string) => {
    // This will be replaced with actual API call
    setImages(prev => prev.filter(image => image.id !== imageId));
  };

  const stats = {
    total: images.length,
    generated: images.filter(img => !img.isUploaded).length,
    uploaded: images.filter(img => img.isUploaded).length,
    storage: images.reduce((acc, img) => acc + img.size, 0),
  };

  const formatStorageSize = (bytes: number) => {
    if (bytes === 0) return '0 MB';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading image repository...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Image Repository</h1>
            <p className="text-gray-600 mt-1">Manage your generated and uploaded images</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
            <div className="text-sm text-gray-600">Total Images</div>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="text-2xl font-bold text-green-600">{stats.generated}</div>
            <div className="text-sm text-gray-600">Generated</div>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="text-2xl font-bold text-purple-600">{stats.uploaded}</div>
            <div className="text-sm text-gray-600">Uploaded</div>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="text-2xl font-bold text-gray-600">{formatStorageSize(stats.storage)}</div>
            <div className="text-sm text-gray-600">Storage Used</div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search images..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
              />
            </div>

            {/* Filters */}
            <div className="flex items-center gap-4">
              {/* Type Filter */}
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-500" />
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as 'all' | 'generated' | 'uploaded')}
                  className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                >
                  <option value="all">All Types</option>
                  <option value="generated">Generated</option>
                  <option value="uploaded">Uploaded</option>
                </select>
              </div>

              {/* Project Filter */}
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
              >
                <option value="all">All Projects</option>
                <option value="1">Fantasy Landscapes</option>
                <option value="2">Portrait Studio</option>
              </select>

              {/* View Mode Toggle */}
              <div className="flex border border-gray-300 rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode('grid')}
                  className={cn(
                    'p-2 transition-colors',
                    viewMode === 'grid'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-50'
                  )}
                >
                  <Grid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={cn(
                    'p-2 transition-colors',
                    viewMode === 'list'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-50'
                  )}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Images Grid */}
        {filteredImages.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-500 text-lg mb-2">No images found</div>
            <div className="text-gray-400">
              {searchTerm || filterType !== 'all' || selectedProject !== 'all'
                ? 'Try adjusting your search terms or filters'
                : 'Upload or generate some images to get started'}
            </div>
          </div>
        ) : (
          <div className={cn(
            viewMode === 'grid'
              ? 'grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4'
              : 'space-y-4'
          )}>
            {filteredImages.map((image) => (
              <ImageThumbnail
                key={image.id}
                image={image}
                onView={handleImageView}
                onDownload={handleImageDownload}
                onDelete={handleImageDelete}
                className={viewMode === 'list' ? 'flex items-center p-4 bg-white rounded-lg border border-gray-200' : ''}
              />
            ))}
          </div>
        )}

        {/* Image Modal */}
        {selectedImage && (
          <ImageModal
            image={selectedImage}
            generation={selectedGeneration}
            isOpen={!!selectedImage}
            onClose={() => {
              setSelectedImage(null);
              setSelectedGeneration(undefined);
            }}
            onDownload={handleImageDownload}
          />
        )}
      </div>
    </Layout>
  );
}
