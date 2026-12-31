import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { uploadToCloudinary } from '../../lib/cloudinary';
import { invalidate } from '../../lib/cache';
import { Toy, ToyImage } from '../../types/toy';
import { Plus, CreditCard as Edit, Trash2, X, Upload, MoveUp, MoveDown, GripVertical } from 'lucide-react';

export default function ProductManagement() {
  const [toys, setToys] = useState<Toy[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingToy, setEditingToy] = useState<Toy | null>(null);
  const [additionalImages, setAdditionalImages] = useState<ToyImage[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    price: '',
    discount_price: '',
    age_range: '',
    age_group: '',
    description: '',
    image_url: '',
    category: '',
    features: '',
    dimensions: '',
    materials: '',
    amazon_link: '',
    flipkart_link: '',
    stock_quantity: '0',
    stock_status: 'In Stock',
    rating: '',
    review_count: '0',
    package_weight: '',
    package_length: '',
    package_width: '',
    package_height: ''
  });
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  useEffect(() => {
    fetchToys();
    fetchCategories();
  }, []);

  async function fetchToys() {
    try {
      const { data, error } = await supabase
        .from('toys')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (error) throw error;
      setToys(data || []);
    } catch (error) {
      console.error('Error fetching toys:', error);
    } finally {
      setLoading(false);
    }
  }

  async function fetchCategories() {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('name')
        .order('name');

      if (error) throw error;
      setCategories(data?.map(c => c.name) || []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  }

  async function fetchToyImages(toyId: string) {
    try {
      const { data, error } = await supabase
        .from('toy_images')
        .select('*')
        .eq('toy_id', toyId)
        .order('display_order');

      if (error) throw error;
      setAdditionalImages(data || []);
    } catch (error) {
      console.error('Error fetching toy images:', error);
    }
  }

  async function handleEdit(toy: Toy) {
    setEditingToy(toy);
    setFormData({
      name: toy.name,
      brand: toy.brand,
      price: toy.price.toString(),
      discount_price: toy.discount_price?.toString() || '',
      age_range: toy.age_range,
      age_group: toy.age_group || '',
      description: toy.description,
      image_url: toy.image_url,
      category: toy.category,
      features: Array.isArray(toy.features) ? toy.features.join('\n') : '',
      dimensions: toy.dimensions || '',
      materials: toy.materials || '',
      amazon_link: toy.amazon_link || '',
      flipkart_link: toy.flipkart_link || '',
      stock_quantity: toy.stock_quantity?.toString() || '0',
      stock_status: toy.stock_status,
      rating: toy.rating?.toString() || '',
      review_count: toy.review_count.toString(),
      package_weight: toy.package_weight?.toString() || '',
      package_length: toy.package_length?.toString() || '',
      package_width: toy.package_width?.toString() || '',
      package_height: toy.package_height?.toString() || ''
    });
    await fetchToyImages(toy.id);
    setShowForm(true);
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
      const { error } = await supabase
        .from('toys')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchToys();
    } catch (error) {
      console.error('Error deleting toy:', error);
      alert('Failed to delete product');
    }
  }

  async function handleDragReorder(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex) return;
    const reordered = [...toys];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    const withOrder = reordered.map((t, i) => ({ ...t, display_order: i }));
    setToys(withOrder);
    try {
      const updates = withOrder.map((t) =>
        supabase.from('toys').update({ display_order: t.display_order }).eq('id', t.id)
      );
      await Promise.all(updates);
      invalidate('kreedanika_cache_featured_products');
    } catch (error) {
      console.error('Error reordering products:', error);
      alert('Failed to reorder products');
      fetchToys();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const toyData = {
      name: formData.name,
      brand: formData.brand,
      price: parseFloat(formData.price),
      discount_price: formData.discount_price ? parseFloat(formData.discount_price) : null,
      age_range: formData.age_range,
      age_group: formData.age_group,
      description: formData.description,
      image_url: formData.image_url,
      category: formData.category,
      features: formData.features.split('\n').filter(f => f.trim()),
      dimensions: formData.dimensions || null,
      materials: formData.materials || null,
      amazon_link: formData.amazon_link || null,
      flipkart_link: formData.flipkart_link || null,
      stock_quantity: parseInt(formData.stock_quantity) || 0,
      stock_status: (() => {
        const qty = parseInt(formData.stock_quantity) || 0;
        if (qty <= 0) return 'Out of Stock';
        if (qty < 5) return 'Low Stock';
        return 'In Stock';
      })(),
      rating: formData.rating ? parseFloat(formData.rating) : null,
      review_count: parseInt(formData.review_count) || 0,
      package_weight: formData.package_weight ? parseFloat(formData.package_weight) : null,
      package_length: formData.package_length ? parseFloat(formData.package_length) : null,
      package_width: formData.package_width ? parseFloat(formData.package_width) : null,
      package_height: formData.package_height ? parseFloat(formData.package_height) : null
    };

    try {
      if (editingToy) {
        const { error } = await supabase
          .from('toys')
          .update(toyData)
          .eq('id', editingToy.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('toys')
          .insert([toyData]);

        if (error) throw error;
      }

      setShowForm(false);
      setEditingToy(null);
      resetForm();
      fetchToys();
    } catch (error) {
      console.error('Error saving toy:', error);
      alert('Failed to save product');
    }
  }

  async function handleImageUpload(file: File) {
    if (!file) return null;

    setUploadingImage(true);
    try {
      const url = await uploadToCloudinary(file, 'toy-store/products');
      if (!url) throw new Error('Upload returned no URL');
      return url;
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Failed to upload image');
      return null;
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size should be less than 5MB');
      return;
    }

    setImageFile(file);
    const imageUrl = await handleImageUpload(file);
    if (imageUrl) {
      setFormData({ ...formData, image_url: imageUrl });
    }
  }

  async function handleAddAdditionalImage(e: React.ChangeEvent<HTMLInputElement>) {
    if (!editingToy) {
      alert('Please save the product first before adding additional images');
      return;
    }

    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size should be less than 5MB');
      return;
    }

    const imageUrl = await handleImageUpload(file);
    if (imageUrl) {
      try {
        const { error } = await supabase
          .from('toy_images')
          .insert([{
            toy_id: editingToy.id,
            image_url: imageUrl,
            display_order: additionalImages.length
          }]);

        if (error) throw error;
        await fetchToyImages(editingToy.id);
      } catch (error) {
        console.error('Error adding image:', error);
        alert('Failed to add image');
      }
    }
    e.target.value = '';
  }

  async function handleDeleteAdditionalImage(imageId: string) {
    if (!confirm('Delete this image?')) return;

    try {
      const { error } = await supabase
        .from('toy_images')
        .delete()
        .eq('id', imageId);

      if (error) throw error;
      if (editingToy) {
        await fetchToyImages(editingToy.id);
      }
    } catch (error) {
      console.error('Error deleting image:', error);
      alert('Failed to delete image');
    }
  }

  async function handleReorderImage(imageId: string, direction: 'up' | 'down') {
    const currentIndex = additionalImages.findIndex(img => img.id === imageId);
    if (currentIndex === -1) return;

    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= additionalImages.length) return;

    const newImages = [...additionalImages];
    [newImages[currentIndex], newImages[newIndex]] = [newImages[newIndex], newImages[currentIndex]];

    try {
      const updates = newImages.map((img, index) =>
        supabase
          .from('toy_images')
          .update({ display_order: index })
          .eq('id', img.id)
      );

      await Promise.all(updates);
      if (editingToy) {
        await fetchToyImages(editingToy.id);
      }
    } catch (error) {
      console.error('Error reordering images:', error);
      alert('Failed to reorder images');
    }
  }

  function resetForm() {
    setFormData({
      name: '',
      brand: '',
      price: '',
      discount_price: '',
      age_range: '',
      age_group: '',
      description: '',
      image_url: '',
      category: '',
      features: '',
      dimensions: '',
      materials: '',
      amazon_link: '',
      flipkart_link: '',
      stock_quantity: '0',
      stock_status: 'In Stock',
      rating: '',
      review_count: '0',
      package_weight: '',
      package_length: '',
      package_width: '',
      package_height: ''
    });
    setImageFile(null);
    setAdditionalImages([]);
  }

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-4 sm:mb-6 gap-3">
        <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-[#001F3F] truncate">Product Management</h2>
        <button
          onClick={() => {
            setEditingToy(null);
            resetForm();
            setShowForm(true);
          }}
          className="flex items-center space-x-1.5 sm:space-x-2 bg-[#007BFF] text-white px-3 py-2 sm:px-6 sm:py-3 rounded-lg hover:bg-[#0056b3] transition-colors flex-shrink-0 text-sm sm:text-base"
        >
          <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
          <span>Add Product</span>
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-lg max-w-4xl w-full my-4 sm:my-8 max-h-[90vh] flex flex-col">
            <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4 flex justify-between items-center rounded-t-lg flex-shrink-0">
              <h3 className="text-lg sm:text-2xl font-bold text-[#001F3F]">
                {editingToy ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button onClick={() => { setShowForm(false); setEditingToy(null); }}>
                <X className="w-6 h-6" />
              </button>
            </div>

            <form id="product-form" onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Product Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Brand *</label>
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Price (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="0.00"
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Discount Price (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.discount_price}
                    onChange={(e) => setFormData({ ...formData, discount_price: e.target.value })}
                    placeholder="0.00"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Age Range *</label>
                  <input
                    type="text"
                    value={formData.age_range}
                    onChange={(e) => setFormData({ ...formData, age_range: e.target.value })}
                    placeholder="e.g., Ages 4+"
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Age Group</label>
                  <select
                    value={formData.age_group}
                    onChange={(e) => setFormData({ ...formData, age_group: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  >
                    <option value="">Select Age Group</option>
                    <option value="0-2">0-2 years</option>
                    <option value="3-5">3-5 years</option>
                    <option value="6-8">6-8 years</option>
                    <option value="9-12">9-12 years</option>
                    <option value="13+">13+ years</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  >
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Stock Quantity *</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.stock_quantity}
                    onChange={(e) => {
                      const qty = parseInt(e.target.value) || 0;
                      const autoStatus = qty <= 0 ? 'Out of Stock' : qty < 5 ? 'Low Stock' : 'In Stock';
                      setFormData({ ...formData, stock_quantity: e.target.value, stock_status: autoStatus });
                    }}
                    required
                    placeholder="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Auto-status: 0 = Out of Stock, 1-4 = Low Stock, 5+ = In Stock
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Stock Status (auto)</label>
                  <div className={`w-full px-4 py-2 border border-gray-300 rounded-lg font-semibold text-sm flex items-center justify-between ${
                    formData.stock_status === 'In Stock' ? 'bg-green-50 text-green-800 border-green-200' :
                    formData.stock_status === 'Low Stock' ? 'bg-yellow-50 text-yellow-800 border-yellow-200' :
                    'bg-red-50 text-red-800 border-red-200'
                  }`}>
                    <span>{formData.stock_status}</span>
                    <span className="text-xs font-normal text-gray-500">Auto from quantity</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Description *</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Features (one per line)</label>
                <textarea
                  value={formData.features}
                  onChange={(e) => setFormData({ ...formData, features: e.target.value })}
                  rows={4}
                  placeholder="Enter each feature on a new line"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Primary Image *</label>
                <div className="space-y-3">
                  <div className="flex items-center gap-4">
                    <label className="flex-1 cursor-pointer">
                      <div className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-[#007BFF] transition-colors">
                        <Upload className="w-5 h-5 text-gray-400" />
                        <span className="text-sm text-gray-600">
                          {uploadingImage ? 'Uploading...' : imageFile ? imageFile.name : 'Click to upload image'}
                        </span>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="text-xs text-gray-500">Or enter image URL manually:</div>
                  <input
                    type="url"
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    placeholder="https://example.com/image.jpg"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  />
                  {formData.image_url && (
                    <div className="mt-2">
                      <img src={formData.image_url} alt="Preview" className="w-32 h-32 object-cover rounded-lg border border-gray-200" />
                    </div>
                  )}
                </div>
              </div>

              {editingToy && (
                <div className="border-t pt-4">
                  <label className="block text-sm font-semibold text-gray-700 mb-3">Additional Images</label>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {additionalImages.map((image, index) => (
                        <div key={image.id} className="relative group">
                          <img
                            src={image.image_url}
                            alt={`Additional ${index + 1}`}
                            className="w-full h-32 object-cover rounded-lg border border-gray-200"
                          />
                          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all rounded-lg flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleReorderImage(image.id, 'up')}
                              disabled={index === 0}
                              className="opacity-0 group-hover:opacity-100 p-2 bg-white rounded-full hover:bg-gray-100 disabled:opacity-50"
                            >
                              <MoveUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReorderImage(image.id, 'down')}
                              disabled={index === additionalImages.length - 1}
                              className="opacity-0 group-hover:opacity-100 p-2 bg-white rounded-full hover:bg-gray-100 disabled:opacity-50"
                            >
                              <MoveDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAdditionalImage(image.id)}
                              className="opacity-0 group-hover:opacity-100 p-2 bg-red-500 text-white rounded-full hover:bg-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}

                      <label className="cursor-pointer">
                        <div className="w-full h-32 border-2 border-dashed border-gray-300 rounded-lg hover:border-[#007BFF] transition-colors flex items-center justify-center">
                          <div className="text-center">
                            <Plus className="w-8 h-8 text-gray-400 mx-auto mb-1" />
                            <span className="text-xs text-gray-600">Add Image</span>
                          </div>
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAddAdditionalImage}
                          disabled={uploadingImage}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}

              <div className="border-t pt-4">
                <h4 className="text-sm font-bold text-gray-800 mb-3">Shipping Package Details</h4>
                <p className="text-xs text-gray-500 mb-3">Used when creating Delhivery shipments. Weight in kilograms, dimensions in centimetres.</p>
                <div className="grid md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Weight (kg)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={formData.package_weight}
                      onChange={(e) => setFormData({ ...formData, package_weight: e.target.value })}
                      placeholder="0.5"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Length (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      value={formData.package_length}
                      onChange={(e) => setFormData({ ...formData, package_length: e.target.value })}
                      placeholder="10"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Width (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      value={formData.package_width}
                      onChange={(e) => setFormData({ ...formData, package_width: e.target.value })}
                      placeholder="10"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Height (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      value={formData.package_height}
                      onChange={(e) => setFormData({ ...formData, package_height: e.target.value })}
                      placeholder="10"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Dimensions <span className="text-gray-400 font-normal">(display only)</span></label>
                  <input
                    type="text"
                    value={formData.dimensions}
                    onChange={(e) => setFormData({ ...formData, dimensions: e.target.value })}
                    placeholder="e.g., 25 x 15 x 10 cm"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Materials</label>
                  <input
                    type="text"
                    value={formData.materials}
                    onChange={(e) => setFormData({ ...formData, materials: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Amazon Link</label>
                  <input
                    type="url"
                    value={formData.amazon_link}
                    onChange={(e) => setFormData({ ...formData, amazon_link: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Flipkart Link</label>
                  <input
                    type="url"
                    value={formData.flipkart_link}
                    onChange={(e) => setFormData({ ...formData, flipkart_link: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Rating (0-5)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    value={formData.rating}
                    onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Review Count</label>
                  <input
                    type="number"
                    value={formData.review_count}
                    onChange={(e) => setFormData({ ...formData, review_count: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                  />
                </div>
              </div>

            </form>

            <div className="bg-gray-50 px-4 sm:px-6 py-4 flex justify-end space-x-3 sm:space-x-4 border-t border-gray-200 rounded-b-lg flex-shrink-0">
              <button
                type="button"
                onClick={() => { setShowForm(false); setEditingToy(null); }}
                className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="product-form"
                className="px-6 py-2 bg-[#007BFF] text-white rounded-lg hover:bg-[#0056b3]"
              >
                {editingToy ? 'Update Product' : 'Add Product'}
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="text-xs text-gray-500 mb-3">Drag products by the handle to reorder them. This order is reflected in the featured products on your home page.</p>
      <div className="space-y-3">
        {toys.map((toy, index) => (
          <div
            key={toy.id}
            draggable
            onDragStart={() => setDraggedIndex(index)}
            onDragOver={(e) => { e.preventDefault(); setDragOverIndex(index); }}
            onDragLeave={() => setDragOverIndex(null)}
            onDrop={() => {
              if (draggedIndex !== null) handleDragReorder(draggedIndex, index);
              setDraggedIndex(null);
              setDragOverIndex(null);
            }}
            onDragEnd={() => { setDraggedIndex(null); setDragOverIndex(null); }}
            className={`bg-white rounded-lg shadow-sm border transition-all ${
              draggedIndex === index ? 'opacity-40 border-[#007BFF]' :
              dragOverIndex === index ? 'border-[#007BFF] ring-2 ring-[#007BFF] ring-opacity-30' :
              'border-gray-200 hover:shadow-md'
            }`}
          >
            <div className="flex items-stretch">
              {/* Drag handle + order */}
              <div className="flex flex-col items-center justify-center gap-1 px-3 py-4 border-r border-gray-100 bg-gray-50 rounded-l-lg min-w-[56px] cursor-grab active:cursor-grabbing">
                <GripVertical className="w-4 h-4 text-gray-400" />
                <span className="text-xs font-medium text-gray-400">#{index + 1}</span>
              </div>

              {/* Product info */}
              <div className="flex-1 p-4 lg:p-5">
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                  {/* Image + name */}
                  <div className="flex items-center gap-4 lg:w-[320px] lg:flex-shrink-0">
                    <img
                      src={toy.image_url}
                      alt={toy.name}
                      className="w-16 h-16 lg:w-20 lg:h-20 object-cover rounded-lg flex-shrink-0 border border-gray-100"
                    />
                    <div className="min-w-0">
                      <h3 className="font-semibold text-gray-900 text-base truncate">{toy.name}</h3>
                      <p className="text-sm text-gray-500 mt-0.5">{toy.brand}</p>
                    </div>
                  </div>

                  {/* Details grid */}
                  <div className="flex-1 grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-2">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">Category</span>
                      <p className="text-sm text-gray-800 mt-0.5">{toy.category || '-'}</p>
                    </div>
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">Age Group</span>
                      <p className="text-sm text-gray-800 mt-0.5">{toy.age_group || '-'}</p>
                    </div>
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">Price</span>
                      <div className="mt-0.5">
                        {toy.discount_price ? (
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-sm font-semibold text-gray-900">₹{toy.discount_price}</span>
                            <span className="text-xs text-gray-400 line-through">₹{toy.price}</span>
                          </div>
                        ) : (
                          <span className="text-sm font-semibold text-gray-900">₹{toy.price}</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">Stock</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={`inline-block px-2 py-0.5 text-xs font-semibold rounded-full ${
                          toy.stock_status === 'In Stock' ? 'bg-green-100 text-green-800' :
                          toy.stock_status === 'Low Stock' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {toy.stock_status}
                        </span>
                        {typeof toy.stock_quantity === 'number' && (
                          <span className="text-xs text-gray-500">({toy.stock_quantity})</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col items-center justify-center gap-2 px-4 py-4 border-l border-gray-100">
                <button
                  onClick={() => handleEdit(toy)}
                  className="inline-flex items-center justify-center w-9 h-9 bg-[#007BFF] text-white rounded-lg hover:bg-[#0056b3] transition-colors"
                  aria-label="Edit"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(toy.id)}
                  className="inline-flex items-center justify-center w-9 h-9 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                  aria-label="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
