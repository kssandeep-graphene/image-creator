'use client';

import { useState, useEffect } from 'react';
import { Plus, X, Upload, Image as ImageIcon, Wand2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import { CreateProjectData, Image, IMAGE_MODELS, ImageModel } from '@/types';
import { ImageModal } from '@/components/images/ImageModal';
import { GeneratedImageThumbnail } from './GeneratedImageThumbnail';

interface ProjectFormProps {
  initialData?: Partial<CreateProjectData>;
  onSubmit: (data: CreateProjectData) => void;
  onCancel: () => void;
  className?: string;
}

export function ProjectForm({
  initialData,
  onSubmit,
  onCancel,
  className,
}: ProjectFormProps) {
  const [formData, setFormData] = useState<CreateProjectData>({
    projectId: initialData?.projectId || '',
    name: initialData?.name || '',
    description: initialData?.description || '',
    rules: initialData?.rules || [],
    inputPrompt: initialData?.inputPrompt || '',
    outputPrompt: initialData?.outputPrompt || '',
  });

  const [newRule, setNewRule] = useState('');
  const [baseImages, setBaseImages] = useState<Image[]>([]);
  const [generationSettings, setGenerationSettings] = useState({
    numberOfImages: 1,
    model: 'seedream-v4',
    aspectRatio: '1:1',
    width: 1024,
    height: 1024,
  });
  const [generatedImages, setGeneratedImages] = useState<Image[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<Image | null>(null);
  const [isLoadingImages, setIsLoadingImages] = useState(false);

  // Load previously generated images when projectId changes
  useEffect(() => {
    const loadProjectImages = async () => {
      if (!formData.projectId) {
        console.log('ProjectForm: No projectId to load images for');
        return;
      }
      
      console.log(`ProjectForm: Loading images for projectId: "${formData.projectId}"`);
      setIsLoadingImages(true);
      
      try {
        const url = `/api/projects/by-project-id/${encodeURIComponent(formData.projectId)}`;
        console.log(`ProjectForm: Fetching ${url}`);
        const response = await fetch(url);
        
        console.log(`ProjectForm: API response status: ${response.status}`);
        
        if (response.ok) {
          const data = await response.json();
          console.log('ProjectForm: API response data:', data);
          
          if (data.images && data.images.length > 0) {
            console.log(`✅ Loaded ${data.images.length} previously generated images`);
            setGeneratedImages(data.images);
          } else {
            console.log('ProjectForm: No images found for this project');
            setGeneratedImages([]);
          }
        } else if (response.status === 404) {
          // Project doesn't exist yet, that's okay
          console.log('Project not found yet, will be created on first generation');
          setGeneratedImages([]);
        } else {
          console.error('Failed to load project images:', response.status, response.statusText);
        }
      } catch (error) {
        console.error('Error loading project images:', error);
      } finally {
        setIsLoadingImages(false);
      }
    };

    loadProjectImages();
  }, [formData.projectId]);

  // Generate output prompt from input prompt and rules
  const generateOutputPrompt = () => {
    if (!formData.inputPrompt) return;
    
    let outputPrompt = formData.inputPrompt;
    
    if (formData.rules.length > 0) {
      outputPrompt += '\n\nGeneration Rules:\n';
      formData.rules.forEach((rule, index) => {
        outputPrompt += `${index + 1}. ${rule}\n`;
      });
    }
    
    setFormData(prev => ({ ...prev, outputPrompt }));
  };

  const handleAddRule = () => {
    if (newRule.trim()) {
      setFormData(prev => ({
        ...prev,
        rules: [...prev.rules, newRule.trim()]
      }));
      setNewRule('');
    }
  };

  const handleRemoveRule = (index: number) => {
    setFormData(prev => ({
      ...prev,
      rules: prev.rules.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleGenerate = async () => {
    if (!formData.outputPrompt) return;
    
    setIsGenerating(true);
    setGenerationError(null);
    
    try {
      // Prepare generation request with project information
      const generationRequest: any = {
        prompt: formData.outputPrompt,
        model: generationSettings.model,
        numberOfImages: generationSettings.numberOfImages,
        // Include project information for database persistence
        projectId: formData.projectId || undefined,
        projectName: formData.name || undefined,
        projectDescription: formData.description || undefined,
        projectRules: formData.rules.length > 0 ? formData.rules : undefined,
        inputPrompt: formData.inputPrompt || undefined,
      };
      
      // Add base images if any (as URLs)
      if (baseImages.length > 0) {
        generationRequest.baseImages = baseImages.map(img => img.url);
      }
      
      // Add aspect ratio or dimensions based on model
      const model = IMAGE_MODELS.find(m => m.id === generationSettings.model);
      if (model?.supportsCustomDimensions) {
        generationRequest.width = generationSettings.width;
        generationRequest.height = generationSettings.height;
      } else if (model?.supportedAspectRatios) {
        generationRequest.aspectRatio = generationSettings.aspectRatio;
      }
      
      console.log('Generating images with request:', generationRequest);
      
      // Call generation API
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(generationRequest),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate images');
      }
      
      const result = await response.json();
      
      console.log('Generation result:', result);
      
      // Update form with project details from server response
      if (result.projectId) {
        // Fetch the full project details to get the user-facing projectId
        try {
          const projectResponse = await fetch(`/api/projects/${result.projectId}`);
          if (projectResponse.ok) {
            const projectData = await projectResponse.json();
            console.log('Fetched project details:', projectData.project);
            
            // Update form with project details
            setFormData(prev => ({
              ...prev,
              projectId: projectData.project.projectId || prev.projectId,
              name: prev.name || projectData.project.name,
              description: prev.description || projectData.project.description,
              rules: prev.rules.length > 0 ? prev.rules : projectData.project.rules,
              inputPrompt: prev.inputPrompt || projectData.project.inputPrompt,
              outputPrompt: prev.outputPrompt || projectData.project.outputPrompt,
            }));
            
            console.log('✅ Updated form with auto-generated project details');
          }
        } catch (err) {
          console.error('Failed to fetch project details:', err);
        }
      }
      
      // Add generated images to the list
      if (result.images && result.images.length > 0) {
        // Log the image URLs for debugging
        result.images.forEach((img: any, idx: number) => {
          console.log(`Image ${idx + 1} URL:`, img.url);
          console.log(`Image ${idx + 1} CDN URL:`, img.cdnUrl);
          console.log(`Image ${idx + 1} Thumbnail URL:`, img.thumbnailUrl);
          console.log('---');
        });
        setGeneratedImages(prev => [...result.images, ...prev]);
      }
      
    } catch (error) {
      console.error('Generation error:', error);
      setGenerationError(error instanceof Error ? error.message : 'Failed to generate images');
    } finally {
      setIsGenerating(false);
    }
  };

  const selectedModel = IMAGE_MODELS.find(m => m.id === generationSettings.model);

  return (
    <>
    <form onSubmit={handleSubmit} className={cn('bg-white rounded-lg shadow-lg overflow-hidden', className)}>
      <div className="flex h-[80vh]">
        {/* Left Pane - Project Details */}
        <div className="w-1/3 border-r border-gray-200 p-6 space-y-6 overflow-y-auto">
          <h2 className="text-xl font-semibold text-gray-900">Project Details</h2>
          
          {/* Project ID */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Project ID *
            </label>
            <input
              type="text"
              value={formData.projectId}
              onChange={(e) => setFormData(prev => ({ ...prev, projectId: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
              placeholder="PROJ_2024_001"
              required
            />
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Project Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
              placeholder="Fantasy Landscape Series"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none text-gray-900"
              rows={3}
              placeholder="A collection of mystical fantasy landscapes..."
            />
          </div>

          {/* Rules */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Generation Rules
            </label>
            <div className="space-y-2">
              {formData.rules.map((rule, index) => (
                <div key={index} className="flex items-center gap-2 bg-blue-50 p-2 rounded-lg">
                  <span className="flex-1 text-sm text-blue-800">{rule}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveRule(index)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newRule}
                  onChange={(e) => setNewRule(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddRule())}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                  placeholder="Add a generation rule..."
                />
                <button
                  type="button"
                  onClick={handleAddRule}
                  className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Input Prompt */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Input Prompt
            </label>
            <textarea
              value={formData.inputPrompt}
              onChange={(e) => setFormData(prev => ({ ...prev, inputPrompt: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-y min-h-[100px] text-gray-900"
              placeholder="A breathtaking fantasy landscape..."
            />
          </div>

          {/* Final image prompt */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">
                Final image prompt
              </label>
              <button
                type="button"
                onClick={generateOutputPrompt}
                className="flex items-center gap-1 px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded hover:bg-purple-200"
              >
                <Wand2 className="w-3 h-3" />
                Generate
              </button>
            </div>
            <textarea
              value={formData.outputPrompt}
              onChange={(e) => setFormData(prev => ({ ...prev, outputPrompt: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-y min-h-[120px] text-gray-900"
              placeholder="Generated prompt with rules will appear here..."
            />
          </div>
        </div>

        {/* Middle Pane - Base Images */}
        <div className="w-1/3 border-r border-gray-200 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Base Images</h2>
            <div className="flex gap-2">
              <button
                type="button"
                className="flex items-center gap-1 px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
              >
                <Upload className="w-4 h-4" />
                Browse
              </button>
              <button
                type="button"
                className="flex items-center gap-1 px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200"
              >
                <ImageIcon className="w-4 h-4" />
                Add from library
              </button>
            </div>
          </div>

          {/* Upload Area */}
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 hover:bg-blue-50 transition-colors cursor-pointer">
            <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <div className="text-gray-600">
              <p className="font-medium">Drop images here</p>
              <p className="text-sm text-gray-500 mt-1">
                or click to browse
              </p>
            </div>
            <div className="text-xs text-gray-400 mt-2">
              Supports WebP up to 10MB
            </div>
          </div>

          {/* Uploaded Images */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-3">
              Uploaded Images ({baseImages.length})
            </h3>
            {baseImages.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <ImageIcon className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-sm">No base images uploaded</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {baseImages.map((image) => (
                  <div key={image.id} className="relative group">
                    <img
                      src={image.thumbnailUrl || image.url}
                      alt={image.originalName}
                      className="w-full aspect-square object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Pane - Generation Settings */}
        <div className="w-1/3 p-6 space-y-6 bg-gray-50">
          <h2 className="text-xl font-semibold text-gray-900">Generation</h2>
          
          {/* Number of Images */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Number of Images
            </label>
            <select
              value={generationSettings.numberOfImages}
              onChange={(e) => setGenerationSettings(prev => ({ 
                ...prev, 
                numberOfImages: parseInt(e.target.value) 
              }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              <option value={1}>1 Image</option>
              <option value={2}>2 Images</option>
              <option value={4}>4 Images</option>
              <option value={6}>6 Images</option>
              <option value={8}>8 Images</option>
            </select>
          </div>

          {/* AI Model */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              AI Model
            </label>
            <select
              value={generationSettings.model}
              onChange={(e) => setGenerationSettings(prev => ({ 
                ...prev, 
                model: e.target.value 
              }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              {IMAGE_MODELS.filter(model => 
                baseImages.length > 0 ? model.supportsImageToImage : model.supportsTextToImage
              ).map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
            {selectedModel && (
              <div className="mt-2 text-xs text-gray-600">
                <div className="flex flex-wrap gap-1">
                  {selectedModel.supportsTextToImage && (
                    <span className="bg-green-100 text-green-800 px-2 py-1 rounded">Text-to-Image</span>
                  )}
                  {selectedModel.supportsImageToImage && (
                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">Image-to-Image</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Aspect Ratio */}
          {selectedModel?.supportedAspectRatios && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Aspect Ratio
              </label>
              <div className="grid grid-cols-3 gap-2">
                {selectedModel.supportedAspectRatios.map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setGenerationSettings(prev => ({ 
                      ...prev, 
                      aspectRatio: ratio 
                    }))}
                    className={cn(
                      'px-3 py-2 text-sm border rounded-lg transition-colors',
                      generationSettings.aspectRatio === ratio
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                    )}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Custom Dimensions */}
          {selectedModel?.supportsCustomDimensions && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Custom Dimensions
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Width</label>
                  <input
                    type="number"
                    value={generationSettings.width}
                    onChange={(e) => setGenerationSettings(prev => ({ 
                      ...prev, 
                      width: parseInt(e.target.value) || 1024
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                    min={256}
                    max={selectedModel.maxWidth || 2048}
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Height</label>
                  <input
                    type="number"
                    value={generationSettings.height}
                    onChange={(e) => setGenerationSettings(prev => ({ 
                      ...prev, 
                      height: parseInt(e.target.value) || 1024
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                    min={256}
                    max={selectedModel.maxHeight || 2048}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Generate Button */}
          <button
            type="button"
            onClick={handleGenerate}
            disabled={!formData.outputPrompt || isGenerating}
            className={cn(
              "w-full py-3 rounded-lg transition-colors font-medium",
              formData.outputPrompt && !isGenerating
                ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700"
                : "bg-gray-300 text-gray-500 cursor-not-allowed"
            )}
          >
            {isGenerating ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Generating...
              </span>
            ) : (
              'Generate Images'
            )}
          </button>
          
          {/* Error Display */}
          {generationError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{generationError}</p>
            </div>
          )}

          {/* Generated Images Thumbnails */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-3">
              Generated Images ({generatedImages.length})
            </h3>
            {generatedImages.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <ImageIcon className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-sm">Generated images will appear here</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto p-1">
                {generatedImages.map((image) => (
                  <GeneratedImageThumbnail
                    key={image.id}
                    image={image}
                    onClick={setSelectedImage}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 bg-gray-100 border-t border-gray-200 flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Save Project
        </button>
      </div>
    </form>

    {/* Image Modal */}
    {selectedImage && (
      <ImageModal
        image={selectedImage}
        isOpen={!!selectedImage}
        onClose={() => setSelectedImage(null)}
        onDownload={(image) => {
          // Download the image
          const link = document.createElement('a');
          link.href = image.cdnUrl || image.url;
          link.download = image.originalName || image.filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }}
      />
    )}
    </>
  );
}
