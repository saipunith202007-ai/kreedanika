import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Image, Video } from 'lucide-react';

interface CustomPageProps {
  slug: string;
}

interface PageData {
  id: string;
  title: string;
  content: string;
  meta_description: string;
  use_page_builder: boolean;
}

interface PageSection {
  id: string;
  section_type: string;
  section_data: any;
  is_visible: boolean;
}

export default function CustomPage({ slug }: CustomPageProps) {
  const [page, setPage] = useState<PageData | null>(null);
  const [sections, setSections] = useState<PageSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    loadPage();
  }, [slug]);

  async function loadPage() {
    setLoading(true);
    setNotFound(false);

    try {
      const { data, error } = await supabase
        .from('custom_pages')
        .select('id, title, content, meta_description, use_page_builder')
        .eq('slug', slug)
        .eq('is_visible', true)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setPage(data);

        if (data.use_page_builder) {
          const { data: sectionsData } = await supabase
            .from('page_sections')
            .select('*')
            .eq('page_id', data.id)
            .eq('is_visible', true)
            .order('display_order');

          if (sectionsData) {
            setSections(sectionsData);
          }
        }
      } else {
        setNotFound(true);
      }
    } catch (error) {
      console.error('Error loading page:', error);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }

  function renderSection(section: PageSection) {
    const data = section.section_data;

    switch (section.section_type) {
      case 'hero':
        return (
          <div className="bg-white border-4 border-[#FFD700] p-16 rounded-3xl text-center shadow-xl">
            <h2 className="text-5xl font-display font-bold mb-6 text-[#001F3F]">{data.title || 'Title'}</h2>
            <p className="text-2xl mb-8 text-gray-600">{data.subtitle || 'Subtitle'}</p>
            {data.buttonText && (
              <button className="px-8 py-4 bg-[#FF6B35] hover:bg-[#E85A2A] text-white rounded-xl font-display font-bold text-lg hover:scale-105 transition-all shadow-lg">
                {data.buttonText}
              </button>
            )}
          </div>
        );

      case 'text':
        return (
          <div className={`bg-white border-2 border-[#FFD700] p-12 rounded-3xl shadow-xl text-${data.textAlign || 'left'}`}>
            <h3 className="text-3xl font-display font-bold text-[#001F3F] mb-6">{data.heading || 'Heading'}</h3>
            <p className="text-gray-700 text-lg leading-relaxed whitespace-pre-wrap">{data.content || 'Content'}</p>
          </div>
        );

      case 'image_text':
        return (
          <div className="bg-white border-2 border-[#FFD700] p-12 rounded-3xl shadow-xl">
            <div className={`flex ${data.imagePosition === 'right' ? 'flex-row-reverse' : 'flex-row'} gap-12 items-center`}>
              <div className="flex-1">
                {data.imageUrl ? (
                  <img src={data.imageUrl} alt={data.heading} className="w-full h-80 object-cover rounded-2xl shadow-lg" />
                ) : (
                  <div className="w-full h-80 bg-gray-100 rounded-2xl flex items-center justify-center">
                    <Image className="w-16 h-16 text-gray-400" />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <h3 className="text-3xl font-display font-bold text-[#001F3F] mb-6">{data.heading || 'Heading'}</h3>
                <p className="text-gray-700 text-lg leading-relaxed">{data.content || 'Content'}</p>
              </div>
            </div>
          </div>
        );

      case 'features':
        return (
          <div className="bg-white border-2 border-[#FFD700] p-12 rounded-3xl shadow-xl">
            <h3 className="text-3xl font-display font-bold text-[#001F3F] mb-10 text-center">{data.heading || 'Features'}</h3>
            <div className="grid md:grid-cols-2 gap-8">
              {(data.features || []).map((feature: any, idx: number) => (
                <div key={idx} className="p-8 bg-gray-50 border-2 border-[#FF6B35] rounded-2xl shadow-lg">
                  <h4 className="font-display font-bold text-xl text-[#001F3F] mb-4">{feature.title}</h4>
                  <p className="text-gray-700 font-semibold leading-relaxed">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        );

      case 'video':
        return (
          <div className="bg-white border-2 border-[#FFD700] p-12 rounded-3xl shadow-xl">
            {data.heading && (
              <h3 className="text-3xl font-display font-bold text-[#001F3F] mb-8 text-center">{data.heading}</h3>
            )}
            {data.videoUrl ? (
              <video
                src={data.videoUrl}
                className="w-full max-h-[32rem] object-contain rounded-2xl shadow-lg bg-black"
                autoPlay={data.autoplay}
                controls={data.controls !== false}
                loop={data.loop}
                muted={data.muted || data.autoplay}
                playsInline
              />
            ) : (
              <div className="w-full h-64 bg-gray-100 rounded-2xl flex items-center justify-center">
                <Video className="w-16 h-16 text-gray-400" />
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-600 text-lg">Loading...</div>
      </div>
    );
  }

  if (notFound || !page) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border-2 border-[#FFD700] p-8 rounded-3xl shadow-xl text-center">
          <h2 className="text-4xl font-display font-bold text-[#001F3F] mb-4">Page Not Found</h2>
          <p className="text-gray-600 text-lg font-semibold">The page you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  if (page.use_page_builder && sections.length > 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="space-y-8">
          {sections.map((section) => (
            <div key={section.id}>
              {renderSection(section)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h2 className="text-4xl font-display font-bold text-[#001F3F] mb-6">{page.title}</h2>
      <div className="bg-white border-2 border-[#FFD700] p-8 rounded-3xl shadow-xl">
        <div className="text-gray-700 text-lg font-semibold leading-relaxed whitespace-pre-wrap">
          {page.content}
        </div>
      </div>
    </div>
  );
}
