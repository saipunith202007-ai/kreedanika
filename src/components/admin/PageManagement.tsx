import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Plus, CreditCard as Edit2, Trash2, Eye, EyeOff, Save, X, FileText, Navigation, Paintbrush } from 'lucide-react';
import VisualPageBuilder from './VisualPageBuilder';

interface CustomPage {
  id: string;
  slug: string;
  title: string;
  nav_label: string;
  content: string;
  is_visible: boolean;
  display_order: number;
  show_in_nav: boolean;
  meta_description: string;
  use_page_builder: boolean;
  is_system?: boolean;
  edit_route?: string;
}

const systemPages = [
  {
    id: 'home',
    slug: '',
    title: 'Home',
    nav_label: 'Home',
    content: 'Homepage with carousel and product grid',
    is_visible: true,
    display_order: 1,
    show_in_nav: true,
    meta_description: 'Welcome to Kreedanika Toy Store',
    use_page_builder: false,
    is_system: true,
    edit_route: 'content'
  },
  {
    id: 'all-toys',
    slug: 'toys',
    title: 'All Toys',
    nav_label: 'All Toys',
    content: 'Browse all available toys',
    is_visible: true,
    display_order: 2,
    show_in_nav: true,
    meta_description: 'Browse our complete collection of toys',
    use_page_builder: false,
    is_system: true,
    edit_route: 'products'
  },
  {
    id: 'categories',
    slug: 'categories',
    title: 'Categories',
    nav_label: 'Categories',
    content: 'Browse toys by category',
    is_visible: true,
    display_order: 3,
    show_in_nav: true,
    meta_description: 'Browse toys by category',
    use_page_builder: false,
    is_system: true,
    edit_route: 'categories'
  },
  {
    id: 'about',
    slug: 'about',
    title: 'About Us',
    nav_label: 'About',
    content: 'Learn more about our toy store',
    is_visible: true,
    display_order: 5,
    show_in_nav: true,
    meta_description: 'Learn about our mission and values',
    use_page_builder: false,
    is_system: true,
    edit_route: 'content'
  },
  {
    id: 'terms',
    slug: 'terms',
    title: 'Terms of Service',
    nav_label: 'Terms',
    content: 'Terms and conditions for using our store',
    is_visible: true,
    display_order: 6,
    show_in_nav: true,
    meta_description: 'Terms of Service for Kreedanika',
    use_page_builder: false,
    is_system: true,
    edit_route: 'content'
  },
  {
    id: 'store',
    slug: 'store',
    title: 'Store Locator',
    nav_label: 'Store',
    content: 'Find our retail store locations',
    is_visible: true,
    display_order: 7,
    show_in_nav: true,
    meta_description: 'Find Kreedanika retail stores near you',
    use_page_builder: false,
    is_system: true,
    edit_route: 'content'
  }
];

interface PageManagementProps {
  onNavigate?: (tab: 'products' | 'categories' | 'content' | 'pages' | 'carousel') => void;
}

export default function PageManagement({ onNavigate }: PageManagementProps) {
  const [customPages, setCustomPages] = useState<CustomPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPage, setEditingPage] = useState<CustomPage | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [message, setMessage] = useState('');
  const [builderPageId, setBuilderPageId] = useState<string | null>(null);
  const [builderPageTitle, setBuilderPageTitle] = useState('');

  const allPages = [...systemPages, ...customPages].sort((a, b) => a.display_order - b.display_order);

  const emptyPage: CustomPage = {
    id: '',
    slug: '',
    title: '',
    nav_label: '',
    content: '',
    is_visible: true,
    display_order: 0,
    show_in_nav: true,
    meta_description: '',
    use_page_builder: false,
  };

  useEffect(() => {
    loadPages();
  }, []);

  if (builderPageId) {
    return (
      <VisualPageBuilder
        pageId={builderPageId}
        pageTitle={builderPageTitle}
        onBack={() => {
          setBuilderPageId(null);
          setBuilderPageTitle('');
          loadPages();
        }}
      />
    );
  }

  async function loadPages() {
    try {
      const { data, error } = await supabase
        .from('custom_pages')
        .select('*')
        .order('display_order');

      if (error) throw error;
      if (data) setCustomPages(data);
    } catch (error) {
      console.error('Error loading pages:', error);
      showMessage('Error loading pages', true);
    } finally {
      setLoading(false);
    }
  }

  function showMessage(msg: string, isError = false) {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  }

  async function handleSavePage(page: CustomPage) {
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!page.slug || !page.title || !page.nav_label) {
        showMessage('Please fill in all required fields', true);
        return;
      }

      // Validate slug format (lowercase, hyphens only)
      const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
      if (!slugRegex.test(page.slug)) {
        showMessage('Slug must be lowercase with hyphens only (e.g., my-new-page)', true);
        return;
      }

      if (page.id) {
        const { error } = await supabase
          .from('custom_pages')
          .update({
            slug: page.slug,
            title: page.title,
            nav_label: page.nav_label,
            content: page.content,
            is_visible: page.is_visible,
            display_order: page.display_order,
            show_in_nav: page.show_in_nav,
            meta_description: page.meta_description,
            updated_at: new Date().toISOString(),
          })
          .eq('id', page.id);

        if (error) throw error;
        showMessage('Page updated successfully!');
      } else {
        const { error } = await supabase
          .from('custom_pages')
          .insert({
            slug: page.slug,
            title: page.title,
            nav_label: page.nav_label,
            content: page.content,
            is_visible: page.is_visible,
            display_order: page.display_order,
            show_in_nav: page.show_in_nav,
            meta_description: page.meta_description,
            created_by: session?.user.id,
          });

        if (error) throw error;
        showMessage('Page created successfully!');
      }

      setEditingPage(null);
      setIsCreating(false);
      loadPages();
    } catch (error: any) {
      console.error('Error saving page:', error);
      if (error.code === '23505') {
        showMessage('A page with this slug already exists', true);
      } else {
        showMessage('Error saving page', true);
      }
    }
  }

  async function handleDeletePage(id: string) {
    if (!confirm('Are you sure you want to delete this page? This cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('custom_pages')
        .delete()
        .eq('id', id);

      if (error) throw error;
      showMessage('Page deleted successfully!');
      loadPages();
    } catch (error) {
      console.error('Error deleting page:', error);
      showMessage('Error deleting page', true);
    }
  }

  async function toggleVisibility(id: string, currentValue: boolean) {
    try {
      const { error } = await supabase
        .from('custom_pages')
        .update({ is_visible: !currentValue, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      loadPages();
    } catch (error) {
      console.error('Error toggling visibility:', error);
    }
  }

  if (loading) {
    return <div className="p-8 text-center">Loading pages...</div>;
  }

  if (isCreating || editingPage) {
    const currentPage = editingPage || emptyPage;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-[#001F3F]">
            {isCreating ? 'Create New Page' : 'Edit Page'}
          </h2>
          <button
            onClick={() => {
              setIsCreating(false);
              setEditingPage(null);
            }}
            className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-800"
          >
            <X className="w-5 h-5" />
            <span>Cancel</span>
          </button>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              <strong>Tip:</strong> The slug is used in the URL (e.g., /page/my-slug). Use lowercase letters and hyphens only.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Page Slug (URL) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={currentPage.slug}
                onChange={(e) => {
                  const page = isCreating ? { ...emptyPage, slug: e.target.value } : { ...editingPage!, slug: e.target.value };
                  isCreating ? setEditingPage(page) : setEditingPage(page);
                }}
                placeholder="my-new-page"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">URL will be: /page/{currentPage.slug || 'my-new-page'}</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Navigation Label <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={currentPage.nav_label}
                onChange={(e) => {
                  const page = isCreating ? { ...emptyPage, nav_label: e.target.value } : { ...editingPage!, nav_label: e.target.value };
                  isCreating ? setEditingPage(page) : setEditingPage(page);
                }}
                placeholder="What shows in menu"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Page Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={currentPage.title}
              onChange={(e) => {
                const page = isCreating ? { ...emptyPage, title: e.target.value } : { ...editingPage!, title: e.target.value };
                isCreating ? setEditingPage(page) : setEditingPage(page);
              }}
              placeholder="Page Title"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Page Content
            </label>
            <textarea
              value={currentPage.content}
              onChange={(e) => {
                const page = isCreating ? { ...emptyPage, content: e.target.value } : { ...editingPage!, content: e.target.value };
                isCreating ? setEditingPage(page) : setEditingPage(page);
              }}
              rows={12}
              placeholder="Enter your page content here..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent font-mono text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Meta Description (SEO)
            </label>
            <textarea
              value={currentPage.meta_description}
              onChange={(e) => {
                const page = isCreating ? { ...emptyPage, meta_description: e.target.value } : { ...editingPage!, meta_description: e.target.value };
                isCreating ? setEditingPage(page) : setEditingPage(page);
              }}
              rows={2}
              placeholder="Brief description for search engines"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Display Order
              </label>
              <input
                type="number"
                value={currentPage.display_order}
                onChange={(e) => {
                  const page = isCreating ? { ...emptyPage, display_order: parseInt(e.target.value) || 0 } : { ...editingPage!, display_order: parseInt(e.target.value) || 0 };
                  isCreating ? setEditingPage(page) : setEditingPage(page);
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF] focus:border-transparent"
              />
            </div>

            <div className="space-y-3">
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={currentPage.show_in_nav}
                  onChange={(e) => {
                    const page = isCreating ? { ...emptyPage, show_in_nav: e.target.checked } : { ...editingPage!, show_in_nav: e.target.checked };
                    isCreating ? setEditingPage(page) : setEditingPage(page);
                  }}
                  className="w-4 h-4 text-[#007BFF] border-gray-300 rounded focus:ring-[#007BFF]"
                />
                <span className="text-sm font-semibold text-gray-700">Show in Navigation Menu</span>
              </label>

              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={currentPage.is_visible}
                  onChange={(e) => {
                    const page = isCreating ? { ...emptyPage, is_visible: e.target.checked } : { ...editingPage!, is_visible: e.target.checked };
                    isCreating ? setEditingPage(page) : setEditingPage(page);
                  }}
                  className="w-4 h-4 text-[#007BFF] border-gray-300 rounded focus:ring-[#007BFF]"
                />
                <span className="text-sm font-semibold text-gray-700">Page is Visible</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => handleSavePage(isCreating ? { ...emptyPage, ...editingPage } : editingPage!)}
              className="flex items-center space-x-2 px-6 py-3 bg-[#007BFF] hover:bg-[#0056b3] text-white font-semibold rounded-lg transition-colors"
            >
              <Save className="w-5 h-5" />
              <span>{isCreating ? 'Create Page' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-[#001F3F]">Page Management</h2>
        <div className="flex items-center space-x-4">
          {message && (
            <div className={`px-4 py-2 rounded-lg ${message.includes('Error') ? 'bg-red-50 border border-red-200 text-red-700' : 'bg-green-50 border border-green-200 text-green-700'}`}>
              {message}
            </div>
          )}
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center space-x-2 px-6 py-3 bg-[#007BFF] hover:bg-[#0056b3] text-white font-semibold rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span>New Page</span>
          </button>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <strong>Page Overview:</strong> Manage all your website pages. System pages can be edited through their respective admin sections. Custom pages can be fully customized here.
        </p>
      </div>

      {allPages.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-700 mb-2">No Custom Pages Yet</h3>
          <p className="text-gray-600 mb-6">Create your first custom page to get started!</p>
          <button
            onClick={() => setIsCreating(true)}
            className="inline-flex items-center space-x-2 px-6 py-3 bg-[#007BFF] hover:bg-[#0056b3] text-white font-semibold rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span>Create Page</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-3">System Pages</h3>
            <div className="grid gap-4">
              {systemPages.map((page) => (
                <div key={page.id} className="bg-gradient-to-r from-blue-50 to-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-xl font-bold text-[#001F3F]">{page.title}</h3>
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded">
                          SYSTEM
                        </span>
                        {page.show_in_nav && (
                          <span className="flex items-center space-x-1 px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded">
                            <Navigation className="w-3 h-3" />
                            <span>In Nav</span>
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mb-1">
                        <strong>URL:</strong> /{page.slug || 'home'}
                      </p>
                      <p className="text-sm text-gray-600 mb-1">
                        <strong>Description:</strong> {page.content}
                      </p>
                    </div>

                    <div className="flex items-center space-x-2">
                      {page.edit_route && (
                        <button
                          onClick={() => {
                            if (onNavigate) {
                              onNavigate(page.edit_route as any);
                            } else {
                              showMessage(`To edit this page, go to the "${page.edit_route.charAt(0).toUpperCase() + page.edit_route.slice(1)}" section in the admin menu`);
                            }
                          }}
                          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
                          title="Edit in respective section"
                        >
                          <Edit2 className="w-4 h-4" />
                          <span>Edit Content</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {customPages.length > 0 && (
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-3">Custom Pages</h3>
              <div className="grid gap-4">
                {customPages.map((page) => (
                  <div key={page.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-xl font-bold text-[#001F3F]">{page.title}</h3>
                          <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-semibold rounded">
                            CUSTOM
                          </span>
                          {page.show_in_nav && (
                            <span className="flex items-center space-x-1 px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded">
                              <Navigation className="w-3 h-3" />
                              <span>In Nav</span>
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mb-1">
                          <strong>URL:</strong> /page/{page.slug}
                        </p>
                        <p className="text-sm text-gray-600 mb-1">
                          <strong>Nav Label:</strong> {page.nav_label}
                        </p>
                        <p className="text-sm text-gray-600">
                          <strong>Order:</strong> {page.display_order}
                        </p>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => {
                            setBuilderPageId(page.id);
                            setBuilderPageTitle(page.title);
                          }}
                          className="flex items-center space-x-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors font-semibold"
                          title="Visual Page Builder"
                        >
                          <Paintbrush className="w-4 h-4" />
                          <span>Page Builder</span>
                        </button>
                        <button
                          onClick={() => toggleVisibility(page.id, page.is_visible)}
                          className={`p-2 rounded-lg transition-colors ${
                            page.is_visible
                              ? 'bg-green-100 text-green-700 hover:bg-green-200'
                              : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                          }`}
                          title={page.is_visible ? 'Visible' : 'Hidden'}
                        >
                          {page.is_visible ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                        </button>
                        <button
                          onClick={() => setEditingPage(page)}
                          className="p-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                          title="Edit Settings"
                        >
                          <Edit2 className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeletePage(page.id)}
                          className="p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
