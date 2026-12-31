import { useState, useRef, useEffect } from 'react';
import { useEditMode } from '../contexts/EditModeContext';
import { CreditCard as Edit2, Save, X, Upload } from 'lucide-react';
import { uploadToCloudinary } from '../lib/cloudinary';

interface EditableElementProps {
  id: string;
  type: 'text' | 'textarea' | 'image' | 'heading';
  value: string;
  onSave: (value: string) => Promise<void>;
  children: React.ReactNode;
  className?: string;
  placeholder?: string;
}

export default function EditableElement({
  id,
  type,
  value,
  onSave,
  children,
  className = '',
  placeholder = 'Click to edit'
}: EditableElementProps) {
  const { isEditMode, editingElement, setEditingElement } = useEditMode();
  const [editValue, setEditValue] = useState(value);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isEditing = isEditMode && editingElement === id;

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  useEffect(() => {
    setEditValue(value);
  }, [value]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(editValue);
      setEditingElement(null);
    } catch (error) {
      console.error('Error saving:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditValue(value);
    setEditingElement(null);
  };

  const handleImageUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    setUploading(true);

    try {
      const url = await uploadToCloudinary(file, 'toy-store/content');
      if (!url) throw new Error('Upload returned no URL');

      setEditValue(url);
      await onSave(url);
      setEditingElement(null);
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Error uploading image');
    } finally {
      setUploading(false);
    }
  };

  if (!isEditMode) {
    return <>{children}</>;
  }

  if (isEditing) {
    return (
      <div className="relative">
        {type === 'image' ? (
          <div className="space-y-2">
            <div className="relative group">
              <img
                src={editValue || 'https://via.placeholder.com/400x200?text=No+Image'}
                alt="Editable"
                className={`${className} border-4 border-blue-500`}
              />
              <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 flex items-center space-x-2"
                >
                  <Upload className="w-5 h-5" />
                  <span>{uploading ? 'Uploading...' : 'Upload New Image'}</span>
                </button>
              </div>
            </div>
            <input
              type="text"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              placeholder="Or paste image URL"
              className="w-full px-4 py-2 border-2 border-blue-500 rounded-lg"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImageUpload(file);
              }}
              className="hidden"
            />
            <div className="flex space-x-2">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save'}</span>
              </button>
              <button
                onClick={handleCancel}
                className="flex items-center justify-center px-4 py-2 bg-gray-500 text-white rounded-lg font-semibold hover:bg-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : type === 'textarea' ? (
          <div className="space-y-2">
            <textarea
              ref={inputRef as React.RefObject<HTMLTextAreaElement>}
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              rows={4}
              className="w-full px-4 py-2 border-2 border-blue-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder={placeholder}
            />
            <div className="flex space-x-2">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save'}</span>
              </button>
              <button
                onClick={handleCancel}
                className="flex items-center justify-center px-4 py-2 bg-gray-500 text-white rounded-lg font-semibold hover:bg-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <input
              ref={inputRef as React.RefObject<HTMLInputElement>}
              type="text"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              className="w-full px-4 py-2 border-2 border-blue-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder={placeholder}
            />
            <div className="flex space-x-2">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save'}</span>
              </button>
              <button
                onClick={handleCancel}
                className="flex items-center justify-center px-4 py-2 bg-gray-500 text-white rounded-lg font-semibold hover:bg-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      onClick={() => setEditingElement(id)}
      className={`relative group cursor-pointer ${isEditMode ? 'hover:ring-2 hover:ring-blue-500 hover:ring-offset-2' : ''}`}
    >
      {children}
      {isEditMode && (
        <div className="absolute top-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="bg-blue-600 text-white px-2 py-1 rounded-bl text-xs flex items-center space-x-1">
            <Edit2 className="w-3 h-3" />
            <span>Click to edit</span>
          </div>
        </div>
      )}
    </div>
  );
}
