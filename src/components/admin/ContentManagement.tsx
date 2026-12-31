import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { uploadToCloudinary } from '../../lib/cloudinary';
import { Save, Plus, Trash2, Eye, EyeOff, CreditCard as Edit2, Upload, Monitor, Video, Image as ImageIcon, X } from 'lucide-react';

interface SiteContent {
  id: string;
  section: string;
  key: string;
  value: string;
  type: string;
}

interface HomepageSection {
  id: string;
  title: string;
  subtitle: string;
  content: string;
  image_url: string;
  button_text: string;
  button_link: string;
  order_position: number;
  is_visible: boolean;
  section_type: string;
  media_type?: string;
}

interface StoreLocation {
  id: string;
  name: string;
  city: string;
  address: string;
  map_url: string;
  badge: string;
  is_active: boolean;
  order_position: number;
}

export default function ContentManagement() {
  const [activeTab, setActiveTab] = useState<'about' | 'homepage' | 'terms' | 'store'>('homepage');
  const [siteContent, setSiteContent] = useState<SiteContent[]>([]);
  const [homepageSections, setHomepageSections] = useState<HomepageSection[]>([]);
  const [storeLocations, setStoreLocations] = useState<StoreLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [showAddStore, setShowAddStore] = useState(false);
  const [newStore, setNewStore] = useState({ name: '', city: '', address: '', map_url: '', badge: '' });

  useEffect(() => {
    loadContent();
  }, []);

  async function loadContent() {
    try {
      const [contentRes, sectionsRes, storesRes] = await Promise.all([
        supabase.from('site_content').select('*').order('section'),
        supabase.from('homepage_sections').select('*').order('order_position'),
        supabase.from('store_locations').select('*').order('order_position')
      ]);

      if (contentRes.data) setSiteContent(contentRes.data);
      if (sectionsRes.data) setHomepageSections(sectionsRes.data);
      if (storesRes.data) setStoreLocations(storesRes.data);
    } catch (error) {
      console.error('Error loading content:', error);
    } finally {
      setLoading(false);
    }
  }

  async function updateSiteContent(id: string, value: string) {
    const { data: { session } } = await supabase.auth.getSession();

    const { error } = await supabase
      .from('site_content')
      .update({ value, updated_at: new Date().toISOString(), updated_by: session?.user.id })
      .eq('id', id);

    if (error) throw error;
  }

  async function updateHomepageSection(id: string, updates: Partial<HomepageSection>) {
    const { error } = await supabase
      .from('homepage_sections')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw error;
  }

  async function handleSave() {
    setSaving(true);
    setMessage('');

    try {
      await loadContent();
      setMessage('Changes saved successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('Error saving changes');
      console.error(error);
    } finally {
      setSaving(false);
    }
  }

  async function toggleSectionVisibility(id: string, currentVisibility: boolean) {
    try {
      await updateHomepageSection(id, { is_visible: !currentVisibility });
      setHomepageSections(sections =>
        sections.map(s => s.id === id ? { ...s, is_visible: !currentVisibility } : s)
      );
    } catch (error) {
      console.error('Error toggling visibility:', error);
    }
  }

  async function handleMediaUpload(sectionId: string, file: File, mediaType: 'image' | 'video') {
    if (mediaType === 'image' && !file.type.startsWith('image/')) {
      setMessage('Please select an image file');
      return;
    }
    if (mediaType === 'video' && !file.type.startsWith('video/')) {
      setMessage('Please select a video file');
      return;
    }

    setUploading(sectionId);

    try {
      const url = await uploadToCloudinary(file, 'toy-store/content');
      if (!url) throw new Error('Upload returned no URL');

      await updateHomepageSection(sectionId, { image_url: url, media_type: mediaType });
      setHomepageSections(sections =>
        sections.map(s => s.id === sectionId ? { ...s, image_url: url, media_type: mediaType } : s)
      );

      setMessage(`${mediaType === 'video' ? 'Video' : 'Image'} uploaded successfully!`);
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error uploading media:', error);
      setMessage('Error uploading file');
    } finally {
      setUploading(null);
    }
  }

  // ---- Store Locations CRUD ----

  async function addStoreLocation() {
    if (!newStore.name || !newStore.city || !newStore.address) {
      setMessage('Please fill in store name, city, and address');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    try {
      const orderPos = storeLocations.length;
      const { data, error } = await supabase
        .from('store_locations')
        .insert({
          name: newStore.name,
          city: newStore.city,
          address: newStore.address,
          map_url: newStore.map_url,
          badge: newStore.badge,
          order_position: orderPos
        })
        .select()
        .single();

      if (error) throw error;

      setStoreLocations([...storeLocations, data]);
      setNewStore({ name: '', city: '', address: '', map_url: '', badge: '' });
      setShowAddStore(false);
      setMessage('Store location added successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error adding store:', error);
      setMessage('Error adding store location');
      setTimeout(() => setMessage(''), 3000);
    }
  }

  async function updateStoreLocation(id: string, updates: Partial<StoreLocation>) {
    const { error } = await supabase
      .from('store_locations')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      console.error('Error updating store:', error);
      return;
    }

    setStoreLocations(locs =>
      locs.map(l => l.id === id ? { ...l, ...updates } : l)
    );
  }

  async function deleteStoreLocation(id: string) {
    if (!confirm('Are you sure you want to delete this store location?')) return;

    const { error } = await supabase
      .from('store_locations')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting store:', error);
      setMessage('Error deleting store location');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    setStoreLocations(locs => locs.filter(l => l.id !== id));
    setMessage('Store location deleted');
    setTimeout(() => setMessage(''), 3000);
  }

  function renderPreview(section: HomepageSection) {
    if (section.section_type === 'hero') {
      return (
        <div className="relative overflow-hidden rounded-lg" style={{ minHeight: '200px' }}>
          {section.image_url && section.media_type === 'video' ? (
            <video
              src={section.image_url}
              autoPlay
              loop
              muted
              playsInline
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : section.image_url ? (
            <img
              src={section.image_url}
              alt="Background"
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-r from-[#1a4d7a]/80 to-[#2c5f8d]/80" />
          <div className="relative p-8 text-white max-w-4xl">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4 leading-tight">
              {section.title || 'Title'}
            </h2>
            <p className="text-lg mb-6">
              {section.subtitle || 'Subtitle'}
            </p>
            {section.button_text && (
              <button className="bg-[#febd69] hover:bg-[#f3a847] text-[#131921] font-medium px-6 py-2 text-sm transition-colors">
                {section.button_text}
              </button>
            )}
          </div>
        </div>
      );
    }
    return null;
  }

  const aboutContent = siteContent.filter(c => c.section === 'about');
  const termsContent = siteContent.filter(c => c.section === 'terms');
  const storeContent = siteContent.filter(c => c.section === 'store');

  function getSectionPairs(content: SiteContent[], prefix: string): { title: string; body: string; index: number }[] {
    const pairs: { title: string; body: string; index: number }[] = [];
    for (let i = 1; i <= 20; i++) {
      const title = content.find(c => c.key === `${prefix}_title_${i}`)?.value;
      const body = content.find(c => c.key === `${prefix}_body_${i}`)?.value;
      if (title || body) {
        pairs.push({ title: title || '', body: body || '', index: i });
      }
    }
    return pairs;
  }

  if (loading) {
    return <div className="p-8 text-center">Loading content...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#001F3F]">Content Management</h2>
          <p className="text-sm text-gray-600 mt-1">Edit your website content with live preview</p>
        </div>
        <div className="flex items-center space-x-4">
          {message && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded-lg">
              {message}
            </div>
          )}
          <button
            onClick={() => setPreviewMode(!previewMode)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-semibold transition-colors ${
              previewMode
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Monitor className="w-4 h-4" />
            <span>{previewMode ? 'Hide Preview' : 'Show Preview'}</span>
          </button>
        </div>
      </div>

      <div className="flex space-x-2 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('homepage')}
          className={`px-6 py-3 font-semibold transition-colors ${
            activeTab === 'homepage'
              ? 'border-b-2 border-[#007BFF] text-[#007BFF]'
              : 'text-gray-600 hover:text-[#007BFF]'
          }`}
        >
          Homepage
        </button>
        <button
          onClick={() => setActiveTab('about')}
          className={`px-6 py-3 font-semibold transition-colors ${
            activeTab === 'about'
              ? 'border-b-2 border-[#007BFF] text-[#007BFF]'
              : 'text-gray-600 hover:text-[#007BFF]'
          }`}
        >
          About Page
        </button>
        <button
          onClick={() => setActiveTab('terms')}
          className={`px-6 py-3 font-semibold transition-colors ${
            activeTab === 'terms'
              ? 'border-b-2 border-[#007BFF] text-[#007BFF]'
              : 'text-gray-600 hover:text-[#007BFF]'
          }`}
        >
          Terms of Service
        </button>
        <button
          onClick={() => setActiveTab('store')}
          className={`px-6 py-3 font-semibold transition-colors ${
            activeTab === 'store'
              ? 'border-b-2 border-[#007BFF] text-[#007BFF]'
              : 'text-gray-600 hover:text-[#007BFF]'
          }`}
        >
          Store Locator
        </button>
      </div>

      {activeTab === 'homepage' && (
        <div className={`${previewMode ? 'grid grid-cols-2 gap-6' : 'space-y-6'}`}>
          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">
                <strong>Tip:</strong> Edit the hero section. You can set a background image or a looping video.
              </p>
            </div>

            {homepageSections.map((section) => (
              <div key={section.id} className="bg-white rounded-lg shadow-md p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Edit2 className="w-5 h-5 text-[#007BFF]" />
                    <h3 className="text-lg font-bold text-[#001F3F]">
                      {section.section_type === 'hero' ? 'Hero Section' : 'Featured Section'}
                    </h3>
                  </div>
                  <button
                    onClick={() => toggleSectionVisibility(section.id, section.is_visible)}
                    className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
                  >
                    {section.is_visible ? (
                      <>
                        <Eye className="w-4 h-4" />
                        <span className="text-sm font-semibold">Visible</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-4 h-4" />
                        <span className="text-sm font-semibold">Hidden</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Title</label>
                    <input
                      type="text"
                      value={section.title || ''}
                      onChange={(e) => {
                        setHomepageSections(sections =>
                          sections.map(s => s.id === section.id ? { ...s, title: e.target.value } : s)
                        );
                      }}
                      onBlur={() => updateHomepageSection(section.id, { title: section.title })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Subtitle</label>
                    <input
                      type="text"
                      value={section.subtitle || ''}
                      onChange={(e) => {
                        setHomepageSections(sections =>
                          sections.map(s => s.id === section.id ? { ...s, subtitle: e.target.value } : s)
                        );
                      }}
                      onBlur={() => updateHomepageSection(section.id, { subtitle: section.subtitle })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Content</label>
                    <textarea
                      value={section.content || ''}
                      onChange={(e) => {
                        setHomepageSections(sections =>
                          sections.map(s => s.id === section.id ? { ...s, content: e.target.value } : s)
                        );
                      }}
                      onBlur={() => updateHomepageSection(section.id, { content: section.content })}
                      rows={3}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Button Text</label>
                    <input
                      type="text"
                      value={section.button_text || ''}
                      onChange={(e) => {
                        setHomepageSections(sections =>
                          sections.map(s => s.id === section.id ? { ...s, button_text: e.target.value } : s)
                        );
                      }}
                      onBlur={() => updateHomepageSection(section.id, { button_text: section.button_text })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Background Media</label>

                    {/* Media type toggle */}
                    <div className="flex gap-2 mb-3">
                      <button
                        onClick={() => {
                          updateHomepageSection(section.id, { media_type: 'image' });
                          setHomepageSections(sections =>
                            sections.map(s => s.id === section.id ? { ...s, media_type: 'image' } : s)
                          );
                        }}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                          (section.media_type || 'image') === 'image'
                            ? 'bg-[#007BFF] text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        <ImageIcon className="w-4 h-4" /> Image
                      </button>
                      <button
                        onClick={() => {
                          updateHomepageSection(section.id, { media_type: 'video' });
                          setHomepageSections(sections =>
                            sections.map(s => s.id === section.id ? { ...s, media_type: 'video' } : s)
                          );
                        }}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                          section.media_type === 'video'
                            ? 'bg-[#007BFF] text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        <Video className="w-4 h-4" /> Video (loops)
                      </button>
                    </div>

                    {/* Preview current media */}
                    {section.image_url && (
                      <div className="mb-2 relative">
                        {section.media_type === 'video' ? (
                          <video
                            src={section.image_url}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="w-full h-32 object-cover rounded-lg"
                          />
                        ) : (
                          <img
                            src={section.image_url}
                            alt="Preview"
                            className="w-full h-32 object-cover rounded-lg"
                          />
                        )}
                        <button
                          onClick={() => {
                            updateHomepageSection(section.id, { image_url: '', media_type: 'image' });
                            setHomepageSections(sections =>
                              sections.map(s => s.id === section.id ? { ...s, image_url: '', media_type: 'image' } : s)
                            );
                          }}
                          className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full hover:bg-red-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {/* URL input + Upload button */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={section.image_url || ''}
                        onChange={(e) => {
                          setHomepageSections(sections =>
                            sections.map(s => s.id === section.id ? { ...s, image_url: e.target.value } : s)
                          );
                        }}
                        onBlur={() => updateHomepageSection(section.id, { image_url: section.image_url })}
                        placeholder={`Enter ${(section.media_type || 'image') === 'video' ? 'video' : 'image'} URL or upload`}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                      />
                      <label className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer transition-colors">
                        <Upload className="w-4 h-4" />
                        <span>{uploading === section.id ? 'Uploading...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept={(section.media_type || 'image') === 'video' ? 'video/*' : 'image/*'}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleMediaUpload(section.id, file, (section.media_type || 'image') as 'image' | 'video');
                          }}
                          disabled={uploading === section.id}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {previewMode && (
            <div className="space-y-6">
              <div className="bg-gray-50 border-2 border-gray-200 rounded-lg p-4 sticky top-4">
                <div className="flex items-center space-x-2 mb-4 pb-3 border-b">
                  <Monitor className="w-5 h-5 text-gray-600" />
                  <h3 className="font-bold text-gray-900">Live Preview</h3>
                </div>
                <div className="space-y-4">
                  {homepageSections.filter(s => s.is_visible).map((section) => (
                    <div key={section.id}>
                      {renderPreview(section)}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'about' && (
        <div className={`${previewMode ? 'grid grid-cols-2 gap-6' : 'space-y-6'}`}>
          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">
                <strong>Tip:</strong> Edit your About page content with live preview.
              </p>
            </div>

            {aboutContent.map((item) => (
              <div key={item.id} className="bg-white rounded-lg shadow-md p-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {item.key === 'title' ? 'Page Title' : item.key.charAt(0).toUpperCase() + item.key.slice(1)}
                </label>
                <textarea
                  value={item.value}
                  onChange={(e) => {
                    setSiteContent(content =>
                      content.map(c => c.id === item.id ? { ...c, value: e.target.value } : c)
                    );
                  }}
                  onBlur={() => updateSiteContent(item.id, item.value)}
                  rows={item.key === 'title' ? 1 : 4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                />
              </div>
            ))}
          </div>

          {previewMode && (
            <div className="space-y-6">
              <div className="bg-gray-50 border-2 border-gray-200 rounded-lg p-4 sticky top-4">
                <div className="flex items-center space-x-2 mb-4 pb-3 border-b">
                  <Monitor className="w-5 h-5 text-gray-600" />
                  <h3 className="font-bold text-gray-900">Live Preview</h3>
                </div>
                <div className="bg-white p-6 rounded-lg">
                  <h2 className="text-2xl font-bold text-[#0f1111] mb-6">
                    {aboutContent.find(c => c.key === 'title')?.value || 'About'}
                  </h2>
                  <div className="space-y-4 text-sm text-[#0f1111] leading-relaxed">
                    <p>{aboutContent.find(c => c.key === 'paragraph1')?.value}</p>
                    <p>{aboutContent.find(c => c.key === 'paragraph2')?.value}</p>
                    <p>{aboutContent.find(c => c.key === 'paragraph3')?.value}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'terms' && (
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              <strong>Tip:</strong> Edit your Terms of Service page content. All sections are fully editable — title, introduction, and every section's heading and body text. Changes appear on the live Terms page immediately after saving.
            </p>
          </div>

          {/* Title */}
          {termsContent.filter(c => c.key === 'title').map((item) => (
            <div key={item.id} className="bg-white rounded-lg shadow-md p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Page Title</label>
              <textarea
                value={item.value}
                onChange={(e) => {
                  setSiteContent(content =>
                    content.map(c => c.id === item.id ? { ...c, value: e.target.value } : c)
                  );
                }}
                onBlur={() => updateSiteContent(item.id, item.value)}
                rows={1}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
              />
            </div>
          ))}

          {/* Intro */}
          {termsContent.filter(c => c.key === 'intro').map((item) => (
            <div key={item.id} className="bg-white rounded-lg shadow-md p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Introduction</label>
              <textarea
                value={item.value}
                onChange={(e) => {
                  setSiteContent(content =>
                    content.map(c => c.id === item.id ? { ...c, value: e.target.value } : c)
                  );
                }}
                onBlur={() => updateSiteContent(item.id, item.value)}
                rows={8}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
              />
            </div>
          ))}

          {/* All sections */}
          {getSectionPairs(termsContent, 'section').map((pair) => {
            const titleItem = termsContent.find(c => c.key === `section_${pair.index}_title`);
            const bodyItem = termsContent.find(c => c.key === `section_${pair.index}_body`);
            return (
              <div key={pair.index} className="bg-white rounded-lg shadow-md p-6 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded">Section {pair.index}</span>
                </div>
                {titleItem && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Section Title</label>
                    <input
                      type="text"
                      value={titleItem.value}
                      onChange={(e) => {
                        setSiteContent(content =>
                          content.map(c => c.id === titleItem.id ? { ...c, value: e.target.value } : c)
                        );
                      }}
                      onBlur={() => updateSiteContent(titleItem.id, titleItem.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                    />
                  </div>
                )}
                {bodyItem && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Section Body (use blank lines to separate paragraphs)</label>
                    <textarea
                      value={bodyItem.value}
                      onChange={(e) => {
                        setSiteContent(content =>
                          content.map(c => c.id === bodyItem.id ? { ...c, value: e.target.value } : c)
                        );
                      }}
                      onBlur={() => updateSiteContent(bodyItem.id, bodyItem.value)}
                      rows={10}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'store' && (
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              <strong>Tip:</strong> Add and manage your retail store locations. Click "Add New Location" to add a new store.
            </p>
          </div>

          {/* Page title/subtitle editors */}
          {storeContent.filter(c => c.key === 'title' || c.key === 'subtitle').map((item) => (
            <div key={item.id} className="bg-white rounded-lg shadow-md p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                {item.key === 'title' ? 'Page Title' : 'Page Subtitle'}
              </label>
              <textarea
                value={item.value}
                onChange={(e) => {
                  setSiteContent(content =>
                    content.map(c => c.id === item.id ? { ...c, value: e.target.value } : c)
                  );
                }}
                onBlur={() => updateSiteContent(item.id, item.value)}
                rows={item.key === 'title' ? 1 : 2}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
              />
            </div>
          ))}

          {/* Coming soon editors */}
          {storeContent.filter(c => c.key === 'coming_soon_title' || c.key === 'coming_soon_text').map((item) => (
            <div key={item.id} className="bg-white rounded-lg shadow-md p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                {item.key === 'coming_soon_title' ? 'Coming Soon Title' : 'Coming Soon Text'}
              </label>
              <textarea
                value={item.value}
                onChange={(e) => {
                  setSiteContent(content =>
                    content.map(c => c.id === item.id ? { ...c, value: e.target.value } : c)
                  );
                }}
                onBlur={() => updateSiteContent(item.id, item.value)}
                rows={item.key === 'coming_soon_title' ? 1 : 2}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
              />
            </div>
          ))}

          {/* Store Locations List */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#001F3F]">Store Locations</h3>
              <button
                onClick={() => setShowAddStore(!showAddStore)}
                className="flex items-center space-x-2 px-4 py-2 bg-[#007BFF] text-white rounded-lg hover:bg-[#0056b3] transition-colors text-sm font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Location</span>
              </button>
            </div>

            {/* Add new store form */}
            {showAddStore && (
              <div className="mb-6 p-4 border-2 border-blue-200 rounded-lg bg-blue-50/50 space-y-3">
                <h4 className="font-bold text-[#001F3F]">New Store Location</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Store Name *</label>
                    <input
                      type="text"
                      value={newStore.name}
                      onChange={(e) => setNewStore({ ...newStore, name: e.target.value })}
                      placeholder="e.g. Kreedanika Store"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">City *</label>
                    <input
                      type="text"
                      value={newStore.city}
                      onChange={(e) => setNewStore({ ...newStore, city: e.target.value })}
                      placeholder="e.g. Hyderabad"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Address *</label>
                  <textarea
                    value={newStore.address}
                    onChange={(e) => setNewStore({ ...newStore, address: e.target.value })}
                    placeholder="Full store address"
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Google Maps URL</label>
                    <input
                      type="text"
                      value={newStore.map_url}
                      onChange={(e) => setNewStore({ ...newStore, map_url: e.target.value })}
                      placeholder="https://maps.app.goo.gl/..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Badge (optional)</label>
                    <input
                      type="text"
                      value={newStore.badge}
                      onChange={(e) => setNewStore({ ...newStore, badge: e.target.value })}
                      placeholder="e.g. Flagship"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={addStoreLocation}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-semibold"
                  >
                    Save Location
                  </button>
                  <button
                    onClick={() => {
                      setShowAddStore(false);
                      setNewStore({ name: '', city: '', address: '', map_url: '', badge: '' });
                    }}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Existing store locations */}
            <div className="space-y-4">
              {storeLocations.length === 0 && (
                <p className="text-gray-500 text-sm text-center py-4">No store locations yet. Click "Add New Location" to create one.</p>
              )}
              {storeLocations.map((store, idx) => (
                <div key={store.id} className="border border-gray-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs font-bold rounded">Store {idx + 1}</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => updateStoreLocation(store.id, { is_active: !store.is_active })}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          store.is_active
                            ? 'bg-green-100 text-green-700 hover:bg-green-200'
                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                      >
                        {store.is_active ? 'Active' : 'Hidden'}
                      </button>
                      <button
                        onClick={() => deleteStoreLocation(store.id)}
                        className="flex items-center gap-1 px-3 py-1 bg-red-50 text-red-600 rounded-lg text-xs font-semibold hover:bg-red-100 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Store Name</label>
                      <input
                        type="text"
                        value={store.name}
                        onChange={(e) => setStoreLocations(locs => locs.map(l => l.id === store.id ? { ...l, name: e.target.value } : l))}
                        onBlur={() => updateStoreLocation(store.id, { name: store.name })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">City</label>
                      <input
                        type="text"
                        value={store.city}
                        onChange={(e) => setStoreLocations(locs => locs.map(l => l.id === store.id ? { ...l, city: e.target.value } : l))}
                        onBlur={() => updateStoreLocation(store.id, { city: store.city })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Address</label>
                    <textarea
                      value={store.address}
                      onChange={(e) => setStoreLocations(locs => locs.map(l => l.id === store.id ? { ...l, address: e.target.value } : l))}
                      onBlur={() => updateStoreLocation(store.id, { address: store.address })}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Google Maps URL</label>
                      <input
                        type="text"
                        value={store.map_url || ''}
                        onChange={(e) => setStoreLocations(locs => locs.map(l => l.id === store.id ? { ...l, map_url: e.target.value } : l))}
                        onBlur={() => updateStoreLocation(store.id, { map_url: store.map_url })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Badge</label>
                      <input
                        type="text"
                        value={store.badge || ''}
                        onChange={(e) => setStoreLocations(locs => locs.map(l => l.id === store.id ? { ...l, badge: e.target.value } : l))}
                        onBlur={() => updateStoreLocation(store.id, { badge: store.badge })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center space-x-2 px-6 py-3 bg-[#007BFF] hover:bg-[#0056b3] text-white font-semibold rounded-lg transition-colors disabled:opacity-50"
        >
          <Save className="w-5 h-5" />
          <span>{saving ? 'Refreshing...' : 'Refresh Content'}</span>
        </button>
      </div>
    </div>
  );
}
