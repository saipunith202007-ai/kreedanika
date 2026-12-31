import { useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import CustomPage from '../components/CustomPage';
import Footer from '../components/Footer';

export default function CustomPageRoute() {
  const { slug } = useParams<{ slug: string }>();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <CustomPage slug={slug || ''} />
      <Footer />
    </div>
  );
}
