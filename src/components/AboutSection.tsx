import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import EditableElement from './EditableElement';
import { useEditMode } from '../contexts/EditModeContext';

interface AboutContent {
  title: string;
  paragraph1: string;
  paragraph2: string;
  paragraph3: string;
}

interface ContentItem {
  id: string;
  key: string;
  value: string;
}

export default function AboutSection() {
  const { isEditMode } = useEditMode();
  const [content, setContent] = useState<AboutContent>({
    title: 'About Kreedanika',
    paragraph1: 'Kreedanika is your premier destination for high-quality toys that inspire creativity, learning, and endless fun. We carefully curate our collection to ensure every product meets the highest standards of safety, durability, and educational value.',
    paragraph2: 'Our mission is to help parents and educators find the perfect toys that support children\'s development while providing hours of entertainment. From interactive tech toys to classic building sets, we offer something special for every age and interest.',
    paragraph3: 'Founded in 2025, we\'re committed to making toy shopping easy, trustworthy, and enjoyable for families around the world.',
  });
  const [contentIds, setContentIds] = useState<Record<string, string>>({});

  useEffect(() => {
    loadContent();
  }, []);

  async function loadContent() {
    const { data } = await supabase
      .from('site_content')
      .select('*')
      .eq('section', 'about');

    if (data && data.length > 0) {
      const contentMap: any = {};
      const ids: Record<string, string> = {};

      data.forEach((item: ContentItem) => {
        contentMap[item.key] = item.value;
        ids[item.key] = item.id;
      });

      setContentIds(ids);
      setContent({
        title: contentMap.title || content.title,
        paragraph1: contentMap.paragraph1 || content.paragraph1,
        paragraph2: contentMap.paragraph2 || content.paragraph2,
        paragraph3: contentMap.paragraph3 || content.paragraph3,
      });
    }
  }

  async function updateField(key: keyof AboutContent, value: string) {
    const id = contentIds[key];
    if (!id) return;

    const { error } = await supabase
      .from('site_content')
      .update({ value })
      .eq('id', id);

    if (!error) {
      setContent(prev => ({ ...prev, [key]: value }));
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <div className="bg-white border-2 border-[#FFD700] p-10 rounded-3xl shadow-xl">
        <EditableElement
          id="about-title"
          type="heading"
          value={content.title}
          onSave={(value) => updateField('title', value)}
        >
          <h2 className="text-4xl font-display font-bold text-[#001F3F] mb-8">{content.title}</h2>
        </EditableElement>
        <div className="space-y-6 text-lg text-gray-700 leading-relaxed font-semibold">
          <EditableElement
            id="about-p1"
            type="textarea"
            value={content.paragraph1}
            onSave={(value) => updateField('paragraph1', value)}
          >
            <p>{content.paragraph1}</p>
          </EditableElement>
          <EditableElement
            id="about-p2"
            type="textarea"
            value={content.paragraph2}
            onSave={(value) => updateField('paragraph2', value)}
          >
            <p>{content.paragraph2}</p>
          </EditableElement>
          <EditableElement
            id="about-p3"
            type="textarea"
            value={content.paragraph3}
            onSave={(value) => updateField('paragraph3', value)}
          >
            <p>{content.paragraph3}</p>
          </EditableElement>
        </div>
      </div>
    </div>
  );
}
