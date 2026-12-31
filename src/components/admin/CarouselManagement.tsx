import { useState, useEffect } from 'react';
import { Plus, CreditCard as Edit2, Trash2, Eye, EyeOff, Upload, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { uploadToCloudinary } from '../../lib/cloudinary';

interface CarouselSlide {
  id: string;
  title: string;
  subtitle: string;
  image_url: string;
  bg_color_from: string;
  bg_color_to: string;
  button_text: string;
  button_link: string | null;
  display_order: number;
  is_active: boolean;
}

interface CarouselFormData {
  title: string;
  subtitle: string;
  image_url: string;
  bg_color_from: string;
  bg_color_to: string;
  button_text: string;
  button_link: string;
  display_order: number;
  is_active: boolean;
}

export default function CarouselManagement() {
  const [slides, setSlides] = useState<CarouselSlide[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState<CarouselSlide | null>(null);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState<CarouselFormData>({
    title: '',
    subtitle: '',
    image_url: '',
    bg_color_from: '#1a4d7a',
    bg_color_to: '#2c5f8d',
    button_text: 'Shop Now',
    button_link: '',
    display_order: 0,
    is_active: true,
  });

  useEffect(() => {
    loadSlides();
  }, []);

  async function loadSlides() {
    const { data } = await supabase
      .from('carousel_slides')
      .select('*')
      .order('display_order');

    if (data) {
      setSlides(data);
    }
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const url = await uploadToCloudinary(file, 'toy-store/carousel');
    setUploading(false);

    if (!url) {
      alert('Error uploading image');
      return;
    }

    setFormData({ ...formData, image_url: url });
  }

  function openForm(slide?: CarouselSlide) {
    if (slide) {
      setEditingSlide(slide);
      setFormData({
        title: slide.title,
        subtitle: slide.subtitle,
        image_url: slide.image_url,
        bg_color_from: slide.bg_color_from,
        bg_color_to: slide.bg_color_to,
        button_text: slide.button_text,
        button_link: slide.button_link || '',
        display_order: slide.display_order,
        is_active: slide.is_active,
      });
    } else {
      setEditingSlide(null);
      setFormData({
        title: '',
        subtitle: '',
        image_url: '',
        bg_color_from: '#1a4d7a',
        bg_color_to: '#2c5f8d',
        button_text: 'Shop Now',
        button_link: '',
        display_order: slides.length + 1,
        is_active: true,
      });
    }
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingSlide(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (editingSlide) {
      const { error } = await supabase
        .from('carousel_slides')
        .update(formData)
        .eq('id', editingSlide.id);

      if (error) {
        alert('Error updating slide');
        return;
      }
    } else {
      const { error } = await supabase
        .from('carousel_slides')
        .insert([formData]);

      if (error) {
        alert('Error creating slide');
        return;
      }
    }

    closeForm();
    loadSlides();
  }

  async function deleteSlide(id: string) {
    if (!confirm('Are you sure you want to delete this slide?')) return;

    const { error } = await supabase
      .from('carousel_slides')
      .delete()
      .eq('id', id);

    if (error) {
      alert('Error deleting slide');
      return;
    }

    loadSlides();
  }

  async function toggleActive(slide: CarouselSlide) {
    const { error } = await supabase
      .from('carousel_slides')
      .update({ is_active: !slide.is_active })
      .eq('id', slide.id);

    if (error) {
      alert('Error updating slide');
      return;
    }

    loadSlides();
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Carousel Management</h2>
        <button
          onClick={() => openForm()}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Slide
        </button>
      </div>

      <div className="grid gap-4">
        {slides.map((slide) => (
          <div
            key={slide.id}
            className="bg-white border rounded-lg p-4 flex items-center gap-4"
          >
            <div className="w-32 h-20 flex-shrink-0">
              <img
                src={slide.image_url}
                alt={slide.title}
                className="w-full h-full object-cover rounded"
              />
            </div>

            <div className="flex-1">
              <h3 className="font-semibold text-gray-900">{slide.title}</h3>
              <p className="text-sm text-gray-600">{slide.subtitle}</p>
              <div className="flex items-center gap-4 mt-2">
                <span className="text-xs text-gray-500">Order: {slide.display_order}</span>
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ background: `linear-gradient(to right, ${slide.bg_color_from}, ${slide.bg_color_to})` }}
                  />
                  <span className="text-xs text-gray-500">Gradient</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleActive(slide)}
                className={`p-2 rounded transition-colors ${
                  slide.is_active ? 'bg-green-100 text-green-600 hover:bg-green-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
                title={slide.is_active ? 'Active' : 'Inactive'}
              >
                {slide.is_active ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
              </button>

              <button
                onClick={() => openForm(slide)}
                className="p-2 bg-blue-100 text-blue-600 rounded hover:bg-blue-200 transition-colors"
              >
                <Edit2 className="w-5 h-5" />
              </button>

              <button
                onClick={() => deleteSlide(slide.id)}
                className="p-2 bg-red-100 text-red-600 rounded hover:bg-red-200 transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        ))}

        {slides.length === 0 && (
          <div className="text-center py-12 bg-white rounded-lg border">
            <p className="text-gray-500">No carousel slides yet. Add your first slide!</p>
          </div>
        )}
      </div>

      {isFormOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-900">
                  {editingSlide ? 'Edit Slide' : 'Add New Slide'}
                </h3>
                <button onClick={closeForm} className="text-gray-500 hover:text-gray-700">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    value={formData.subtitle}
                    onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Image
                  </label>
                  <div className="space-y-2">
                    {formData.image_url && (
                      <img
                        src={formData.image_url}
                        alt="Preview"
                        className="w-full h-40 object-cover rounded-lg"
                      />
                    )}
                    <label className="flex items-center justify-center gap-2 px-4 py-2 border-2 border-dashed rounded-lg cursor-pointer hover:border-blue-500 transition-colors">
                      <Upload className="w-5 h-5 text-gray-600" />
                      <span className="text-sm text-gray-600">
                        {uploading ? 'Uploading...' : 'Upload Image'}
                      </span>
                      <input
                        type="file"
                        onChange={handleImageUpload}
                        accept="image/*"
                        className="hidden"
                        disabled={uploading}
                      />
                    </label>
                    <input
                      type="text"
                      value={formData.image_url}
                      onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                      placeholder="Or enter image URL"
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Gradient Start Color
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={formData.bg_color_from}
                        onChange={(e) => setFormData({ ...formData, bg_color_from: e.target.value })}
                        className="h-10 w-16 rounded cursor-pointer"
                      />
                      <input
                        type="text"
                        value={formData.bg_color_from}
                        onChange={(e) => setFormData({ ...formData, bg_color_from: e.target.value })}
                        className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Gradient End Color
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={formData.bg_color_to}
                        onChange={(e) => setFormData({ ...formData, bg_color_to: e.target.value })}
                        className="h-10 w-16 rounded cursor-pointer"
                      />
                      <input
                        type="text"
                        value={formData.bg_color_to}
                        onChange={(e) => setFormData({ ...formData, bg_color_to: e.target.value })}
                        className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Button Text
                  </label>
                  <input
                    type="text"
                    value={formData.button_text}
                    onChange={(e) => setFormData({ ...formData, button_text: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Button Link (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.button_link}
                    onChange={(e) => setFormData({ ...formData, button_link: e.target.value })}
                    placeholder="Leave empty for no link"
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Display Order
                    </label>
                    <input
                      type="number"
                      value={formData.display_order}
                      onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Status
                    </label>
                    <label className="flex items-center gap-2 mt-2">
                      <input
                        type="checkbox"
                        checked={formData.is_active}
                        onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                        className="rounded"
                      />
                      <span className="text-sm text-gray-700">Active</span>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={closeForm}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                  >
                    {editingSlide ? 'Update Slide' : 'Create Slide'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
