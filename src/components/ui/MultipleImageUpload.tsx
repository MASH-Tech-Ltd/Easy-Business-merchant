import React, { useRef, useState } from 'react';
import { ImagePlus, Star, RefreshCw, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { getOptimizedImageUrl } from '@/utils/imageOptimizer';
import { compressImageToWebp } from '@/utils/imageCompressor';

interface MultipleImageUploadProps {
  label?: string;
  error?: string;
  files: File[];
  previewUrls: string[];
  onChange: (files: File[], urls: string[]) => void;
  maxFiles?: number;
  columns?: string;
  recommendedRatio?: string;
}

export function MultipleImageUpload({
  label,
  error,
  files,
  previewUrls,
  onChange,
  maxFiles = 4,
  columns,
  recommendedRatio,
}: MultipleImageUploadProps) {
  const addFileInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);
  const [replacingIndex, setReplacingIndex] = useState<number | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const getGridColsClass = () => {
    if (columns) return columns;
    if (maxFiles <= 3) return 'grid-cols-2 sm:grid-cols-3';
    if (maxFiles <= 4) return 'grid-cols-2 sm:grid-cols-4';
    return 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5';
  };

  // Helper to reconstruct array of { url, file }
  const getItems = () => {
    let fileIdx = 0;
    return previewUrls.map((url) => {
      if (url.startsWith('blob:')) {
        const file = files[fileIdx] || null;
        fileIdx++;
        return { url, file };
      }
      return { url, file: null };
    });
  };

  const emitChange = (items: Array<{ url: string; file: File | null }>) => {
    const newUrls = items.map((item) => item.url);
    const newFiles = items.map((item) => item.file).filter((f): f is File => f !== null);
    onChange(newFiles, newUrls);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files) {
      handleAddFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleAddFiles = async (newFiles: File[]) => {
    if (previewUrls.length + newFiles.length > maxFiles) {
      toast.error(`You can only upload a maximum of ${maxFiles} images.`);
      return;
    }

    const validFiles = newFiles.filter((file) => {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not a valid image file.`);
        return false;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name} exceeds the 10MB limit.`);
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    const compressedFiles = await Promise.all(
      validFiles.map((file) => compressImageToWebp(file)),
    );

    const currentItems = getItems();
    const newItems = compressedFiles.map((file) => ({
      url: URL.createObjectURL(file),
      file,
    }));

    emitChange([...currentItems, ...newItems]);
    if (addFileInputRef.current) addFileInputRef.current.value = '';
  };

  const handleRemove = (index: number) => {
    const currentItems = getItems();
    const updatedItems = currentItems.filter((_, idx) => idx !== index);
    emitChange(updatedItems);
    toast.success('Image removed');
  };

  const handleMakeMain = (index: number) => {
    if (index === 0) return;
    const currentItems = getItems();
    const targetItem = currentItems[index];
    const remainingItems = currentItems.filter((_, idx) => idx !== index);
    const updatedItems = [targetItem, ...remainingItems];
    emitChange(updatedItems);
    toast.success('Set as main image');
  };

  const triggerReplace = (index: number) => {
    setReplacingIndex(index);
    if (replaceFileInputRef.current) {
      replaceFileInputRef.current.value = '';
      replaceFileInputRef.current.click();
    }
  };

  const handleReplaceFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || replacingIndex === null) return;
    const file = e.target.files[0];

    if (!file.type.startsWith('image/')) {
      toast.error('Selected file is not an image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image size must be less than 10MB.');
      return;
    }

    const compressed = await compressImageToWebp(file);
    const currentItems = getItems();
    if (replacingIndex >= 0 && replacingIndex < currentItems.length) {
      currentItems[replacingIndex] = {
        url: URL.createObjectURL(compressed),
        file: compressed,
      };
      emitChange(currentItems);
      toast.success('Image updated');
    }
    setReplacingIndex(null);
  };

  return (
    <div className="w-full">
      {label && (
        <label className="block text-xs font-semibold text-gray-700 mb-1.5 uppercase tracking-wide flex justify-between items-center">
          <span>{label}</span>
          <span className="text-gray-400 font-normal normal-case">
            {previewUrls.length} / {maxFiles}
          </span>
        </label>
      )}

      {/* Hidden file input for replacement */}
      <input
        ref={replaceFileInputRef}
        type="file"
        className="hidden"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleReplaceFileChange}
      />

      <div className={`grid ${getGridColsClass()} gap-3 mb-3`}>
        {previewUrls.map((url, index) => (
          <div
            key={`${url}-${index}`}
            className={`relative aspect-square rounded-xl border-2 overflow-hidden group bg-gray-900 shadow-sm transition-all duration-300 ${
              index === 0 ? 'border-slate-500 ring-2 ring-slate-100' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <img src={getOptimizedImageUrl(url, 300)} alt={`Banner ${index + 1}`} loading="lazy" decoding="async" className="w-full h-full object-cover" />

            {/* Main Badge */}
            {index === 0 ? (
              <div className="absolute top-1.5 left-1.5 z-10 bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-md">
                <Star className="w-2.5 h-2.5 fill-current" />
                Main
              </div>
            ) : (
              <div className="absolute top-1.5 left-1.5 z-10 bg-black/60 backdrop-blur-md text-white/90 text-[9px] font-semibold px-1.5 py-0.5 rounded-md">
                Slide {index + 1}
              </div>
            )}

            {/* Hover Action Overlay */}
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all duration-200 flex flex-col justify-between p-2 z-20">
              {/* Top actions (delete lives in the always-visible X button) */}
              <div className="flex justify-end" />

              {/* Bottom actions */}
              <div className="flex items-center gap-1 justify-center flex-wrap">
                {index !== 0 && (
                  <button
                    type="button"
                    title="Make this the main image"
                    onClick={() => handleMakeMain(index)}
                    className="bg-white/95 hover:bg-white text-gray-900 text-[10px] font-bold px-2 py-1 rounded-lg transition-all hover:scale-105 shadow-md flex items-center gap-0.5"
                  >
                    <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                    Main
                  </button>
                )}
                <button
                  type="button"
                  title="Replace / Update this image"
                  onClick={() => triggerReplace(index)}
                  className="bg-white/95 hover:bg-white text-gray-900 text-[10px] font-bold px-2 py-1 rounded-lg transition-all hover:scale-105 shadow-md flex items-center gap-0.5"
                >
                  <RefreshCw className="w-3 h-3 text-slate-600" />
                  Replace
                </button>
              </div>
            </div>

            {/* Always-visible remove (cross) button — works on touch devices too */}
            <button
              type="button"
              title="Remove image"
              aria-label={`Remove image ${index + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                handleRemove(index);
              }}
              className="absolute top-1.5 right-1.5 z-30 w-6 h-6 rounded-full bg-black/70 hover:bg-red-600 text-white flex items-center justify-center shadow-md backdrop-blur-sm transition-all hover:scale-110"
            >
              <X className="w-3.5 h-3.5" strokeWidth={3} />
            </button>

            {/* Always-visible change button (hidden while hover overlay is open) */}
            <button
              type="button"
              title="Change image"
              aria-label={`Change image ${index + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                triggerReplace(index);
              }}
              className="absolute bottom-1.5 right-1.5 z-30 w-6 h-6 rounded-full bg-white/90 hover:bg-white text-slate-600 flex items-center justify-center shadow-md transition-all hover:scale-110 group-hover:opacity-0 group-hover:pointer-events-none"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {/* Add Image Slot */}
        {previewUrls.length < maxFiles && (
          <div
            className={`relative aspect-square border-2 border-dashed rounded-xl flex flex-col items-center justify-center text-center cursor-pointer p-2 transition-all duration-200 ${
              dragActive
                ? 'border-blue-600 bg-slate-50/50 scale-[0.99]'
                : error && previewUrls.length === 0
                ? 'border-red-300 bg-red-50/30'
                : 'border-gray-200 bg-gray-50/60 hover:bg-gray-100/80 hover:border-gray-300 hover:shadow-sm'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => addFileInputRef.current?.click()}
          >
            <input
              ref={addFileInputRef}
              type="file"
              className="hidden"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              onChange={(e) => {
                if (e.target.files) {
                  handleAddFiles(Array.from(e.target.files));
                }
              }}
            />
            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-white rounded-xl shadow-sm border border-gray-100 flex items-center justify-center text-blue-600 mb-1 group-hover:scale-110 transition-transform">
              <ImagePlus className="w-4 h-4" />
            </div>
            <p className="text-xs font-bold text-gray-800 px-1 truncate w-full">Add Image</p>
            <p className="text-[10px] text-gray-400 mt-0.5 truncate w-full">JPG, PNG, WebP</p>
            {recommendedRatio && (
              <span className="mt-1 inline-block text-[10px] font-semibold text-blue-600 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100 max-w-[95%] truncate">
                {recommendedRatio}
              </span>
            )}
          </div>
        )}
      </div>

      {previewUrls.length === 0 && !error && (
        <p className="text-xs text-gray-500">
          সর্বোচ্চ {maxFiles}টি ছবি আপলোড করতে পারবেন। &ldquo;Main&rdquo; চিহ্নিত ছবিটি ওয়েবসাইটে মূল কাভার ছবি হিসেবে প্রদর্শিত হবে।
        </p>
      )}

      {error && (
        <p className="mt-2 text-xs font-semibold text-red-600 flex items-center gap-1.5 bg-red-50/80 p-2 rounded-lg border border-red-200">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
