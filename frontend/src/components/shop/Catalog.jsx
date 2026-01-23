import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { API } from '../../App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  ShoppingCart, Search, Phone, Home, Star, Plus, Heart,
  Filter, Grid, List, ChevronRight, SlidersHorizontal, X
} from 'lucide-react';
import { toast } from 'sonner';

// Product images placeholders
const PRODUCT_IMAGES = {
  'riz': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800',
  'huile': 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=800',
  'sucre': 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=800',
  'tomate': 'https://images.unsplash.com/photo-1546470427-e5cc76f21b5b?w=800',
  'laitue': 'https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?w=800',
  'oignon': 'https://images.unsplash.com/photo-1518977956812-cd3dbadaaf31?w=800',
  'mais': 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=800',
  'banane': 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=800',
  'manioc': 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=800',
  'arachide': 'https://images.unsplash.com/photo-1567892320421-1c657571ea4e?w=800',
  'haricot': 'https://images.unsplash.com/photo-1551438632-e8c7d9a5d1b7?w=800',
  'panier': 'https://images.unsplash.com/photo-1595855759920-86582396756a?w=800',
  'default': 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800'
};

const getProductImage = (productName) => {
  const name = productName.toLowerCase();
  for (const [key, url] of Object.entries(PRODUCT_IMAGES)) {
    if (name.includes(key)) return url;
  }
  return PRODUCT_IMAGES.default;
};

const formatPrice = (price) => {
  return `${price.toLocaleString()} HTG`;
};

const Catalog = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [selectedCategoryId, setSelectedCategoryId] = useState(searchParams.get('category_id') || '');
  const [sortBy, setSortBy] = useState('name');
  const [viewMode, setViewMode] = useState('grid');
  const [showMobileFilter, setShowMobileFilter] = useState(false);

  useEffect(() => {
    loadProducts();
    loadCategories();
    loadCartCount();
    window.addEventListener('cartUpdated', loadCartCount);
    return () => window.removeEventListener('cartUpdated', loadCartCount);
  }, []);

  useEffect(() => {
    filterAndSortProducts();
  }, [products, searchQuery, selectedCategory, selectedCategoryId, sortBy]);

  const loadProducts = async () => {
    try {
      // Check if filtering by category_id
      const categoryId = searchParams.get('category_id');
      let url = `${API}/shop/products`;
      if (categoryId) {
        url += `?category_id=${categoryId}`;
        setSelectedCategoryId(categoryId);
      }
      const response = await fetch(url);
      const data = await response.json();
      setProducts(data);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await fetch(`${API}/shop/categories`);
      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      }
    } catch (error) {
      console.error('Error loading categories:', error);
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

  const filterAndSortProducts = () => {
    let filtered = [...products];

    if (searchQuery) {
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter by category_id if set
    if (selectedCategoryId) {
      filtered = filtered.filter(p => p.category_id === selectedCategoryId);
    }
    // Otherwise filter by category name (legacy support)
    else if (selectedCategory && selectedCategory !== 'all') {
      filtered = filtered.filter(p => {
        const name = p.name.toLowerCase();
        switch(selectedCategory) {
          case 'necessites':
            return name.includes('riz') || name.includes('huile') || name.includes('sucre');
          case 'agricole':
            return name.includes('tomate') || name.includes('laitue') || name.includes('oignon') || 
                   name.includes('haricot') || name.includes('banane') || name.includes('mais') || 
                   name.includes('manioc') || name.includes('arachide');
          case 'artisanat':
            return name.includes('panier') || name.includes('artisan');
          default:
            return true;
        }
      });
    }

    switch(sortBy) {
      case 'price-asc':
        filtered.sort((a, b) => a.sale_price - b.sale_price);
        break;
      case 'price-desc':
        filtered.sort((a, b) => b.sale_price - a.sale_price);
        break;
      case 'name':
      default:
        filtered.sort((a, b) => a.name.localeCompare(b.name));
    }

    setFilteredProducts(filtered);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setSearchParams({ search: searchQuery, category: selectedCategory });
  };

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setSearchParams({ category, search: searchQuery });
  };

  const addToCart = (product) => {
    const savedCart = localStorage.getItem('afepanou_cart');
    let cart = savedCart ? JSON.parse(savedCart) : [];
    
    const existingIndex = cart.findIndex(item => item.product.id === product.id);
    if (existingIndex >= 0) {
      cart[existingIndex].quantity += 1;
    } else {
      cart.push({ product, quantity: 1 });
    }
    
    localStorage.setItem('afepanou_cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cartUpdated'));
    loadCartCount();
    toast.success(`${product.name} ajouté au panier`);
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

  const categoryLabels = {
    'all': 'Tous les Produits',
    'necessites': 'Première Nécessité',
    'agricole': 'Produits Agricoles',
    'artisanat': 'Artisanat'
  };

  return (
    <div className="min-h-screen bg-white">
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
            <Link to="/shop/cart" className="hover:text-gray-300 font-medium" style={{transition: 'color 0.2s ease'}}>Mon Compte</Link>
            <Link to="/admin/login" className="hover:text-gray-300 font-medium" style={{transition: 'color 0.2s ease'}}>Se connecter</Link>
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
            <div className="w-11 h-11 bg-[#1A7F4B] rounded-xl flex items-center justify-center">
              <span className="text-white font-black text-lg">A</span>
            </div>
            <div>
              <h1 className="text-xl font-black text-gray-900 tracking-tight" style={{fontFamily: 'Poppins, sans-serif'}}>
                <span className="text-[#1A7F4B]">Afè</span>panou
              </h1>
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
                className="w-full h-11 pl-5 pr-12 border border-gray-300 rounded-full bg-white focus:border-[#1A7F4B]"
              />
              <Button 
                type="submit" 
                className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#1A7F4B] hover:bg-[#155D38] p-0"
              >
                <Search className="w-4 h-4" />
              </Button>
            </div>
          </form>

          {/* Cart */}
          <Link to="/shop/cart">
            <Button className="h-11 px-5 rounded-full bg-[#1A7F4B] hover:bg-[#155D38]">
              <ShoppingCart className="h-5 w-5 mr-2" />
              <span className="font-semibold hidden sm:inline">Panier</span>
              {cartCount > 0 && (
                <span className="ml-2 bg-white text-[#1A7F4B] text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Button>
          </Link>
        </div>
      </header>

      {/* ===== NAVIGATION BAR ===== */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link to="/shop" className="bg-[#1A7F4B] hover:bg-[#155D38] p-4">
            <Home className="w-5 h-5 text-white" />
          </Link>

          <div className="hidden md:flex items-center">
            {Object.entries(categoryLabels).map(([key, label]) => (
              <button
                key={key}
                className={`px-5 py-4 font-semibold tracking-wide border-b-2 ${
                  selectedCategory === key 
                    ? 'text-[#1A7F4B] bg-[#E8F5EE] border-[#1A7F4B]' 
                    : 'text-gray-700 border-transparent hover:text-[#1A7F4B] hover:bg-[#E8F5EE] hover:border-[#1A7F4B]'
                }`}
                onClick={() => handleCategoryChange(key)}
                style={{transition: 'all 0.2s ease'}}
              >
                {label.toUpperCase()}
              </button>
            ))}
          </div>

          <button 
            className="md:hidden p-4 hover:bg-[#E8F5EE]"
            onClick={() => setShowMobileFilter(true)}
          >
            <SlidersHorizontal className="w-5 h-5 text-gray-700" />
          </button>

          <Link to="/shop/cart" className="relative p-4 hover:bg-[#E8F5EE]" style={{transition: 'background-color 0.2s ease'}}>
            <ShoppingCart className="w-6 h-6 text-gray-700" />
            {cartCount > 0 && (
              <span className="absolute top-2 right-2 bg-[#1A7F4B] text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </nav>

      {/* ===== BREADCRUMB ===== */}
      <div className="bg-[#F5F7FA] border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-2 text-sm">
            <Link to="/shop" className="text-gray-500 hover:text-[#1A7F4B]" style={{transition: 'color 0.2s ease'}}>Accueil</Link>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <span className="text-gray-900 font-semibold">{categoryLabels[selectedCategory]}</span>
          </div>
        </div>
      </div>

      {/* ===== MAIN CONTENT ===== */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          {/* ===== SIDEBAR FILTERS ===== */}
          <aside className="w-64 flex-shrink-0 hidden lg:block">
            <div className="bg-white rounded-2xl p-6 sticky top-32 border border-gray-200">
              <h3 className="font-black text-lg mb-6 flex items-center gap-2.5 text-gray-900" style={{fontFamily: 'Poppins, sans-serif'}}>
                <div className="w-9 h-9 bg-[#E8F5EE] rounded-full flex items-center justify-center">
                  <Filter className="w-4 h-4 text-[#1A7F4B]" />
                </div>
                Filtres
              </h3>

              {/* Categories */}
              <div className="mb-6">
                <h4 className="font-bold mb-3 text-gray-700 text-sm tracking-wide">CATÉGORIES</h4>
                <div className="space-y-1">
                  {Object.entries(categoryLabels).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => handleCategoryChange(key)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg font-medium text-sm ${
                        selectedCategory === key 
                          ? 'bg-[#E8F5EE] text-[#1A7F4B]' 
                          : 'hover:bg-gray-100 text-gray-600'
                      }`}
                      style={{transition: 'all 0.2s ease'}}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Sort */}
              <div>
                <h4 className="font-bold mb-3 text-gray-700 text-sm tracking-wide">TRIER PAR PRIX</h4>
                <div className="space-y-1">
                  <button 
                    onClick={() => setSortBy('price-asc')}
                    className={`w-full text-left px-3 py-2.5 rounded-lg font-medium text-sm ${
                      sortBy === 'price-asc' 
                        ? 'bg-[#E8F5EE] text-[#1A7F4B]' 
                        : 'hover:bg-gray-100 text-gray-600'
                    }`}
                    style={{transition: 'all 0.2s ease'}}
                  >
                    Prix croissant ↑
                  </button>
                  <button 
                    onClick={() => setSortBy('price-desc')}
                    className={`w-full text-left px-3 py-2.5 rounded-lg font-medium text-sm ${
                      sortBy === 'price-desc' 
                        ? 'bg-[#E8F5EE] text-[#1A7F4B]' 
                        : 'hover:bg-gray-100 text-gray-600'
                    }`}
                    style={{transition: 'all 0.2s ease'}}
                  >
                    Prix décroissant ↓
                  </button>
                </div>
              </div>
            </div>
          </aside>

          {/* ===== PRODUCTS ===== */}
          <main className="flex-1">
            {/* Header */}
            <div className="bg-white rounded-2xl p-5 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-gray-200">
              <div>
                <h1 className="text-xl md:text-2xl font-black text-gray-900" style={{fontFamily: 'Poppins, sans-serif'}}>
                  {categoryLabels[selectedCategory]}
                </h1>
                <p className="text-gray-500 mt-1 text-sm">{filteredProducts.length} produit(s) trouvé(s)</p>
              </div>
              
              <div className="flex items-center gap-3">
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-44 h-10 rounded-lg border border-gray-300">
                    <SelectValue placeholder="Trier par" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="name">Nom (A-Z)</SelectItem>
                    <SelectItem value="price-asc">Prix croissant</SelectItem>
                    <SelectItem value="price-desc">Prix décroissant</SelectItem>
                  </SelectContent>
                </Select>

                <div className="flex border border-gray-300 rounded-lg overflow-hidden">
                  <button 
                    onClick={() => setViewMode('grid')}
                    className={`p-2.5 ${
                      viewMode === 'grid' 
                        ? 'bg-[#1A7F4B] text-white' 
                        : 'bg-white text-gray-600 hover:bg-gray-100'
                    }`}
                    style={{transition: 'all 0.2s ease'}}
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => setViewMode('list')}
                    className={`p-2.5 ${
                      viewMode === 'list' 
                        ? 'bg-[#1A7F4B] text-white' 
                        : 'bg-white text-gray-600 hover:bg-gray-100'
                    }`}
                    style={{transition: 'all 0.2s ease'}}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Products Grid */}
            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-gray-200">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <ShoppingCart className="w-7 h-7 text-gray-400" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Aucun produit dans cette catégorie</h3>
                <p className="text-gray-500 mb-4 text-sm">Essayez une autre catégorie ou recherchez un autre produit</p>
                <Button 
                  onClick={() => handleCategoryChange('all')} 
                  className="bg-[#1A7F4B] hover:bg-[#155D38] rounded-full px-6"
                >
                  Voir tous les produits
                </Button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {filteredProducts.map((product) => (
                  <div 
                    key={product.id} 
                    className="bg-white rounded-2xl border border-gray-200 hover:border-[#1A7F4B] overflow-hidden"
                    style={{transition: 'border-color 0.2s ease'}}
                  >
                    <div className="relative h-48 overflow-hidden bg-gray-100">
                      <Link to={`/shop/product/${product.id}`}>
                        <img 
                          src={product.image_url ? `${API.replace('/api', '')}${product.image_url}` : getProductImage(product.name)}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      {product.quantity < 10 && (
                        <span className="absolute top-3 left-3 px-2.5 py-1 bg-amber-500 text-white text-xs font-bold rounded-full">
                          Stock limité
                        </span>
                      )}
                      <button className="absolute top-3 right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center border border-gray-200 hover:border-red-300 hover:text-red-500" style={{transition: 'all 0.2s ease'}}>
                        <Heart className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="p-4">
                      <Link to={`/shop/product/${product.id}`}>
                        <h3 className="font-bold text-gray-900 hover:text-[#1A7F4B] mb-1.5 line-clamp-1 text-base" style={{transition: 'color 0.2s ease'}}>
                          {product.name}
                        </h3>
                      </Link>
                      <div className="flex gap-0.5 mb-1.5">
                        {[1,2,3,4,5].map(i => (
                          <Star key={i} className={`w-3.5 h-3.5 ${i <= 4 ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} />
                        ))}
                        <span className="text-gray-400 text-xs ml-1">(24)</span>
                      </div>
                      <p className="text-xs text-gray-500 mb-2">Stock : {product.quantity} unités</p>
                      <div className="flex items-center justify-between">
                        <p className="text-xl font-black text-[#1A7F4B]">
                          {formatPrice(product.sale_price)}
                        </p>
                        <Button 
                          size="icon"
                          className="w-9 h-9 rounded-full bg-[#1A7F4B] hover:bg-[#155D38]"
                          onClick={() => addToCart(product)}
                          disabled={product.quantity === 0}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredProducts.map((product) => (
                  <div key={product.id} className="bg-white rounded-2xl border border-gray-200 hover:border-[#1A7F4B] overflow-hidden" style={{transition: 'border-color 0.2s ease'}}>
                    <div className="p-5 flex gap-5">
                      <Link to={`/shop/product/${product.id}`} className="flex-shrink-0">
                        <div className="w-32 h-32 bg-gray-100 rounded-xl overflow-hidden">
                          <img 
                            src={product.image_url ? `${API.replace('/api', '')}${product.image_url}` : getProductImage(product.name)}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </Link>
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <Link to={`/shop/product/${product.id}`}>
                            <h3 className="font-bold text-lg text-gray-900 hover:text-[#1A7F4B] mb-1.5" style={{transition: 'color 0.2s ease'}}>
                              {product.name}
                            </h3>
                          </Link>
                          <p className="text-gray-600 mb-2 line-clamp-2 text-sm">{product.description || "Produit local haïtien de qualité supérieure."}</p>
                          <div className="flex gap-0.5 mb-1.5">
                            {[1,2,3,4,5].map(i => (
                              <Star key={i} className={`w-3.5 h-3.5 ${i <= 4 ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} />
                            ))}
                            <span className="text-gray-400 text-xs ml-2">(24 avis)</span>
                          </div>
                          <p className="text-xs text-gray-500">Stock : {product.quantity} unités disponibles</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end justify-between">
                        <p className="text-2xl font-black text-[#1A7F4B]">
                          {formatPrice(product.sale_price)}
                        </p>
                        <Button 
                          className="bg-[#1A7F4B] hover:bg-[#155D38] rounded-full px-6"
                          onClick={() => addToCart(product)}
                          disabled={product.quantity === 0}
                        >
                          <Plus className="w-4 h-4 mr-1.5" />
                          Ajouter
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* ===== MOBILE FILTER DRAWER ===== */}
      {showMobileFilter && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowMobileFilter(false)} />
          <div className="absolute right-0 top-0 h-full w-72 bg-white p-5 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-black text-lg text-gray-900">Filtres</h3>
              <button onClick={() => setShowMobileFilter(false)} className="p-2 hover:bg-gray-100 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Categories */}
            <div className="mb-6">
              <h4 className="font-bold mb-3 text-gray-700 text-sm tracking-wide">CATÉGORIES</h4>
              <div className="space-y-1">
                {Object.entries(categoryLabels).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => {
                      handleCategoryChange(key);
                      setShowMobileFilter(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-lg font-medium text-sm ${
                      selectedCategory === key 
                        ? 'bg-[#E8F5EE] text-[#1A7F4B]' 
                        : 'hover:bg-gray-100 text-gray-600'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Sort */}
            <div>
              <h4 className="font-bold mb-3 text-gray-700 text-sm tracking-wide">TRIER PAR PRIX</h4>
              <div className="space-y-1">
                <button 
                  onClick={() => {
                    setSortBy('price-asc');
                    setShowMobileFilter(false);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg font-medium text-sm ${
                    sortBy === 'price-asc' 
                      ? 'bg-[#E8F5EE] text-[#1A7F4B]' 
                      : 'hover:bg-gray-100 text-gray-600'
                  }`}
                >
                  Prix croissant ↑
                </button>
                <button 
                  onClick={() => {
                    setSortBy('price-desc');
                    setShowMobileFilter(false);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg font-medium text-sm ${
                    sortBy === 'price-desc' 
                      ? 'bg-[#E8F5EE] text-[#1A7F4B]' 
                      : 'hover:bg-gray-100 text-gray-600'
                  }`}
                >
                  Prix décroissant ↓
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== FOOTER ===== */}
      <footer className="bg-gray-900 text-white py-10 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 bg-[#1A7F4B] rounded-xl flex items-center justify-center">
                <span className="text-white font-black text-lg">A</span>
              </div>
              <div>
                <h3 className="text-lg font-black">Afèpanou</h3>
                <p className="text-gray-400 text-xs">Produits Locaux • Communauté</p>
              </div>
            </div>
            <p className="text-gray-400 text-sm">© 2024 Afèpanou. Tous droits réservés. 🇭🇹</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Catalog;
