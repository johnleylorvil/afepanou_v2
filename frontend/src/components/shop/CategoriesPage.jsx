import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API } from '../../App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  ShoppingCart, Search, Phone, Home, ArrowRight, ChevronRight, User, FolderOpen
} from 'lucide-react';

const CategoriesPage = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    loadCategories();
    loadCartCount();
    window.addEventListener('cartUpdated', loadCartCount);
    return () => window.removeEventListener('cartUpdated', loadCartCount);
  }, []);

  const loadCategories = async () => {
    try {
      const response = await fetch(`${API}/shop/categories`);
      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      }
    } catch (error) {
      console.error('Error loading categories:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCartCount = () => {
    const savedCart = localStorage.getItem('afepanou_cart');
    if (savedCart) {
      const cart = JSON.parse(savedCart);
      const count = cart.reduce((sum, item) => sum + item.quantity, 0);
      setCartCount(count);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/shop/catalog?search=${encodeURIComponent(searchQuery)}`);
  };

  // Default category images
  const getCategoryImage = (category) => {
    if (category.image_url) {
      return category.image_url.startsWith('http') 
        ? category.image_url 
        : `${API.replace('/api', '')}${category.image_url}`;
    }
    // Default images based on common category names
    const name = category.name.toLowerCase();
    if (name.includes('nécessité') || name.includes('necessit')) {
      return 'https://images.unsplash.com/photo-1606787366850-de6330128bfc?w=800';
    }
    if (name.includes('agricol') || name.includes('légum') || name.includes('fruit')) {
      return 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=800';
    }
    if (name.includes('artisan')) {
      return 'https://images.unsplash.com/photo-1595855759920-86582396756a?w=800';
    }
    return 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-3 border-gray-200 border-t-[#1A7F4B] rounded-full animate-spin"></div>
          <p className="text-gray-600 font-medium">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ===== TOP BAR ===== */}
      <div className="bg-gray-900 text-white text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex justify-between items-center">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5">
              <span className="text-lg">🇭🇹</span>
              <span className="font-medium">Français</span>
            </span>
            <span className="text-gray-500">|</span>
            <span className="font-medium">HTG (Gourde)</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/shop/cart" className="hover:text-gray-300 transition-colors duration-200 font-medium">Mon Compte</Link>
            <Link to="/admin/login" className="hover:text-gray-300 transition-colors duration-200 font-medium">Se connecter</Link>
          </div>
        </div>
      </div>

      {/* ===== MAIN HEADER ===== */}
      <header className="bg-white border-b border-gray-200 py-5 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          {/* Phone */}
          <div className="hidden lg:flex items-center gap-2.5 text-gray-700">
            <div className="w-10 h-10 bg-[#E8F5EE] rounded-full flex items-center justify-center">
              <Phone className="w-5 h-5 text-[#1A7F4B]" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Appelez-nous</p>
              <p className="font-bold text-gray-900">+509 4756 1234</p>
            </div>
          </div>

          {/* Logo */}
          <Link to="/shop" className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#1A7F4B] rounded-xl flex items-center justify-center">
              <span className="text-white font-black text-xl">A</span>
            </div>
            <div>
              <h1 className="text-2xl font-black text-gray-900 tracking-tight" style={{fontFamily: 'Poppins, sans-serif'}}>
                <span className="text-[#1A7F4B]">Afè</span>panou
              </h1>
              <p className="text-xs text-gray-500 font-medium tracking-wide">Produits Locaux • Communauté</p>
            </div>
          </Link>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="flex-1 max-w-xl hidden md:block">
            <div className="relative">
              <Input
                type="text"
                placeholder="Rechercher un produit..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 pl-5 pr-12 border border-gray-300 rounded-full bg-white focus:border-[#1A7F4B] text-base"
              />
              <Button 
                type="submit" 
                className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#1A7F4B] hover:bg-[#155D38] p-0"
              >
                <Search className="w-4 h-4" />
              </Button>
            </div>
          </form>

          {/* Account & Cart */}
          <div className="flex items-center gap-3">
            <Button variant="ghost" className="w-11 h-11 rounded-full border border-gray-300 hover:border-[#1A7F4B] hover:bg-[#E8F5EE]">
              <User className="h-5 w-5 text-gray-600" />
            </Button>
            <Link to="/shop/cart">
              <Button className="h-11 px-5 rounded-full bg-[#1A7F4B] hover:bg-[#155D38]">
                <ShoppingCart className="h-5 w-5 mr-2" />
                <span className="font-semibold">Panier</span>
                {cartCount > 0 && (
                  <span className="ml-2 bg-white text-[#1A7F4B] text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* ===== NAVIGATION BAR ===== */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center">
          <Link to="/shop" className="bg-[#1A7F4B] hover:bg-[#155D38] p-4 flex items-center justify-center">
            <Home className="w-5 h-5 text-white" />
          </Link>
          <div className="flex items-center px-4 py-3 text-sm text-gray-600">
            <Link to="/shop" className="hover:text-[#1A7F4B]">Accueil</Link>
            <ChevronRight className="w-4 h-4 mx-2" />
            <span className="font-semibold text-gray-900">Explorer les catégories</span>
          </div>
        </div>
      </nav>

      {/* ===== PAGE CONTENT ===== */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Page Header */}
        <div className="text-center mb-10">
          <span className="inline-block px-4 py-2 bg-[#E8F5EE] text-[#1A7F4B] rounded-full text-sm font-semibold tracking-wide mb-4">
            NOS CATÉGORIES
          </span>
          <h1 className="text-3xl md:text-4xl font-black text-gray-900 mb-3" style={{fontFamily: 'Poppins, sans-serif'}}>
            Explorer <span className="text-[#1A7F4B]">Toutes les Catégories</span>
          </h1>
          <p className="text-gray-600 text-base max-w-xl mx-auto">
            Découvrez notre gamme complète de produits locaux haïtiens, organisés par catégorie pour faciliter votre shopping.
          </p>
        </div>

        {/* Categories Grid */}
        {categories.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <FolderOpen className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Aucune catégorie disponible</h3>
            <p className="text-gray-500 mb-5">Les catégories seront bientôt ajoutées.</p>
            <Link to="/shop">
              <Button className="bg-[#1A7F4B] hover:bg-[#155D38] rounded-full px-6">
                Retour à l'accueil
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" data-testid="categories-grid">
            {categories.map((category) => (
              <Link 
                key={category.id} 
                to={`/shop/catalog?category_id=${category.id}`}
                data-testid={`category-card-${category.id}`}
              >
                <div className="group bg-white rounded-2xl border border-gray-200 hover:border-[#1A7F4B] overflow-hidden transition-all duration-300 hover:shadow-lg">
                  <div className="relative h-48 overflow-hidden bg-gray-100">
                    <img 
                      src={getCategoryImage(category)}
                      alt={category.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-transparent" />
                    {category.icon && (
                      <span className="absolute top-3 left-3 text-3xl drop-shadow-lg">
                        {category.icon}
                      </span>
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="font-bold text-lg text-gray-900 group-hover:text-[#1A7F4B] transition-colors mb-2">
                      {category.name}
                    </h3>
                    {category.description && (
                      <p className="text-sm text-gray-500 line-clamp-2 mb-3">
                        {category.description}
                      </p>
                    )}
                    <div className="flex items-center text-[#1A7F4B] font-semibold text-sm">
                      Explorer
                      <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* ===== FOOTER ===== */}
      <footer className="bg-gray-900 text-white py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-3">
            <p className="text-gray-500 text-sm">
              © 2024 Afèpanou. Tous droits réservés.
            </p>
            <p className="text-gray-500 text-sm">
              Fait avec ❤️ en Haïti 🇭🇹
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default CategoriesPage;
