import { useState, useEffect } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';

const toTitleCase = (s: string) =>
  s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

interface FilterSidebarProps {
  categories: string[];
  ageGroups: string[];
  selectedCategories: string[];
  selectedAgeGroups: string[];
  selectedPriceRanges: string[];
  onCategoryChange: (categories: string[]) => void;
  onAgeGroupChange: (ageGroups: string[]) => void;
  onPriceRangeChange: (priceRanges: string[]) => void;
  categoryCounts?: Record<string, number>;
  ageGroupCounts?: Record<string, number>;
  priceRangeCounts?: Record<string, number>;
}

const AGE_RANGES = [
  { label: '0 - 6 Months', value: '0-6-months' },
  { label: '6 - 18 Months', value: '6-18-months' },
  { label: '18 - 36 Months', value: '18-36-months' },
  { label: '3 - 5 Years', value: '3-5-years' },
  { label: '6 - 8 Years', value: '6-8-years' },
  { label: '9 - 11 Years', value: '9-11-years' },
  { label: '12+ Years', value: '12-plus-years' },
];

const PRICE_RANGES = [
  { label: '₹0 - ₹999', value: '0-999' },
  { label: '₹1000 - ₹1999', value: '1000-1999' },
  { label: '₹2000 - ₹2999', value: '2000-2999' },
  { label: '₹3000 - ₹3999', value: '3000-3999' },
  { label: '₹4000+', value: '4000-plus' },
];

export default function FilterSidebar({
  categories,
  selectedCategories,
  selectedAgeGroups,
  selectedPriceRanges,
  onCategoryChange,
  onAgeGroupChange,
  onPriceRangeChange,
  categoryCounts = {},
  ageGroupCounts = {},
  priceRangeCounts = {},
}: FilterSidebarProps) {
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showAllAges, setShowAllAges] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(true);
  const [ageOpen, setAgeOpen] = useState(true);
  const [priceOpen, setPriceOpen] = useState(true);

  const displayedCategories = showAllCategories
    ? categories
    : categories.slice(0, 5);

  const displayedAgeRanges = showAllAges ? AGE_RANGES : AGE_RANGES.slice(0, 5);

  const handleCategoryToggle = (category: string) => {
    if (selectedCategories.includes(category)) {
      onCategoryChange(selectedCategories.filter(c => c !== category));
    } else {
      onCategoryChange([...selectedCategories, category]);
    }
  };

  const handleAgeToggle = (ageRange: string) => {
    if (selectedAgeGroups.includes(ageRange)) {
      onAgeGroupChange(selectedAgeGroups.filter(a => a !== ageRange));
    } else {
      onAgeGroupChange([...selectedAgeGroups, ageRange]);
    }
  };

  const handlePriceToggle = (priceRange: string) => {
    if (selectedPriceRanges.includes(priceRange)) {
      onPriceRangeChange(selectedPriceRanges.filter(p => p !== priceRange));
    } else {
      onPriceRangeChange([...selectedPriceRanges, priceRange]);
    }
  };

  return (
    <div className="w-80 bg-white border border-gray-200 rounded-lg p-6 h-fit sticky top-4">
      {/* Category Filter */}
      <div className="mb-6">
        <div
          className="flex items-center justify-between mb-4 cursor-pointer"
          onClick={() => setCategoryOpen(!categoryOpen)}
        >
          <h3 className="text-xl font-bold text-gray-900">Category</h3>
          {categoryOpen ? (
            <ChevronUp className="w-5 h-5 text-blue-600" />
          ) : (
            <ChevronDown className="w-5 h-5 text-blue-600" />
          )}
        </div>

        {categoryOpen && (
          <>
            <div className="space-y-3">
              {displayedCategories.map((category) => (
                <label
                  key={category}
                  className="flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(category)}
                      onChange={() => handleCategoryToggle(category)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="ml-3 text-gray-700 group-hover:text-blue-600">
                      {toTitleCase(category)}
                    </span>
                  </div>
                  {categoryCounts[category] !== undefined && (
                    <span className="text-sm text-gray-500">
                      {categoryCounts[category]}
                    </span>
                  )}
                </label>
              ))}
            </div>

            {categories.length > 5 && (
              <button
                onClick={() => setShowAllCategories(!showAllCategories)}
                className="text-blue-600 text-sm font-semibold mt-3 hover:underline"
              >
                {showAllCategories ? 'Show less' : 'Show more'}
              </button>
            )}
          </>
        )}
      </div>

      {/* Age Filter */}
      <div className="mb-6 pb-6 border-b border-gray-200">
        <div
          className="flex items-center justify-between mb-4 cursor-pointer"
          onClick={() => setAgeOpen(!ageOpen)}
        >
          <h3 className="text-xl font-bold text-gray-900">Age</h3>
          {ageOpen ? (
            <ChevronUp className="w-5 h-5 text-blue-600" />
          ) : (
            <ChevronDown className="w-5 h-5 text-blue-600" />
          )}
        </div>

        {ageOpen && (
          <>
            <div className="space-y-3">
              {displayedAgeRanges.map((ageRange) => (
                <label
                  key={ageRange.value}
                  className="flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={selectedAgeGroups.includes(ageRange.value)}
                      onChange={() => handleAgeToggle(ageRange.value)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="ml-3 text-gray-700 group-hover:text-blue-600">
                      {ageRange.label}
                    </span>
                  </div>
                  {ageGroupCounts[ageRange.value] !== undefined && (
                    <span className="text-sm text-gray-500">
                      {ageGroupCounts[ageRange.value]}
                    </span>
                  )}
                </label>
              ))}
            </div>

            {AGE_RANGES.length > 5 && (
              <button
                onClick={() => setShowAllAges(!showAllAges)}
                className="text-blue-600 text-sm font-semibold mt-3 hover:underline"
              >
                {showAllAges ? 'Show less' : 'Show more'}
              </button>
            )}
          </>
        )}
      </div>

      {/* Price Filter */}
      <div>
        <div
          className="flex items-center justify-between mb-4 cursor-pointer"
          onClick={() => setPriceOpen(!priceOpen)}
        >
          <h3 className="text-xl font-bold text-gray-900">Price</h3>
          {priceOpen ? (
            <ChevronUp className="w-5 h-5 text-blue-600" />
          ) : (
            <ChevronDown className="w-5 h-5 text-blue-600" />
          )}
        </div>

        {priceOpen && (
          <div className="space-y-3">
            {PRICE_RANGES.map((priceRange) => (
              <label
                key={priceRange.value}
                className="flex items-center justify-between cursor-pointer group"
              >
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedPriceRanges.includes(priceRange.value)}
                    onChange={() => handlePriceToggle(priceRange.value)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-3 text-gray-700 group-hover:text-blue-600">
                    {priceRange.label}
                  </span>
                </div>
                {priceRangeCounts[priceRange.value] !== undefined && (
                  <span className="text-sm text-gray-500">
                    {priceRangeCounts[priceRange.value]}
                  </span>
                )}
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
