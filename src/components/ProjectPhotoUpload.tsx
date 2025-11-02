import { useState } from 'react';
import { supabase, type Employee, type Project } from '../lib/supabase';
import { Camera, X, Upload } from 'lucide-react';

type ProjectPhotoUploadProps = {
  employee: Employee;
  project: Project;
  onPhotoUploaded: () => void;
};

export function ProjectPhotoUpload({ employee, project, onPhotoUploaded }: ProjectPhotoUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB');
        return;
      }

      setSelectedFile(file);

      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  async function uploadPhoto() {
    if (!selectedFile || !preview) return;

    setUploading(true);
    try {
      const { error } = await supabase.from('project_photos').insert({
        project_id: project.id,
        employee_id: employee.id,
        photo_url: preview,
        caption: caption.trim() || null,
      });

      if (error) throw error;

      setSelectedFile(null);
      setPreview(null);
      setCaption('');
      onPhotoUploaded();
      alert('Photo uploaded successfully!');
    } catch (error) {
      console.error('Error uploading photo:', error);
      alert('Failed to upload photo');
    } finally {
      setUploading(false);
    }
  }

  function clearSelection() {
    setSelectedFile(null);
    setPreview(null);
    setCaption('');
  }

  return (
    <div className="space-y-4">
      {!preview ? (
        <div>
          <label className="block w-full cursor-pointer">
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-8 bg-neutral-800 border-2 border-dashed border-neutral-600 rounded-lg hover:border-red-600 hover:bg-neutral-750 transition-colors">
              <Camera className="w-8 h-8 text-gray-400" />
              <div className="text-center">
                <p className="text-sm font-medium text-white">Upload Photo</p>
                <p className="text-xs text-gray-400 mt-1">Click to select or take a photo</p>
                <p className="text-xs text-gray-500 mt-1">Max size: 5MB</p>
              </div>
            </div>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative">
            <img
              src={preview}
              alt="Preview"
              className="w-full h-64 object-cover rounded-lg border border-neutral-700"
            />
            <button
              onClick={clearSelection}
              className="absolute top-2 right-2 p-2 bg-neutral-900/90 text-white rounded-full hover:bg-neutral-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Caption (optional)
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Add a description..."
              className="w-full px-4 py-2 bg-neutral-800 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600"
              maxLength={200}
            />
          </div>

          <button
            onClick={uploadPhoto}
            disabled={uploading}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Uploading...' : 'Upload Photo'}
          </button>
        </div>
      )}
    </div>
  );
}
