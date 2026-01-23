import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API } from '../../App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  ShoppingCart, Search, Phone, Truck, RotateCcw, 
  Star, Plus, Home, ChevronRight, Heart, User, ArrowRight,
  Shield, Sparkles, MapPin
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

// Category images
const CATEGORY_IMAGES = {
  necessites: 'https://images.unsplash.com/photo-1606787366850-de6330128bfc?w=800',
  agricole: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=800',
  artisanat: 'https://images.unsplash.com/photo-1595855759920-86582396756a?w=800'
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

const Afepanou = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [featuredTags, setFeaturedTags] = useState([]);
  const [mediaContent, setMediaContent] = useState([]);
  const [currentBanner, setCurrentBanner] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    loadData();
    loadCartCount();
    window.addEventListener('cartUpdated', loadCartCount);
    return () => window.removeEventListener('cartUpdated', loadCartCount);
  }, []);

  useEffect(() => {
    if (banners.length > 1) {
      const interval = setInterval(() => {
        setCurrentBanner((prev) => (prev + 1) % banners.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [banners]);

  const loadData = async () => {
    try {
      const [productsData, categoriesData, bannersData, tagsData, mediaData] = await Promise.all([
        fetch(`${API}/shop/products`).then(r => r.json()),
        fetch(`${API}/shop/categories`).then(r => r.json()),
        fetch(`${API}/shop/banners`).then(r => r.json()),
        fetch(`${API}/shop/featured-tags`).then(r => r.json()),
        fetch(`${API}/shop/media-content`).then(r => r.json())
      ]);
      setProducts(productsData);
      setCategories(categoriesData.slice(0, 3));
      setBanners(bannersData);
      setFeaturedTags(tagsData.slice(0, 6));
      setMediaContent(mediaData);
    } catch (error) {
      console.error('Error loading data:', error);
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

  const filteredProducts = selectedCategory === 'all' 
    ? products 
    : products.filter(p => {
        const name = p.name.toLowerCase();
        if (selectedCategory === 'necessites') {
          return name.includes('riz') || name.includes('huile') || name.includes('sucre');
        }
        if (selectedCategory === 'agricole') {
          return name.includes('tomate') || name.includes('laitue') || name.includes('oignon') || name.includes('haricot') || name.includes('banane') || name.includes('mais') || name.includes('manioc');
        }
        if (selectedCategory === 'artisanat') {
          return name.includes('panier') || name.includes('artisan');
        }
        return true;
      });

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
            <span className="hidden md:block text-gray-500">|</span>
            <span className="hidden md:block text-gray-300 font-medium">Bienvenue sur Afèpanou</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/shop/cart" className="hover:text-gray-300 transition-colors duration-200 font-medium">Mon Compte</Link>
            <Link to="/shop/checkout" className="hover:text-gray-300 transition-colors duration-200 font-medium">Paiement</Link>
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
                data-testid="search-input"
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
            <Button 
              variant="ghost" 
              className="w-11 h-11 rounded-full border border-gray-300 hover:border-[#1A7F4B] hover:bg-[#E8F5EE]" 
              data-testid="account-btn"
            >
              <User className="h-5 w-5 text-gray-600" />
            </Button>
            <Link to="/shop/cart">
              <Button className="h-11 px-5 rounded-full bg-[#1A7F4B] hover:bg-[#155D38]" data-testid="cart-btn">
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          {/* Home Icon */}
          <Link to="/shop" className="bg-[#1A7F4B] hover:bg-[#155D38] p-4 flex items-center justify-center">
            <Home className="w-5 h-5 text-white" />
          </Link>

          {/* Category Buttons */}
          <div className="flex items-center">
            {categories.length > 0 ? (
              categories.map((cat) => (
                <Link key={cat.id} to={`/shop/catalog?category=${cat.name}`}>
                  <button className="px-6 py-4 text-gray-700 hover:text-[#1A7F4B] hover:bg-[#E8F5EE] font-semibold tracking-wide border-b-2 border-transparent hover:border-[#1A7F4B]">
                    {cat.name.toUpperCase()}
                  </button>
                </Link>
              ))
            ) : (
              <>
                <button 
                  className={`px-6 py-4 font-semibold tracking-wide border-b-2 ${selectedCategory === 'necessites' ? 'text-[#1A7F4B] bg-[#E8F5EE] border-[#1A7F4B]' : 'text-gray-700 border-transparent hover:text-[#1A7F4B] hover:bg-[#E8F5EE] hover:border-[#1A7F4B]'}`}
                  onClick={() => setSelectedCategory('necessites')}
                >
                  PREMIÈRE NÉCESSITÉ
                </button>
                <button 
                  className={`px-6 py-4 font-semibold tracking-wide border-b-2 ${selectedCategory === 'agricole' ? 'text-[#1A7F4B] bg-[#E8F5EE] border-[#1A7F4B]' : 'text-gray-700 border-transparent hover:text-[#1A7F4B] hover:bg-[#E8F5EE] hover:border-[#1A7F4B]'}`}
                  onClick={() => setSelectedCategory('agricole')}
                >
                  PRODUCTION AGRICOLE
                </button>
                <button 
                  className={`px-6 py-4 font-semibold tracking-wide border-b-2 ${selectedCategory === 'artisanat' ? 'text-[#1A7F4B] bg-[#E8F5EE] border-[#1A7F4B]' : 'text-gray-700 border-transparent hover:text-[#1A7F4B] hover:bg-[#E8F5EE] hover:border-[#1A7F4B]'}`}
                  onClick={() => setSelectedCategory('artisanat')}
                >
                  ARTISANAT
                </button>
              </>
            )}
          </div>

          {/* Cart Icon */}
          <Link to="/shop/cart" className="relative p-4 hover:bg-[#E8F5EE]">
            <ShoppingCart className="w-6 h-6 text-gray-700" />
            {cartCount > 0 && (
              <span className="absolute top-2 right-2 bg-[#1A7F4B] text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </nav>

      {/* ===== HERO BANNER SECTION ===== */}
      <section className="relative h-[550px] md:h-[600px] overflow-hidden">
        {banners.length > 0 ? (
          banners.map((banner, index) => (
            <div
              key={banner.id}
              className={`absolute inset-0 transition-opacity duration-500 ${
                index === currentBanner ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {banner.image_url && banner.image_url.startsWith('http') ? (
                <img src={banner.image_url} alt={banner.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-[#1A7F4B]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent flex items-center">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                  <div className="max-w-xl">
                    <span className="inline-block px-4 py-2 bg-white/10 rounded-full text-white/90 text-sm font-semibold tracking-wider mb-5">
                      PRODUITS LOCAUX HAÏTIENS
                    </span>
                    <h2 className="text-white text-4xl md:text-5xl lg:text-6xl font-black mb-5 leading-tight" style={{fontFamily: 'Poppins, sans-serif'}}>
                      {banner.title || "Bienvenue sur Afèpanou"}
                    </h2>
                    <p className="text-white/80 text-lg mb-8 leading-relaxed max-w-md">
                      {banner.description || "Découvrez les meilleurs produits locaux d'Haïti, directement des producteurs."}
                    </p>
                    <Link to="/shop/catalog">
                      <Button className="h-12 px-8 text-base font-bold rounded-full bg-[#1A7F4B] hover:bg-[#155D38]">
                        COMMANDER MAINTENANT
                        <ArrowRight className="ml-2 w-5 h-5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="absolute inset-0">
            <div 
              className="w-full h-full bg-cover bg-center"
              style={{backgroundImage: `url('https://images.unsplash.com/photo-1542838132-92c53300491e?w=1600')`}}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent flex items-center">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                <div className="max-w-xl">
                  <span className="inline-block px-4 py-2 bg-white/10 rounded-full text-white/90 text-sm font-semibold tracking-wider mb-5">
                    PRODUITS LOCAUX HAÏTIENS
                  </span>
                  <h2 className="text-white text-4xl md:text-5xl lg:text-6xl font-black mb-5 leading-tight" style={{fontFamily: 'Poppins, sans-serif'}}>
                    Bienvenue sur<br/>Afèpanou
                  </h2>
                  <p className="text-white/80 text-lg mb-8 leading-relaxed max-w-md">
                    Découvrez les meilleurs produits locaux d'Haïti, directement des producteurs.
                  </p>
                  <Link to="/shop/catalog">
                    <Button className="h-12 px-8 text-base font-bold rounded-full bg-[#1A7F4B] hover:bg-[#155D38]">
                      COMMANDER MAINTENANT
                      <ArrowRight className="ml-2 w-5 h-5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Banner Indicators */}
        {banners.length > 1 && (
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex gap-2">
            {banners.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentBanner(index)}
                className={`h-2 rounded-full transition-all duration-200 ${
                  index === currentBanner ? 'bg-white w-8' : 'bg-white/50 w-2'
                }`}
              />
            ))}
          </div>
        )}
      </section>

      {/* ===== FEATURES BAR ===== */}
      <section className="bg-[#F5F7FA] py-6 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Truck, title: "LIVRAISON GRATUITE", desc: "Pour + de 5 000 HTG" },
              { icon: Phone, title: "BESOIN D'AIDE ?", desc: "+509 4756 1234" },
              { icon: Shield, title: "PAIEMENT SÉCURISÉ", desc: "MonCash accepté" },
              { icon: RotateCcw, title: "RETOUR FACILE", desc: "Sous 7 jours" }
            ].map((feature, idx) => (
              <div 
                key={idx}
                className="flex items-center gap-4 p-4 rounded-xl bg-white border border-gray-200"
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-[#1A7F4B]">
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="font-bold text-sm tracking-wide text-gray-900">{feature.title}</p>
                  <p className="text-sm text-gray-500">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CATEGORIES SECTION ===== */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left Side - Text Content */}
            <div className="order-2 lg:order-1">
              <span className="inline-block px-4 py-2 bg-[#E8F5EE] text-[#1A7F4B] rounded-full text-sm font-semibold tracking-wide mb-5">
                NOS PRODUITS
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-black text-gray-900 mb-5 leading-tight" style={{fontFamily: 'Poppins, sans-serif'}}>
                Nos Catégories<br/>
                <span className="text-[#1A7F4B]">Les Plus Populaires</span>
              </h2>
              <p className="text-lg text-gray-600 mb-6 leading-relaxed max-w-lg">
                Découvrez notre collection exceptionnelle de produits locaux haïtiens. Des produits de première nécessité 
                à l'artisanat traditionnel, nous rassemblons la meilleure qualité au même endroit pour vous.
              </p>
              <p className="text-gray-500 mb-8 leading-relaxed">
                Chaque produit est sélectionné avec soin pour garantir une qualité supérieure et soutenir l'économie locale.
              </p>
              <Link to="/shop/categories">
                <Button className="h-12 px-8 text-base font-bold rounded-full bg-gray-900 hover:bg-gray-800 text-white">
                  Explorer les Catégories
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
            </div>

            {/* Right Side - Category Cards */}
            <div className="order-1 lg:order-2">
              <div className="grid grid-cols-2 gap-5">
                {/* Category 1 */}
                <div className="col-span-2 md:col-span-1">
                  <Link to="/shop/catalog?category=necessites">
                    <div className="relative h-72 md:h-80 rounded-2xl overflow-hidden border border-gray-200 hover:border-[#1A7F4B]" style={{transition: 'border-color 0.2s ease'}}>
                      <img 
                        src={CATEGORY_IMAGES.necessites}
                        alt="Produits de Première Nécessité"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-transparent" />
                      
                      {/* Badge */}
                      <div className="absolute bottom-5 left-5 right-5">
                        <div className="bg-white rounded-xl p-4 border border-gray-100">
                          <p className="text-[#1A7F4B] text-xs font-bold tracking-wide mb-1">LIVRAISON GRATUITE</p>
                          <h3 className="text-lg font-black text-gray-900" style={{fontFamily: 'Poppins, sans-serif'}}>
                            Première Nécessité
                          </h3>
                          <p className="text-gray-500 text-sm">Riz, Huile, Sucre & Plus</p>
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>

                {/* Category 2 */}
                <div className="col-span-2 md:col-span-1 md:mt-8">
                  <Link to="/shop/catalog?category=agricole">
                    <div className="relative h-72 md:h-80 rounded-2xl overflow-hidden border border-gray-200 hover:border-[#1A7F4B]" style={{transition: 'border-color 0.2s ease'}}>
                      <img 
                        src={CATEGORY_IMAGES.agricole}
                        alt="Produits Agricoles"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-transparent" />
                      
                      {/* Badge */}
                      <div className="absolute bottom-5 left-5 right-5">
                        <div className="bg-white rounded-xl p-4 border border-gray-100">
                          <p className="text-amber-600 text-xs font-bold tracking-wide mb-1">PRODUITS FRAIS</p>
                          <h3 className="text-lg font-black text-gray-900" style={{fontFamily: 'Poppins, sans-serif'}}>
                            Produits Agricoles
                          </h3>
                          <p className="text-gray-500 text-sm">Légumes, Fruits & Céréales</p>
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FEATURED TAGS SECTION ===== */}
      {featuredTags.length > 0 && (
        <section className="py-12 bg-[#F5F7FA]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <span className="inline-block px-4 py-2 bg-[#E8F5EE] text-[#1A7F4B] rounded-full text-sm font-semibold tracking-wide mb-4">
                POPULAIRE
              </span>
              <h2 className="text-2xl md:text-3xl font-black text-gray-900 mb-3" style={{fontFamily: 'Poppins, sans-serif'}}>
                Produits Vedettes
              </h2>
              <p className="text-gray-600 text-base max-w-xl mx-auto">
                Découvrez les produits les plus populaires de notre communauté
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3" data-testid="featured-tags">
              {featuredTags.map((tag, index) => (
                <Link key={index} to={`/shop/catalog?tag=${tag.tag}`}>
                  <Badge
                    variant="outline"
                    className="text-sm px-6 py-3 border border-gray-300 text-gray-700 hover:bg-[#E8F5EE] hover:border-[#1A7F4B] hover:text-[#1A7F4B] cursor-pointer rounded-full font-semibold"
                    style={{transition: 'all 0.2s ease'}}
                  >
                    {tag.name}
                  </Badge>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ===== MEDIA CONTENT SECTION ===== */}
      {mediaContent.length > 0 && (
        <section className="py-16 bg-white" data-testid="media-content-section">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {mediaContent.map((content, index) => (
              <div 
                key={content.id} 
                className={`grid grid-cols-1 lg:grid-cols-2 gap-12 items-center ${index > 0 ? 'mt-20' : ''}`}
                data-testid={`media-content-${content.id}`}
              >
                {/* Image Side */}
                <div className={`relative ${index % 2 === 1 ? 'lg:order-2' : ''}`}>
                  <div className="relative rounded-2xl overflow-hidden shadow-xl">
                    {content.image_url ? (
                      <img 
                        src={content.image_url.startsWith('http') ? content.image_url : `${API.replace('/api', '')}${content.image_url}`}
                        alt={content.title}
                        className="w-full h-80 lg:h-96 object-cover"
                      />
                    ) : (
                      <div className="w-full h-80 lg:h-96 bg-gradient-to-br from-[#1A7F4B] to-[#155D38] flex items-center justify-center">
                        <span className="text-white text-6xl font-black opacity-20">{content.title.charAt(0)}</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
                  </div>
                  {/* Decorative element */}
                  <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-[#E8F5EE] rounded-2xl -z-10" />
                </div>

                {/* Text Side */}
                <div className={index % 2 === 1 ? 'lg:order-1' : ''}>
                  <span className="inline-block px-4 py-2 bg-[#E8F5EE] text-[#1A7F4B] rounded-full text-sm font-semibold tracking-wide mb-5">
                    À DÉCOUVRIR
                  </span>
                  <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-5 leading-tight" style={{fontFamily: 'Poppins, sans-serif'}}>
                    {content.title}
                  </h2>
                  <p className="text-lg text-gray-600 mb-6 leading-relaxed">
                    {content.description}
                  </p>
                  
                  {/* Product Tags */}
                  {content.product_tags && content.product_tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-6">
                      {content.product_tags.map((tag, tagIndex) => (
                        <Link key={tagIndex} to={`/shop/catalog?search=${encodeURIComponent(tag)}`}>
                          <Badge
                            variant="outline"
                            className="text-sm px-4 py-2 border-[#1A7F4B] text-[#1A7F4B] hover:bg-[#E8F5EE] cursor-pointer rounded-full"
                          >
                            {tag}
                          </Badge>
                        </Link>
                      ))}
                    </div>
                  )}
                  
                  <Link to="/shop/catalog">
                    <Button className="h-12 px-8 text-base font-bold rounded-full bg-[#1A7F4B] hover:bg-[#155D38] text-white">
                      Découvrir
                      <ArrowRight className="ml-2 w-5 h-5" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ===== NEW PRODUCTS SECTION ===== */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-10">
            <div>
              <span className="inline-block px-4 py-2 bg-[#1A7F4B] text-white rounded-full text-sm font-bold tracking-wide mb-3">
                NOUVEAUTÉS
              </span>
              <h2 className="text-2xl md:text-3xl font-black text-gray-900" style={{fontFamily: 'Poppins, sans-serif'}}>
                Derniers Arrivages
              </h2>
            </div>
            
            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'all', label: 'TOUS' },
                { key: 'necessites', label: 'NÉCESSITÉ' },
                { key: 'agricole', label: 'AGRICOLE' }
              ].map((cat) => (
                <button
                  key={cat.key}
                  onClick={() => setSelectedCategory(cat.key)}
                  className={`px-5 py-2.5 rounded-full font-semibold text-sm ${
                    selectedCategory === cat.key
                      ? 'bg-[#1A7F4B] text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  style={{transition: 'all 0.2s ease'}}
                >
                  {cat.label}
                </button>
              ))}
              <Link to="/shop/catalog">
                <button className="px-5 py-2.5 rounded-full font-semibold text-sm border border-[#1A7F4B] text-[#1A7F4B] hover:bg-[#E8F5EE] flex items-center gap-1" style={{transition: 'all 0.2s ease'}}>
                  Voir Tout
                  <ChevronRight className="w-4 h-4" />
                </button>
              </Link>
            </div>
          </div>

          {/* Products Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.slice(0, 8).map((product, index) => (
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
                  {index < 3 && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#1A7F4B] text-white text-xs font-bold rounded-full">
                      NOUVEAU
                    </span>
                  )}
                  <button className="absolute top-3 right-3 w-9 h-9 bg-white rounded-full flex items-center justify-center border border-gray-200 hover:border-red-300 hover:text-red-500" style={{transition: 'all 0.2s ease'}}>
                    <Heart className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-5">
                  <Link to={`/shop/product/${product.id}`}>
                    <h3 className="font-bold text-gray-900 hover:text-[#1A7F4B] mb-2 line-clamp-1 text-base" style={{transition: 'color 0.2s ease'}}>
                      {product.name}
                    </h3>
                  </Link>
                  <div className="flex gap-0.5 mb-2">
                    {[1,2,3,4,5].map(i => (
                      <Star key={i} className={`w-3.5 h-3.5 ${i <= 4 ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} />
                    ))}
                    <span className="text-gray-400 text-xs ml-1">(24)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-xl font-black text-[#1A7F4B]">
                      {formatPrice(product.sale_price)}
                    </p>
                    <Button 
                      size="icon"
                      className="w-10 h-10 rounded-full bg-[#1A7F4B] hover:bg-[#155D38]"
                      onClick={() => addToCart(product)}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Empty State */}
          {filteredProducts.length === 0 && (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-5">
                <ShoppingCart className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Aucun produit disponible</h3>
              <p className="text-gray-500 mb-5">Revenez bientôt pour découvrir nos nouveaux produits</p>
              <Button onClick={() => setSelectedCategory('all')} className="bg-[#1A7F4B] hover:bg-[#155D38] rounded-full px-6">
                Voir tous les produits
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* ===== ARTISANAT SECTION ===== */}
      <section className="py-16 bg-[#F5F7FA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            {/* Image Side */}
            <div className="relative">
              <div className="relative h-[420px] rounded-2xl overflow-hidden border border-gray-200">
                <img 
                  src={CATEGORY_IMAGES.artisanat}
                  alt="Artisanat Haïtien"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
              </div>
              {/* Floating Card */}
              <div className="absolute -bottom-4 -right-4 md:bottom-6 md:right-6 bg-white rounded-xl p-5 border border-gray-200 max-w-[200px]">
                <div className="flex items-center gap-2.5 mb-2">
                  <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm">Fait en Haïti</p>
                    <p className="text-xs text-gray-500">Avec amour ❤️</p>
                  </div>
                </div>
                <p className="text-gray-600 text-xs">
                  Chaque pièce est unique et représente notre culture.
                </p>
              </div>
            </div>

            {/* Text Side */}
            <div>
              <span className="inline-block px-4 py-2 bg-amber-100 text-amber-700 rounded-full text-sm font-semibold tracking-wide mb-5">
                ARTISANAT TRADITIONNEL
              </span>
              <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-5 leading-tight" style={{fontFamily: 'Poppins, sans-serif'}}>
                Artisanat<br/>
                <span className="text-amber-600">Haïtien Authentique</span>
              </h2>
              <p className="text-base text-gray-600 mb-5 leading-relaxed">
                Découvrez les belles créations de nos artisans locaux. Chaque pièce raconte une histoire 
                et représente les traditions et la culture riche de notre pays.
              </p>
              <ul className="space-y-3 mb-6">
                {[
                  "Paniers tressés à la main",
                  "Décorations naturelles",
                  "Bijoux traditionnels"
                ].map((item, idx) => (
                  <li key={idx} className="flex items-center gap-2.5">
                    <div className="w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center">
                      <ChevronRight className="w-3 h-3 text-white" />
                    </div>
                    <span className="text-gray-700 font-medium text-sm">{item}</span>
                  </li>
                ))}
              </ul>
              <Link to="/shop/catalog?category=artisanat">
                <Button className="h-11 px-7 text-base font-bold rounded-full bg-amber-500 hover:bg-amber-600 text-white">
                  Explorer l'Artisanat
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===== NEWSLETTER SECTION ===== */}
      <section className="py-14 bg-[#1A7F4B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-2xl md:text-3xl font-black text-white mb-3" style={{fontFamily: 'Poppins, sans-serif'}}>
              Restez Connecté Avec Nous
            </h2>
            <p className="text-white/80 text-base mb-6">
              Inscrivez-vous pour recevoir les dernières nouvelles et offres spéciales
            </p>
            <form className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
              <Input
                type="email"
                placeholder="Entrez votre email..."
                className="h-11 px-5 rounded-full border-0 bg-white/15 text-white placeholder:text-white/60 focus:bg-white/20 flex-1"
              />
              <Button className="h-11 px-6 rounded-full bg-white text-[#1A7F4B] font-bold hover:bg-gray-100">
                S'inscrire
              </Button>
            </form>
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="bg-gray-900 text-white pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
            {/* Logo & Mission */}
            <div>
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-11 h-11 bg-[#1A7F4B] rounded-xl flex items-center justify-center">
                  <span className="text-white font-black text-lg">A</span>
                </div>
                <h3 className="text-xl font-black">Afèpanou</h3>
              </div>
              <p className="text-gray-400 mb-5 leading-relaxed text-sm">
                Une plateforme pour soutenir l'économie locale et la communauté haïtienne. 
                Nous connectons producteurs et consommateurs directement.
              </p>
              <p className="text-[#22A35B] font-semibold">
                "Ensemble, nous sommes plus forts" 🇭🇹
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-bold text-base mb-5 text-white">NOTRE HISTOIRE</h4>
              <ul className="space-y-3">
                {[
                  { label: "Qui sommes-nous", to: "/about" },
                  { label: "Notre mission et valeurs", to: "/mission" },
                  { label: "Notre impact", to: "/impact" }
                ].map((link, idx) => (
                  <li key={idx}>
                    <Link to={link.to} className="text-gray-400 hover:text-white flex items-center gap-1.5 text-sm" style={{transition: 'color 0.2s ease'}}>
                      <ChevronRight className="w-3.5 h-3.5" />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* For Sellers */}
            <div>
              <h4 className="font-bold text-base mb-5 text-white">POUR LES VENDEURS</h4>
              <ul className="space-y-3">
                {[
                  { label: "Comment vendre", to: "/sell" },
                  { label: "Guide du vendeur", to: "/seller-guide" },
                  { label: "Espace vendeur", to: "/admin/login" }
                ].map((link, idx) => (
                  <li key={idx}>
                    <Link to={link.to} className="text-gray-400 hover:text-white flex items-center gap-1.5 text-sm" style={{transition: 'color 0.2s ease'}}>
                      <ChevronRight className="w-3.5 h-3.5" />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h4 className="font-bold text-base mb-5 text-white">NOUS CONTACTER</h4>
              <ul className="space-y-3">
                <li className="flex items-center gap-2.5 text-gray-400 text-sm">
                  <div className="w-8 h-8 bg-gray-800 rounded-full flex items-center justify-center">
                    <MapPin className="w-4 h-4 text-gray-400" />
                  </div>
                  <span>Port-au-Prince, Haïti</span>
                </li>
                <li className="flex items-center gap-2.5 text-gray-400 text-sm">
                  <div className="w-8 h-8 bg-gray-800 rounded-full flex items-center justify-center">
                    <Phone className="w-4 h-4 text-gray-400" />
                  </div>
                  <span>+509 4756 1234</span>
                </li>
                <li className="flex items-center gap-2.5 text-gray-400 text-sm">
                  <div className="w-8 h-8 bg-gray-800 rounded-full flex items-center justify-center">
                    <span className="text-gray-400 text-sm">✉</span>
                  </div>
                  <span>contact@afepanou.ht</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-gray-800 pt-6 flex flex-col md:flex-row justify-between items-center gap-3">
            <p className="text-gray-500 text-sm">
              © 2024 Afèpanou. Tous droits réservés.
            </p>
            <p className="text-gray-500 text-sm">
              Fait avec ❤️ en Haïti 🇭🇹
            </p>
            <div className="flex gap-5">
              <Link to="/terms" className="text-gray-500 hover:text-white text-sm" style={{transition: 'color 0.2s ease'}}>
                Conditions
              </Link>
              <Link to="/privacy" className="text-gray-500 hover:text-white text-sm" style={{transition: 'color 0.2s ease'}}>
                Confidentialité
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Afepanou;
