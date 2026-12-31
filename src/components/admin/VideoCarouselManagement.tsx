import { useState, useEffect } from 'react';
import { Plus, CreditCard as Edit2, Trash2, Eye, EyeOff, Upload, X, Film } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { uploadToCloudinary } from '../../lib/cloudinary';

interface VideoSlide {
  id: string;
  title: string;
  subtitle: string;
  video_url: string;
  poster_url: string | null;
  display_order: number;
  is_active: boolean;
}

interface VideoFormData {
  title: string;
  subtitle: string;
  video_url: string;
  poster_url: string;
  display_order: number;
  is_active: boolean;
}

export default function VideoCarouselManagement() {
  const [slides, setSlides] = useState<VideoSlide[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState<VideoSlide | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [formData, setFormData] = useState<VideoFormData>({
    title: '',
    subtitle: '',
    video_url: '',
    poster_url: '',
    display_order: 0,
    is_active: true,
  });

  useEffect(() => {
    loadSlides();
  }, []);

  async function loadSlides() {
    const { data } = await supabase
      .from('video_carousel_slides')
      .select('*')
      .order('display_order');

    if (data) setSlides(data);
  }

  async function uploadMedia(
    event: React.ChangeEvent<HTMLInputElement>,
    type: 'video' | 'poster'
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (type === 'video' && !file.type.startsWith('video/') && !file.name.toLowerCase().endsWith('.mov')) {
      alert('Please select a video file (MP4, MOV, WebM, etc.)');
      return;
    }
    if (type === 'poster' && !file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    if (type === 'video') setUploadingVideo(true);
    else setUploadingPoster(true);

    try {
      const url = await uploadToCloudinary(file, `toy-store/video-carousel/${type}s`);
      setFormData((current) => ({
        ...current,
        [type === 'video' ? 'video_url' : 'poster_url']: url,
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown upload error';
      alert(`Error uploading ${type}: ${message}`);
    } finally {
      if (type === 'video') setUploadingVideo(false);
      else setUploadingPoster(false);
    }
  }

  function openForm(slide?: VideoSlide) {
    if (slide) {
      setEditingSlide(slide);
      setFormData({
        title: slide.title,
        subtitle: slide.subtitle,
        video_url: slide.video_url,
        poster_url: slide.poster_url || '',
        display_order: slide.display_order,
        is_active: slide.is_active,
      });
    } else {
      setEditingSlide(null);
      setFormData({
        title: '',
        subtitle: '',
        video_url: '',
        poster_url: '',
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

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!formData.video_url) {
      alert('Please upload a video or enter a video URL');
      return;
    }

    const payload = {
      ...formData,
      poster_url: formData.poster_url || null,
    };

    const result = editingSlide
      ? await supabase.from('video_carousel_slides').update(payload).eq('id', editingSlide.id)
      : await supabase.from('video_carousel_slides').insert([payload]);

    if (result.error) {
      alert(editingSlide ? 'Error updating video' : 'Error creating video');
      return;
    }

    closeForm();
    loadSlides();
  }

  async function deleteSlide(id: string) {
    if (!confirm('Are you sure you want to delete this video?')) return;

    const { error } = await supabase
      .from('video_carousel_slides')
      .delete()
      .eq('id', id);

    if (error) {
      alert('Error deleting video');
      return;
    }

    loadSlides();
  }

  async function toggleActive(slide: VideoSlide) {
    const { error } = await supabase
      .from('video_carousel_slides')
      .update({ is_active: !slide.is_active })
      .eq('id', slide.id);

    if (error) {
      alert('Error updating video');
      return;
    }

    loadSlides();
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Video Carousel</h2>
          <p className="text-sm text-gray-600 mt-1">Manage the videos shown below the main carousel.</p>
        </div>
        <button
          onClick={() => openForm()}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Video
        </button>
      </div>

      <div className="grid gap-4">
        {slides.map((slide) => (
          <div key={slide.id} className="bg-white border rounded-lg p-4 flex items-center gap-4">
            <div className="w-32 h-20 flex-shrink-0 bg-gray-900 rounded overflow-hidden">
              <video src={slide.video_url} poster={slide.poster_url || undefined} muted className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 truncate">{slide.title}</h3>
              <p className="text-sm text-gray-600 truncate">{slide.subtitle || 'No subtitle'}</p>
              <span className="text-xs text-gray-500">Order: {slide.display_order}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleActive(slide)}
                className={`p-2 rounded transition-colors ${slide.is_active ? 'bg-green-100 text-green-600 hover:bg-green-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                title={slide.is_active ? 'Active' : 'Inactive'}
              >
                {slide.is_active ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
              </button>
              <button onClick={() => openForm(slide)} className="p-2 bg-blue-100 text-blue-600 rounded hover:bg-blue-200 transition-colors" aria-label="Edit video">
                <Edit2 className="w-5 h-5" />
              </button>
              <button onClick={() => deleteSlide(slide.id)} className="p-2 bg-red-100 text-red-600 rounded hover:bg-red-200 transition-colors" aria-label="Delete video">
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        ))}

        {slides.length === 0 && (
          <div className="text-center py-12 bg-white rounded-lg border">
            <Film className="w-10 h-10 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-500">No videos yet. Add your first video.</p>
          </div>
        )}
      </div>

      {isFormOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-900">{editingSlide ? 'Edit Video' : 'Add New Video'}</h3>
                <button onClick={closeForm} className="text-gray-500 hover:text-gray-700" aria-label="Close form">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                  <input type="text" value={formData.title} onChange={(event) => setFormData({ ...formData, title: event.target.value })} className="w-full px-3 py-2 border rounded-lg" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subtitle</label>
                  <input type="text" value={formData.subtitle} onChange={(event) => setFormData({ ...formData, subtitle: event.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Video</label>
                  {formData.video_url && <video src={formData.video_url} controls muted className="w-full h-48 object-cover rounded-lg bg-black mb-2" />}
                  <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed rounded-lg cursor-pointer hover:border-blue-500 transition-colors">
                    <Upload className="w-5 h-5 text-gray-600" />
                    <span className="text-sm text-gray-600">{uploadingVideo ? 'Uploading video...' : 'Upload Video'}</span>
                    <input type="file" onChange={(event) => uploadMedia(event, 'video')} accept="video/*,.mov" className="hidden" disabled={uploadingVideo} />
                  </label>
                  <input type="url" value={formData.video_url} onChange={(event) => setFormData({ ...formData, video_url: event.target.value })} placeholder="Or enter video URL" className="w-full px-3 py-2 border rounded-lg mt-2" required />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Poster Image (Optional)</label>
                  {formData.poster_url && <img src={formData.poster_url} alt="Video poster preview" className="w-full h-32 object-cover rounded-lg mb-2" />}
                  <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed rounded-lg cursor-pointer hover:border-blue-500 transition-colors">
                    <Upload className="w-5 h-5 text-gray-600" />
                    <span className="text-sm text-gray-600">{uploadingPoster ? 'Uploading poster...' : 'Upload Poster Image'}</span>
                    <input type="file" onChange={(event) => uploadMedia(event, 'poster')} accept="image/*" className="hidden" disabled={uploadingPoster} />
                  </label>
                  <input type="url" value={formData.poster_url} onChange={(event) => setFormData({ ...formData, poster_url: event.target.value })} placeholder="Or enter poster image URL" className="w-full px-3 py-2 border rounded-lg mt-2" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
                    <input type="number" min="0" value={formData.display_order} onChange={(event) => setFormData({ ...formData, display_order: parseInt(event.target.value, 10) || 0 })} className="w-full px-3 py-2 border rounded-lg" required />
                  </div>
                  <label className="flex items-center gap-2 mt-7 text-sm text-gray-700">
                    <input type="checkbox" checked={formData.is_active} onChange={(event) => setFormData({ ...formData, is_active: event.target.checked })} className="rounded" />
                    Active
                  </label>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <button type="button" onClick={closeForm} className="px-4 py-2 text-gray-700 bg-gray-100 rounded hover:bg-gray-200 transition-colors">Cancel</button>
                  <button type="submit" disabled={uploadingVideo || uploadingPoster} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 transition-colors">{editingSlide ? 'Update Video' : 'Create Video'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
