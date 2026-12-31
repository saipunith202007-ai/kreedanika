import { useState } from 'react';
import { useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ProductGrid from '../components/ProductGrid';
import Footer from '../components/Footer';

const AGE_GROUPS = [
  '0-6-months',
  '6-18-months',
  '18-36-months',
  '3-5-years',
  '6-8-years',
  '9-11-years',
  '12-plus-years',
];

export default function ShopPage() {
  const { category } = useParams<{ category: string }>();
  const [searchTerm, setSearchTerm] = useState('');

  const isAgeGroup = category && AGE_GROUPS.includes(category.toLowerCase());

  console.log('ShopPage - category:', category);
  console.log('ShopPage - isAgeGroup:', isAgeGroup);
  console.log('ShopPage - passing initialAgeGroup:', isAgeGroup ? category : undefined);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar onSearch={setSearchTerm} searchValue={searchTerm} />
      <ProductGrid
        category={isAgeGroup ? undefined : category}
        initialAgeGroup={isAgeGroup ? category : undefined}
        searchTerm={searchTerm}
      />
      <Footer />
    </div>
  );
}
