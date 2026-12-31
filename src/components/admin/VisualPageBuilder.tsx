import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { uploadToCloudinary } from '../../lib/cloudinary';
import { Plus, Trash2, Eye, EyeOff, ChevronUp, ChevronDown, Image, Type, LayoutGrid as Layout, Sparkles, Video, Upload, Loader2 } from 'lucide-react';

interface PageSection {
  id: string;
  page_id: string;
  section_type: string;
  section_data: any;
  display_order: number;
  is_visible: boolean;
}

interface VisualPageBuilderProps {
  pageId: string;
  pageTitle: string;
  onBack: () => void;
}

const sectionTemplates = [
  { type: 'hero', label: 'Hero Section', icon: Sparkles, defaultData: { title: 'Welcome', subtitle: 'Your subtitle here', buttonText: 'Get Started', backgroundColor: 'from-blue-600 to-purple-600' } },
  { type: 'text', label: 'Text Section', icon: Type, defaultData: { heading: 'Heading', content: 'Your content here...', textAlign: 'left' } },
  { type: 'image_text', label: 'Image + Text', icon: Image, defaultData: { heading: 'Feature', content: 'Description', imageUrl: '', imagePosition: 'left' } },
  { type: 'features', label: 'Features Grid', icon: Layout, defaultData: { heading: 'Features', features: [{ title: 'Feature 1', description: 'Description' }, { title: 'Feature 2', description: 'Description' }] } },
  { type: 'video', label: 'Video Section', icon: Video, defaultData: { heading: '', videoUrl: '', autoplay: false, controls: true, loop: false, muted: false } },
];

export default function VisualPageBuilder({ pageId, pageTitle, onBack }: VisualPageBuilderProps) {
  const [sections, setSections] = useState<PageSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadSections();
  }, [pageId]);

  async function loadSections() {
    try {
      const { data, error } = await supabase
        .from('page_sections')
        .select('*')
        .eq('page_id', pageId)
        .order('display_order');

      if (error) throw error;
      if (data) setSections(data);
    } catch (error) {
      console.error('Error loading sections:', error);
    } finally {
      setLoading(false);
    }
  }

  function showMessage(msg: string) {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  }

  async function addSection(type: string, defaultData: any) {
    try {
      const maxOrder = sections.length > 0 ? Math.max(...sections.map(s => s.display_order)) : -1;

      const { error } = await supabase
        .from('page_sections')
        .insert({
          page_id: pageId,
          section_type: type,
          section_data: defaultData,
          display_order: maxOrder + 1,
          is_visible: true,
        });

      if (error) throw error;
      showMessage('Section added!');
      loadSections();
    } catch (error) {
      console.error('Error adding section:', error);
      showMessage('Error adding section');
    }
  }

  async function updateSection(sectionId: string, updates: Partial<PageSection>) {
    try {
      const { error } = await supabase
        .from('page_sections')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', sectionId);

      if (error) throw error;
      loadSections();
    } catch (error) {
      console.error('Error updating section:', error);
    }
  }

  async function deleteSection(sectionId: string) {
    if (!confirm('Delete this section?')) return;

    try {
      const { error } = await supabase
        .from('page_sections')
        .delete()
        .eq('id', sectionId);

      if (error) throw error;
      showMessage('Section deleted!');
      loadSections();
    } catch (error) {
      console.error('Error deleting section:', error);
    }
  }

  async function moveSection(sectionId: string, direction: 'up' | 'down') {
    const index = sections.findIndex(s => s.id === sectionId);
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === sections.length - 1)) return;

    const newIndex = direction === 'up' ? index - 1 : index + 1;
    const newSections = [...sections];
    [newSections[index], newSections[newIndex]] = [newSections[newIndex], newSections[index]];

    const updates = newSections.map((section, idx) => ({
      id: section.id,
      display_order: idx,
    }));

    try {
      for (const update of updates) {
        await supabase
          .from('page_sections')
          .update({ display_order: update.display_order })
          .eq('id', update.id);
      }
      loadSections();
    } catch (error) {
      console.error('Error moving section:', error);
    }
  }

  function renderSectionPreview(section: PageSection) {
    const data = section.section_data;

    switch (section.section_type) {
      case 'hero':
        return (
          <div className={`bg-gradient-to-r ${data.backgroundColor || 'from-blue-600 to-purple-600'} text-white p-12 rounded-lg text-center`}>
            <h2 className="text-4xl font-bold mb-4">{data.title || 'Title'}</h2>
            <p className="text-xl mb-6">{data.subtitle || 'Subtitle'}</p>
            {data.buttonText && (
              <button className="px-6 py-3 bg-white text-blue-600 rounded-lg font-semibold">
                {data.buttonText}
              </button>
            )}
          </div>
        );

      case 'text':
        return (
          <div className={`p-8 text-${data.textAlign || 'left'}`}>
            <h3 className="text-2xl font-bold mb-4">{data.heading || 'Heading'}</h3>
            <p className="text-gray-700 whitespace-pre-wrap">{data.content || 'Content'}</p>
          </div>
        );

      case 'image_text':
        return (
          <div className={`flex ${data.imagePosition === 'right' ? 'flex-row-reverse' : 'flex-row'} gap-8 items-center p-8`}>
            <div className="flex-1">
              {data.imageUrl ? (
                <img src={data.imageUrl} alt={data.heading} className="w-full h-64 object-cover rounded-lg" />
              ) : (
                <div className="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center">
                  <Image className="w-12 h-12 text-gray-400" />
                </div>
              )}
            </div>
            <div className="flex-1">
              <h3 className="text-2xl font-bold mb-4">{data.heading || 'Heading'}</h3>
              <p className="text-gray-700">{data.content || 'Content'}</p>
            </div>
          </div>
        );

      case 'features':
        return (
          <div className="p-8">
            <h3 className="text-2xl font-bold mb-6 text-center">{data.heading || 'Features'}</h3>
            <div className="grid md:grid-cols-2 gap-6">
              {(data.features || []).map((feature: any, idx: number) => (
                <div key={idx} className="p-6 bg-gray-50 rounded-lg">
                  <h4 className="font-bold mb-2">{feature.title}</h4>
                  <p className="text-gray-600">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        );

      case 'video':
        return (
          <div className="p-8">
            {data.heading && <h3 className="text-2xl font-bold mb-6 text-center">{data.heading}</h3>}
            {data.videoUrl ? (
              <video
                src={data.videoUrl}
                className="w-full max-h-[28rem] object-contain rounded-lg bg-black"
                autoPlay={data.autoplay}
                controls={data.controls}
                loop={data.loop}
                muted={data.muted || data.autoplay}
              />
            ) : (
              <div className="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center">
                <Video className="w-12 h-12 text-gray-400" />
              </div>
            )}
          </div>
        );

      default:
        return <div className="p-8 text-gray-500">Unknown section type</div>;
    }
  }

  function renderSectionEditor(section: PageSection) {
    const data = section.section_data;

    const updateData = (key: string, value: any) => {
      const newData = { ...data, [key]: value };
      setSections(sections.map(s => s.id === section.id ? { ...s, section_data: newData } : s));
    };

    const saveSection = () => {
      updateSection(section.id, { section_data: data });
      setEditingSection(null);
      showMessage('Section updated!');
    };

    switch (section.section_type) {
      case 'hero':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2">Title</label>
              <input
                type="text"
                value={data.title || ''}
                onChange={(e) => updateData('title', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Subtitle</label>
              <input
                type="text"
                value={data.subtitle || ''}
                onChange={(e) => updateData('subtitle', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Button Text</label>
              <input
                type="text"
                value={data.buttonText || ''}
                onChange={(e) => updateData('buttonText', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Background Gradient</label>
              <select
                value={data.backgroundColor || 'from-blue-600 to-purple-600'}
                onChange={(e) => updateData('backgroundColor', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
              >
                <option value="from-blue-600 to-purple-600">Blue to Purple</option>
                <option value="from-green-600 to-blue-600">Green to Blue</option>
                <option value="from-orange-600 to-red-600">Orange to Red</option>
                <option value="from-pink-600 to-purple-600">Pink to Purple</option>
                <option value="from-gray-800 to-gray-900">Dark Gray</option>
              </select>
            </div>
            <button onClick={saveSection} className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold">
              Save Changes
            </button>
          </div>
        );

      case 'text':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2">Heading</label>
              <input
                type="text"
                value={data.heading || ''}
                onChange={(e) => updateData('heading', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Content</label>
              <textarea
                value={data.content || ''}
                onChange={(e) => updateData('content', e.target.value)}
                rows={6}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Text Alignment</label>
              <select
                value={data.textAlign || 'left'}
                onChange={(e) => updateData('textAlign', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
            <button onClick={saveSection} className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold">
              Save Changes
            </button>
          </div>
        );

      case 'image_text':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2">Heading</label>
              <input
                type="text"
                value={data.heading || ''}
                onChange={(e) => updateData('heading', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Content</label>
              <textarea
                value={data.content || ''}
                onChange={(e) => updateData('content', e.target.value)}
                rows={4}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Image URL</label>
              <input
                type="text"
                value={data.imageUrl || ''}
                onChange={(e) => updateData('imageUrl', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Image Position</label>
              <select
                value={data.imagePosition || 'left'}
                onChange={(e) => updateData('imagePosition', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
              >
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </div>
            <button onClick={saveSection} className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold">
              Save Changes
            </button>
          </div>
        );

      case 'features':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2">Section Heading</label>
              <input
                type="text"
                value={data.heading || ''}
                onChange={(e) => updateData('heading', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <div className="space-y-3">
              <label className="block text-sm font-semibold">Features</label>
              {(data.features || []).map((feature: any, idx: number) => (
                <div key={idx} className="p-4 border rounded-lg space-y-2">
                  <input
                    type="text"
                    value={feature.title || ''}
                    onChange={(e) => {
                      const newFeatures = [...data.features];
                      newFeatures[idx].title = e.target.value;
                      updateData('features', newFeatures);
                    }}
                    placeholder="Feature title"
                    className="w-full px-3 py-2 border rounded"
                  />
                  <textarea
                    value={feature.description || ''}
                    onChange={(e) => {
                      const newFeatures = [...data.features];
                      newFeatures[idx].description = e.target.value;
                      updateData('features', newFeatures);
                    }}
                    placeholder="Feature description"
                    rows={2}
                    className="w-full px-3 py-2 border rounded"
                  />
                  <button
                    onClick={() => {
                      const newFeatures = data.features.filter((_: any, i: number) => i !== idx);
                      updateData('features', newFeatures);
                    }}
                    className="text-red-600 text-sm font-semibold"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                onClick={() => {
                  const newFeatures = [...(data.features || []), { title: '', description: '' }];
                  updateData('features', newFeatures);
                }}
                className="w-full px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 font-semibold hover:border-blue-400 hover:text-blue-600"
              >
                + Add Feature
              </button>
            </div>
            <button onClick={saveSection} className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold">
              Save Changes
            </button>
          </div>
        );

      case 'video':
        return (
          <VideoSectionEditor
            data={data}
            updateData={updateData}
            saveSection={saveSection}
          />
        );

      default:
        return null;
    }
  }

  if (loading) {
    return <div className="p-8 text-center">Loading page builder...</div>;
  }

  return (
    <div className="h-full flex flex-col">
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <button onClick={onBack} className="text-blue-600 font-semibold mb-2 hover:underline">
              ← Back to Pages
            </button>
            <h2 className="text-2xl font-bold text-gray-900">Edit: {pageTitle}</h2>
          </div>
          {message && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded-lg">
              {message}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-80 border-r bg-gray-50 p-4 overflow-y-auto">
          <h3 className="font-bold text-lg mb-4">Add Section</h3>
          <div className="space-y-2">
            {sectionTemplates.map((template) => (
              <button
                key={template.type}
                onClick={() => addSection(template.type, template.defaultData)}
                className="w-full flex items-center space-x-3 px-4 py-3 bg-white border rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
              >
                <template.icon className="w-5 h-5 text-blue-600" />
                <span className="font-semibold text-gray-700">{template.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-gray-100 p-8">
          <div className="max-w-4xl mx-auto space-y-4">
            {sections.length === 0 ? (
              <div className="bg-white rounded-lg p-12 text-center">
                <Layout className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-gray-700 mb-2">Start Building Your Page</h3>
                <p className="text-gray-600">Add sections from the left sidebar to get started</p>
              </div>
            ) : (
              sections.map((section, index) => (
                <div key={section.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2 bg-gray-100 border-b">
                    <span className="font-semibold text-sm text-gray-700">
                      {sectionTemplates.find(t => t.type === section.section_type)?.label || section.section_type}
                    </span>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => moveSection(section.id, 'up')}
                        disabled={index === 0}
                        className="p-1 hover:bg-gray-200 rounded disabled:opacity-30"
                      >
                        <ChevronUp className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => moveSection(section.id, 'down')}
                        disabled={index === sections.length - 1}
                        className="p-1 hover:bg-gray-200 rounded disabled:opacity-30"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => updateSection(section.id, { is_visible: !section.is_visible })}
                        className="p-1 hover:bg-gray-200 rounded"
                      >
                        {section.is_visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => setEditingSection(editingSection === section.id ? null : section.id)}
                        className="px-3 py-1 bg-blue-600 text-white rounded text-sm font-semibold hover:bg-blue-700"
                      >
                        {editingSection === section.id ? 'Close' : 'Edit'}
                      </button>
                      <button
                        onClick={() => deleteSection(section.id)}
                        className="p-1 hover:bg-red-100 rounded text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {editingSection === section.id ? (
                    <div className="p-6 bg-gray-50">
                      {renderSectionEditor(section)}
                    </div>
                  ) : (
                    <div className={section.is_visible ? '' : 'opacity-50'}>
                      {renderSectionPreview(section)}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function VideoSectionEditor({ data, updateData, saveSection }: { data: any; updateData: (key: string, value: any) => void; saveSection: () => void }) {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');

  async function handleVideoUpload(file: File) {
    if (file.size > 100 * 1024 * 1024) {
      setUploadProgress('File too large (max 100MB)');
      return;
    }
    setUploading(true);
    setUploadProgress('Uploading video...');
    try {
      const url = await uploadToCloudinary(file, 'toy-store/videos');
      if (url) {
        updateData('videoUrl', url);
        setUploadProgress('Upload complete!');
      } else {
        setUploadProgress('Upload failed. Please try again.');
      }
    } catch (err) {
      setUploadProgress('Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-semibold mb-2">Section Heading (optional)</label>
        <input
          type="text"
          value={data.heading || ''}
          onChange={(e) => updateData('heading', e.target.value)}
          placeholder="Optional heading above the video"
          className="w-full px-4 py-2 border rounded-lg"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold mb-2">Video Upload</label>
        {data.videoUrl ? (
          <div className="space-y-2">
            <video
              src={data.videoUrl}
              className="w-full max-h-48 object-contain rounded-lg bg-black"
              controls
            />
            <div className="flex gap-2">
              <label className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold cursor-pointer hover:bg-blue-700 text-sm flex items-center gap-2">
                <Upload className="w-4 h-4" />
                Replace Video
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleVideoUpload(f);
                  }}
                />
              </label>
              <button
                onClick={() => updateData('videoUrl', '')}
                className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 text-sm flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <label className={`flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${uploading ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'}`}>
            <div className="flex flex-col items-center gap-2">
              {uploading ? (
                <>
                  <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                  <span className="text-sm text-blue-600 font-semibold">{uploadProgress}</span>
                </>
              ) : (
                <>
                  <Video className="w-8 h-8 text-gray-400" />
                  <span className="text-sm text-gray-600 font-semibold">Click to upload video (max 100MB)</span>
                  <span className="text-xs text-gray-400">MP4, WebM, MOV supported</span>
                </>
              )}
            </div>
            <input
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleVideoUpload(f);
              }}
            />
          </label>
        )}
        {uploadProgress && !uploading && data.videoUrl && (
          <p className="text-xs text-green-600 mt-1">{uploadProgress}</p>
        )}
        {uploadProgress && !uploading && !data.videoUrl && (
          <p className="text-xs text-red-600 mt-1">{uploadProgress}</p>
        )}
      </div>

      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={data.autoplay || false}
            onChange={(e) => updateData('autoplay', e.target.checked)}
            className="w-4 h-4"
          />
          Autoplay
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={data.controls !== false}
            onChange={(e) => updateData('controls', e.target.checked)}
            className="w-4 h-4"
          />
          Show Controls
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={data.loop || false}
            onChange={(e) => updateData('loop', e.target.checked)}
            className="w-4 h-4"
          />
          Loop
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={data.muted || false}
            onChange={(e) => updateData('muted', e.target.checked)}
            className="w-4 h-4"
          />
          Muted
        </label>
      </div>

      <button onClick={saveSection} className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold">
        Save Changes
      </button>
    </div>
  );
}
