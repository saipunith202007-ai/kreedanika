import { useEffect, useState } from 'react';
import { Filter, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Toy } from '../types/toy';
import ProductCard from './ProductCard';
import FilterSidebar from './FilterSidebar';
import { cachedFetch, invalidate } from '../lib/cache';

const TOYS_CACHE_KEY = 'kreedanika_cache_toys';
const CATEGORIES_CACHE_KEY = 'kreedanika_cache_categories';
const TOYS_TTL = 5 * 60 * 1000;

interface ProductGridProps {
  category?: string;
  initialAgeGroup?: string;
  searchTerm?: string;
}

export default function ProductGrid({ category = 'all', initialAgeGroup, searchTerm = '' }: ProductGridProps) {
  const [toys, setToys] = useState<Toy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedAgeGroups, setSelectedAgeGroups] = useState<string[]>([]);
  const [selectedPriceRanges, setSelectedPriceRanges] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [allToys, setAllToys] = useState<Toy[]>([]);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (category && category !== 'all') {
      const decodedCategory = decodeURIComponent(category);
      console.log('Category from URL:', category);
      console.log('Decoded category:', decodedCategory);
      setSelectedCategories([decodedCategory]);
    } else {
      setSelectedCategories([]);
    }
  }, [category]);

  useEffect(() => {
    console.log('initialAgeGroup prop received:', initialAgeGroup);
    if (initialAgeGroup && initialAgeGroup !== 'all') {
      console.log('Setting selected age groups to:', [initialAgeGroup]);
      setSelectedAgeGroups([initialAgeGroup]);
    }
  }, [initialAgeGroup]);

  // Fetch toys whenever filters change
  useEffect(() => {
    // Wait a tick to ensure all state updates are processed
    const timeoutId = setTimeout(() => {
      fetchToys();
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [selectedCategories, selectedAgeGroups, selectedPriceRanges, searchTerm]);

  async function fetchCategories() {
    try {
      const categoryNames = await cachedFetch<string[]>(CATEGORIES_CACHE_KEY, async () => {
        const { data, error } = await supabase
          .from('categories')
          .select('name')
          .order('name');
        if (error) throw error;
        return data?.map(cat => cat.name) || [];
      }, TOYS_TTL);
      setCategories(categoryNames);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  }

  function matchesPriceRange(price: number, range: string): boolean {
    switch (range) {
      case '0-999':
        return price >= 0 && price <= 999;
      case '1000-1999':
        return price >= 1000 && price <= 1999;
      case '2000-2999':
        return price >= 2000 && price <= 2999;
      case '3000-3999':
        return price >= 3000 && price <= 3999;
      case '4000-plus':
        return price >= 4000;
      default:
        return true;
    }
  }

  function matchesAgeGroup(toyAgeGroup: string, filterValue: string): boolean {
    const toyAge = toyAgeGroup.toLowerCase().trim();

    const ageMap: Record<string, string[]> = {
      '0-6-months': ['0-2'],
      '6-18-months': ['0-2'],
      '18-36-months': ['0-2'],
      '3-5-years': ['3-5'],
      '6-8-years': ['6-8'],
      '9-11-years': ['9-12'],
      '12-plus-years': ['9-12'],
    };

    const mappedAges = ageMap[filterValue.toLowerCase()] || [];
    console.log('Age filter:', { toyAge, filterValue, mappedAges });
    const matches = mappedAges.some(age => toyAge === age);
    console.log('Age match result:', matches);
    return matches;
  }

  async function fetchToys() {
    try {
      setLoading(true);
      const allToys = await cachedFetch<Toy[]>(TOYS_CACHE_KEY, async () => {
        const { data, error } = await supabase
          .from('toys')
          .select(`
            id, name, brand, price, discount_price, image_url, category, age_group, age_range, description, stock_status, stock_quantity, display_order,
            images:toy_images(id, image_url, display_order)
          `)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Supabase error:', error);
          throw error;
        }

        let toys = data || [];

        if (toys.length > 0) {
          const toyIds = toys.map(t => t.id);
          const { data: reviewsData, error: reviewsError } = await supabase
            .from('reviews')
            .select('toy_id, rating')
            .in('toy_id', toyIds)
            .eq('is_approved', true);

          if (!reviewsError && reviewsData) {
            const ratingMap = new Map<string, { sum: number; count: number }>();
            for (const r of reviewsData) {
              const existing = ratingMap.get(r.toy_id) || { sum: 0, count: 0 };
              existing.sum += r.rating;
              existing.count += 1;
              ratingMap.set(r.toy_id, existing);
            }
            toys = toys.map(toy => {
              const stats = ratingMap.get(toy.id);
              if (!stats || stats.count === 0) return toy;
              return {
                ...toy,
                rating: Math.round((stats.sum / stats.count) * 10) / 10,
                review_count: stats.count,
              };
            });
          }
        }

        return toys;
      }, TOYS_TTL);

      let filteredToys = allToys;

      // Apply search filter
      if (searchTerm.trim()) {
        const searchLower = searchTerm.toLowerCase().trim();
        filteredToys = filteredToys.filter(toy => {
          const nameMatch = toy.name?.toLowerCase().includes(searchLower);
          const brandMatch = toy.brand?.toLowerCase().includes(searchLower);
          const categoryMatch = toy.category?.toLowerCase().includes(searchLower);
          const descriptionMatch = toy.description?.toLowerCase().includes(searchLower);
          return nameMatch || brandMatch || categoryMatch || descriptionMatch;
        });
      }

      // Apply category filter
      if (selectedCategories.length > 0) {
        console.log('Selected categories for filtering:', selectedCategories);
        filteredToys = filteredToys.filter(toy => {
          if (!toy.category) return false;
          const match = selectedCategories.some(selectedCat => {
            const toyCategory = toy.category.toLowerCase().trim();
            const selectedCategory = selectedCat.toLowerCase().trim();
            console.log(`Comparing toy category "${toyCategory}" with selected "${selectedCategory}"`);
            return toyCategory === selectedCategory;
          });
          return match;
        });
        console.log('Toys after category filter:', filteredToys.length);
      }

      // Apply age group filter
      if (selectedAgeGroups.length > 0) {
        console.log('Filtering by age groups:', selectedAgeGroups);
        filteredToys = filteredToys.filter(toy => {
          if (!toy.age_group || toy.age_group.trim() === '') {
            return false;
          }
          return selectedAgeGroups.some(ageRange => matchesAgeGroup(toy.age_group, ageRange));
        });
        console.log('Toys after age filter:', filteredToys.length);
      }

      // Apply price range filter
      if (selectedPriceRanges.length > 0) {
        filteredToys = filteredToys.filter(toy => {
          const price = toy.discount_price || toy.price;
          return selectedPriceRanges.some(range => matchesPriceRange(price, range));
        });
      }

      setAllToys(allToys);
      setToys(filteredToys);
      setError(null);
    } catch (error) {
      console.error('Error fetching toys:', error);
      setError(error instanceof Error ? error.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }

  const activeFilterCount = selectedCategories.length + selectedAgeGroups.length + selectedPriceRanges.length;

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-4 sm:py-12">
      <div className="flex gap-8">
        {/* Desktop Sidebar - Filters */}
        <div className="hidden lg:block">
          <FilterSidebar
            categories={categories}
            ageGroups={[]}
            selectedCategories={selectedCategories}
            selectedAgeGroups={selectedAgeGroups}
            selectedPriceRanges={selectedPriceRanges}
            onCategoryChange={setSelectedCategories}
            onAgeGroupChange={setSelectedAgeGroups}
            onPriceRangeChange={setSelectedPriceRanges}
          />
        </div>

        {/* Mobile Filter Drawer */}
        {isFilterOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 lg:hidden" onClick={() => setIsFilterOpen(false)}>
            <div
              className="absolute left-0 top-0 bottom-0 w-80 bg-white overflow-y-auto shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-3 flex justify-between items-center">
                <h3 className="text-lg font-bold text-gray-900">Filters</h3>
                <button
                  onClick={() => setIsFilterOpen(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4">
                <FilterSidebar
                  categories={categories}
                  ageGroups={[]}
                  selectedCategories={selectedCategories}
                  selectedAgeGroups={selectedAgeGroups}
                  selectedPriceRanges={selectedPriceRanges}
                  onCategoryChange={setSelectedCategories}
                  onAgeGroupChange={setSelectedAgeGroups}
                  onPriceRangeChange={setSelectedPriceRanges}
                />
              </div>
            </div>
          </div>
        )}

        {/* Right Side - Products */}
        <div className="flex-1">
          <div className="mb-4 sm:mb-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">All Toys</h2>
              <p className="text-sm sm:text-base text-gray-600 mt-1 sm:mt-2">
                {toys.length} {toys.length === 1 ? 'product' : 'products'} found
              </p>
            </div>

            {/* Mobile Filter Button */}
            <button
              onClick={() => setIsFilterOpen(true)}
              className="lg:hidden flex items-center gap-2 px-4 py-2 bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
            >
              <Filter className="w-5 h-5" />
              <span className="font-semibold">Filter</span>
              {activeFilterCount > 0 && (
                <span className="bg-kreedanika-red text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {loading ? (
            <div className="text-center text-gray-600 py-12">Loading products...</div>
          ) : error ? (
            <div className="text-center text-red-600 py-12">
              <p className="text-xl font-semibold">Error loading products</p>
              <p className="mt-2">{error}</p>
              <button
                onClick={fetchToys}
                className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Try Again
              </button>
            </div>
          ) : toys.length === 0 ? (
            <div className="text-center text-gray-600 py-12">
              <p className="text-xl">No toys found matching your filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4 lg:gap-6">
              {toys.map((toy) => (
                <ProductCard key={toy.id} toy={toy} />
              ))}
            </div>
          )}

          {searchTerm.trim() && toys.length > 0 && (() => {
            const searchLower = searchTerm.toLowerCase().trim();
            const matchedCategories = new Set(
              toys
                .filter(t => t.category)
                .map(t => t.category!.toLowerCase().trim())
            );
            const related = allToys.filter(toy => {
              if (toys.some(t => t.id === toy.id)) return false;
              if (!toy.category) return false;
              return matchedCategories.has(toy.category.toLowerCase().trim());
            });
            if (related.length === 0) return null;
            return (
              <div className="mt-8 sm:mt-12">
                <div className="border-t border-gray-200 pt-6 sm:pt-8">
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6">
                    More from this category
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4 lg:gap-6">
                    {related.map((toy) => (
                      <ProductCard key={toy.id} toy={toy} />
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
