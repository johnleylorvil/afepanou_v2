import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { API } from '../../App';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ShoppingCart, Phone, Home, Star, Plus, Minus, Heart, 
  Truck, Shield, RotateCcw, ChevronRight
} from 'lucide-react';
import { toast } from 'sonner';

// Product images placeholders
const PRODUCT_IMAGES = {
  'riz': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600',
  'huile': 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600',
  'sucre': 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=600',
  'tomate': 'https://images.unsplash.com/photo-1546470427-e5cc76f21b5b?w=600',
  'laitue': 'https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?w=600',
  'oignon': 'https://images.unsplash.com/photo-1518977956812-cd3dbadaaf31?w=600',
  'mais': 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=600',
  'banane': 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600',
  'manioc': 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=600',
  'arachide': 'https://images.unsplash.com/photo-1567892320421-1c657571ea4e?w=600',
  'haricot': 'https://images.unsplash.com/photo-1551438632-e8c7d9a5d1b7?w=600',
  'panier': 'https://images.unsplash.com/photo-1595855759920-86582396756a?w=600',
  'default': 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=600'
};

const getProductImage = (productName) => {
  const name = productName.toLowerCase();
  for (const [key, url] of Object.entries(PRODUCT_IMAGES)) {
    if (name.includes(key)) return url;
  }
  return PRODUCT_IMAGES.default;
};

// Format price in Gourdes
const formatPrice = (price) => {
  return `${price.toLocaleString()} HTG`;
};

const ProductDetail = () => {
  const { productId } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProduct();
    loadCartCount();
    window.addEventListener('cartUpdated', loadCartCount);
    return () => window.removeEventListener('cartUpdated', loadCartCount);
  }, [productId]);

  const loadProduct = async () => {
    try {
      const response = await fetch(`${API}/shop/products`);
      const products = await response.json();
      const found = products.find(p => p.id === productId);
      setProduct(found);
    } catch (error) {
      console.error('Error loading product:', error);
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

  const addToCart = () => {
    const savedCart = localStorage.getItem('afepanou_cart');
    let cart = savedCart ? JSON.parse(savedCart) : [];
    
    const existingIndex = cart.findIndex(item => item.product.id === product.id);
    if (existingIndex >= 0) {
      cart[existingIndex].quantity += quantity;
    } else {
      cart.push({ product, quantity });
    }
    
    localStorage.setItem('afepanou_cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cartUpdated'));
    loadCartCount();
    toast.success(`${quantity} x ${product.name} ajoute nan panye`);
  };

  const buyNow = () => {
    addToCart();
    navigate('/shop/checkout');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-gray-600">Chajman...</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Pwodui pa jwenn</h2>
          <Link to="/shop/catalog">
            <Button className="bg-green-600 hover:bg-green-700">Retounen nan katalòg</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Bar */}
      <div className="bg-gray-900 text-white text-sm">
        <div className="container mx-auto px-4 py-2 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <span>🇭🇹 Kreyòl</span>
            <span>HTG (Gourde)</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/shop/cart" className="hover:text-green-400">Kont Mwen</Link>
            <Link to="/admin/login" className="hover:text-green-400">Koneksyon</Link>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="bg-white border-b border-gray-200 py-4">
        <div className="container mx-auto px-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-gray-700">
            <Phone className="w-5 h-5 text-green-600" />
            <span className="font-semibold">+509 4756 1234</span>
          </div>

          <Link to="/shop" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-xl">A</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              <span className="text-green-600">Afè</span>panou
            </h1>
          </Link>

          <Link to="/shop/cart" className="relative">
            <Button variant="outline" className="border-green-600 text-green-600">
              <ShoppingCart className="w-5 h-5 mr-2" />
              Panye ({cartCount})
            </Button>
          </Link>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-green-600 text-white sticky top-0 z-50">
        <div className="container mx-auto px-4 flex items-center">
          <Link to="/shop" className="bg-red-500 hover:bg-red-600 p-3">
            <Home className="w-5 h-5" />
          </Link>
          <Link to="/shop/catalog" className="p-3 hover:bg-green-700 font-semibold">
            KATALÒG
          </Link>
        </div>
      </nav>

      {/* Breadcrumb */}
      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Link to="/shop" className="hover:text-green-600">Lakay</Link>
            <ChevronRight className="w-4 h-4" />
            <Link to="/shop/catalog" className="hover:text-green-600">Katalòg</Link>
            <ChevronRight className="w-4 h-4" />
            <span className="text-gray-900 font-medium">{product.name}</span>
          </div>
        </div>
      </div>

      {/* Product Section */}
      <div className="container mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-8">
            {/* Product Image */}
            <div className="relative">
              <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                <img 
                  src={product.image_url ? `${API.replace('/api', '')}${product.image_url}` : getProductImage(product.name)}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <Button
                size="icon"
                variant="outline"
                className="absolute top-4 right-4 bg-white hover:bg-red-50 text-gray-600 hover:text-red-500"
              >
                <Heart className="w-6 h-6" />
              </Button>
              {product.quantity < 10 && (
                <Badge className="absolute top-4 left-4 bg-orange-500 text-white">Stòk limite!</Badge>
              )}
            </div>

            {/* Product Info */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{product.name}</h1>
              
              {/* Rating */}
              <div className="flex items-center gap-2 mb-4">
                <div className="flex">
                  {[1,2,3,4,5].map(i => (
                    <Star key={i} className={`w-5 h-5 ${i <= 4 ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                  ))}
                </div>
                <span className="text-gray-600">(24 opinyon)</span>
              </div>

              {/* Price */}
              <div className="mb-6">
                <span className="text-4xl font-bold text-green-600">
                  {formatPrice(product.sale_price)}
                </span>
              </div>

              {/* Description */}
              <p className="text-gray-600 mb-6">{product.description}</p>

              {/* Stock */}
              <div className="mb-6">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                  product.quantity > 10 
                    ? 'bg-green-100 text-green-800' 
                    : product.quantity > 0 
                    ? 'bg-orange-100 text-orange-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  {product.quantity > 10 
                    ? `✓ Nan stòk (${product.quantity} inite)` 
                    : product.quantity > 0 
                    ? `⚠ Stòk limite (${product.quantity} inite)`
                    : '✗ Pa gen nan stòk'
                  }
                </span>
              </div>

              {/* Quantity Selector */}
              <div className="flex items-center gap-4 mb-6">
                <span className="font-semibold text-gray-700">Kantite:</span>
                <div className="flex items-center border border-gray-300 rounded-lg">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="h-10 w-10"
                  >
                    <Minus className="w-4 h-4" />
                  </Button>
                  <span className="w-12 text-center font-semibold">{quantity}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setQuantity(Math.min(product.quantity, quantity + 1))}
                    className="h-10 w-10"
                    disabled={quantity >= product.quantity}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 mb-8">
                <Button 
                  onClick={addToCart}
                  className="flex-1 h-12 bg-green-600 hover:bg-green-700 text-lg font-semibold"
                  disabled={product.quantity === 0}
                >
                  <ShoppingCart className="w-5 h-5 mr-2" />
                  AJOUTE NAN PANYE
                </Button>
                <Button 
                  onClick={buyNow}
                  className="flex-1 h-12 bg-red-500 hover:bg-red-600 text-lg font-semibold"
                  disabled={product.quantity === 0}
                >
                  ACHTE KOUNYE A
                </Button>
              </div>

              {/* Features */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t">
                <div className="text-center">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <Truck className="w-6 h-6 text-green-600" />
                  </div>
                  <p className="text-sm font-semibold text-gray-700">Livrezon Rapid</p>
                  <p className="text-xs text-gray-500">24-48 èdtan</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <Shield className="w-6 h-6 text-blue-600" />
                  </div>
                  <p className="text-sm font-semibold text-gray-700">Peman Sekirize</p>
                  <p className="text-xs text-gray-500">MonCash</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <RotateCcw className="w-6 h-6 text-orange-600" />
                  </div>
                  <p className="text-sm font-semibold text-gray-700">Retou Fasil</p>
                  <p className="text-xs text-gray-500">Nan 7 jou</p>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="border-t">
            <Tabs defaultValue="description" className="p-8">
              <TabsList className="mb-6">
                <TabsTrigger value="description">Deskripsyon</TabsTrigger>
                <TabsTrigger value="info">Enfòmasyon</TabsTrigger>
                <TabsTrigger value="reviews">Opinyon (24)</TabsTrigger>
              </TabsList>
              <TabsContent value="description" className="text-gray-600">
                <h3 className="font-semibold text-gray-900 mb-2">Konsènan pwodui sa a</h3>
                <p>{product.description}</p>
                <p className="mt-4">Pwodui lokal kalite siperyè, ki soti dirèkteman nan men pwodiktè patnè nou yo an Ayiti.</p>
              </TabsContent>
              <TabsContent value="info">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Stòk disponib</p>
                    <p className="font-semibold">{product.quantity} inite</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Pri inite</p>
                    <p className="font-semibold">{formatPrice(product.sale_price)}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Kategori</p>
                    <p className="font-semibold">Pwodui Lokal</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Orijin</p>
                    <p className="font-semibold">Ayiti 🇭🇹</p>
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="reviews">
                <div className="space-y-4">
                  {[
                    { name: "Marie T.", rating: 5, comment: "Pwodui ekselan! Trè fre epi bon kalite." },
                    { name: "Jean P.", rating: 4, comment: "Bon rapò kalite-pri. Livrezon rapid." },
                    { name: "Sophie M.", rating: 5, comment: "Mwen rekòmande! Pwodui lokal bon kalite." }
                  ].map((review, idx) => (
                    <div key={idx} className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-semibold">{review.name}</span>
                        <div className="flex">
                          {[1,2,3,4,5].map(i => (
                            <Star key={i} className={`w-4 h-4 ${i <= review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                          ))}
                        </div>
                      </div>
                      <p className="text-gray-600">{review.comment}</p>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8 mt-12">
        <div className="container mx-auto px-4 text-center">
          <p className="text-gray-400">© 2024 Afèpanou. Tout dwa rezève. 🇭🇹</p>
        </div>
      </footer>
    </div>
  );
};

export default ProductDetail;
