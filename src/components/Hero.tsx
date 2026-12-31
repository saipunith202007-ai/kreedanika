import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { getCached, setCached, invalidate } from '../lib/cache';
import EditableElement from './EditableElement';
import { useEditMode } from '../contexts/EditModeContext';

interface HeroContent {
  title: string;
  subtitle: string;
  content: string;
  button_text: string;
  button_link: string;
  is_visible: boolean;
  image_url: string;
  media_type: string;
}

export default function Hero() {
  const navigate = useNavigate();
  const { isEditMode } = useEditMode();
  const [content, setContent] = useState<HeroContent>({
    title: 'Discover Premium Toys for 2025 Holidays',
    subtitle: 'Quality Gifts That Inspire Joy & Imagination',
    content: '',
    button_text: 'Explore Collection',
    button_link: '',
    is_visible: true,
    image_url: '',
    media_type: 'image',
  });
  const [sectionId, setSectionId] = useState<string>('');

  useEffect(() => {
    loadContent();
  }, []);

  async function loadContent() {
    const cacheKey = 'kreedanika_cache_hero_section';
    const cached = getCached<any>(cacheKey);
    if (cached) {
      setSectionId(cached.id);
      setContent({
        title: cached.title || content.title,
        subtitle: cached.subtitle || content.subtitle,
        content: cached.content || content.content,
        button_text: cached.button_text || content.button_text,
        button_link: cached.button_link || '',
        is_visible: cached.is_visible,
        image_url: cached.image_url || '',
        media_type: cached.media_type || 'image',
      });
      return;
    }
    const { data } = await supabase
      .from('homepage_sections')
      .select('*')
      .eq('section_type', 'hero')
      .maybeSingle();

    if (data) {
      setCached(cacheKey, data, 10 * 60 * 1000);
      setSectionId(data.id);
      setContent({
        title: data.title || content.title,
        subtitle: data.subtitle || content.subtitle,
        content: data.content || content.content,
        button_text: data.button_text || content.button_text,
        button_link: data.button_link || '',
        is_visible: data.is_visible,
        image_url: data.image_url || '',
        media_type: data.media_type || 'image',
      });
    }
  }

  async function updateField(field: keyof HeroContent, value: string) {
    if (!sectionId) return;

    const { error } = await supabase
      .from('homepage_sections')
      .update({ [field]: value })
      .eq('id', sectionId);

    if (!error) {
      setContent(prev => ({ ...prev, [field]: value }));
      invalidate('kreedanika_cache_hero_section');
    }
  }

  if (!content.is_visible) {
    return null;
  }

  const hasMedia = content.image_url && content.image_url.trim() !== '';
  const isVideo = content.media_type === 'video' && hasMedia;

  return (
    <div className="relative">
      {/* Background media */}
      {hasMedia && (
        <div className="absolute inset-0 overflow-hidden">
          {isVideo ? (
            <video
              src={content.image_url}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <img
              src={content.image_url}
              alt=""
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#001F3F]/85 via-[#001F3F]/60 to-[#001F3F]/30" />
        </div>
      )}

      <div className={`max-w-7xl mx-auto px-4 py-16 ${hasMedia ? 'relative' : ''}`}>
        <div className={`w-full ${hasMedia ? 'max-w-4xl' : 'bg-white border-4 border-[#FFD700] p-12 rounded-3xl shadow-xl animate-fade-in'}`}>
          <EditableElement
            id="hero-title"
            type="heading"
            value={content.title}
            onSave={(value) => updateField('title', value)}
          >
            <h2 className={`text-4xl sm:text-5xl font-display font-bold mb-6 leading-tight ${hasMedia ? 'text-white' : 'text-[#001F3F]'}`}>
              {content.title}
            </h2>
          </EditableElement>
          <EditableElement
            id="hero-subtitle"
            type="text"
            value={content.subtitle}
            onSave={(value) => updateField('subtitle', value)}
          >
            <p className={`text-xl mb-8 font-semibold ${hasMedia ? 'text-gray-100' : 'text-gray-600'}`}>
              {content.subtitle}
            </p>
          </EditableElement>
          {content.button_text && (
            <EditableElement
              id="hero-button"
              type="text"
              value={content.button_text}
              onSave={(value) => updateField('button_text', value)}
            >
              <button
                onClick={() => navigate(content.button_link || '/shop')}
                className="bg-[#FF6B35] hover:bg-[#E85A2A] text-white font-display font-bold px-8 py-4 rounded-xl transition-all shadow-lg hover:scale-105"
              >
                {content.button_text}
              </button>
            </EditableElement>
          )}
        </div>
      </div>
    </div>
  );
}
