'use client';

import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Image } from '@/types';

interface GeneratedImageThumbnailProps {
  image: Image;
  onClick: (image: Image) => void;
}

export function GeneratedImageThumbnail({ image, onClick }: GeneratedImageThumbnailProps) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const imageUrl = image.thumbnailUrl || image.cdnUrl || image.url;

  console.log('Thumbnail component rendering with URL:', imageUrl);

  return (
    <div className="relative group aspect-square bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
      {/* Loading state with more visible spinner */}
      {!imgLoaded && !imgError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-50 z-10">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-200 border-t-blue-600"></div>
          <p className="text-xs text-gray-500 mt-2">Loading...</p>
        </div>
      )}
      
      {/* Error state */}
      {imgError ? (
        <div 
          className="absolute inset-0 flex flex-col items-center justify-center text-xs text-gray-500 p-2 cursor-pointer hover:bg-gray-200 transition-colors bg-gray-100"
          onClick={() => onClick(image)}
        >
          <ImageIcon className="w-10 h-10 text-gray-400 mb-2" />
          <span className="text-center font-medium">Image failed to load</span>
          <span className="text-center text-gray-400 mt-1">Click to try viewing full size</span>
        </div>
      ) : (
        /* Image */
        <img
          src={imageUrl}
          alt="Generated"
          className={cn(
            "w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity",
            imgLoaded ? 'opacity-100' : 'opacity-0'
          )}
          onClick={() => onClick(image)}
          onLoad={() => {
            console.log('✅ Thumbnail loaded successfully:', imageUrl);
            setImgLoaded(true);
          }}
          onError={(e) => {
            console.error('❌ THUMBNAIL FAILED TO LOAD:');
            console.error('  thumbnailUrl:', image.thumbnailUrl || '(not set)');
            console.error('  cdnUrl:', image.cdnUrl || '(not set)');
            console.error('  url:', image.url || '(not set)');
            console.error('  -> Tried to use:', imageUrl);
            console.error('  Error event:', e);
            setImgError(true);
          }}
          loading="eager"
        />
      )}
      
      {/* Hover overlay */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all rounded-lg pointer-events-none" />
      
      {/* Debug info in dev mode (remove in production) */}
      {!imgLoaded && !imgError && (
        <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-[10px] p-1 text-center truncate">
          {imageUrl.split('/').pop()?.substring(0, 20)}...
        </div>
      )}
    </div>
  );
}

