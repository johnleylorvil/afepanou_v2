import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API } from '../../App';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { 
  ShoppingCart, Package, Plus, Minus, Trash2, ArrowLeft, ArrowRight,
  Phone, Home
} from 'lucide-react';
import { toast } from 'sonner';

// Product images placeholders
const PRODUCT_IMAGES = {
  'riz': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400',
  'huile': 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400',
  'sucre': 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=400',
  'tomate': 'https://images.unsplash.com/photo-1546470427-e5cc76f21b5b?w=400',
  'laitue': 'https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?w=400',
  'oignon': 'https://images.unsplash.com/photo-1518977956812-cd3dbadaaf31?w=400',
  'mais': 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=400',
  'banane': 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400',
  'manioc': 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400',
  'arachide': 'https://images.unsplash.com/photo-1567892320421-1c657571ea4e?w=400',
  'haricot': 'https://images.unsplash.com/photo-1551438632-e8c7d9a5d1b7?w=400',
  'panier': 'https://images.unsplash.com/photo-1595855759920-86582396756a?w=400',
  'default': 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400'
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

const Cart = () => {
  const navigate = useNavigate();
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCart();
    window.addEventListener('cartUpdated', loadCart);
    return () => window.removeEventListener('cartUpdated', loadCart);
  }, []);

  const loadCart = () => {
    const savedCart = localStorage.getItem('afepanou_cart');
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
    setLoading(false);
  };

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity < 1) {
      removeItem(productId);
      return;
    }

    const updatedCart = cart.map(item => {
      if (item.product.id === productId) {
        if (newQuantity > item.product.quantity) {
          toast.error(`Stòk ensifizan! Maksimòm: ${item.product.quantity}`);
          return item;
        }
        return { ...item, quantity: newQuantity };
      }
      return item;
    });

    setCart(updatedCart);
    localStorage.setItem('afepanou_cart', JSON.stringify(updatedCart));
    window.dispatchEvent(new Event('cartUpdated'));
  };

  const removeItem = (productId) => {
    const updatedCart = cart.filter(item => item.product.id !== productId);
    setCart(updatedCart);
    localStorage.setItem('afepanou_cart', JSON.stringify(updatedCart));
    toast.success('Atik retire nan panye');
    window.dispatchEvent(new Event('cartUpdated'));
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem('afepanou_cart');
    toast.success('Panye vid');
    window.dispatchEvent(new Event('cartUpdated'));
  };

  const getSubtotal = () => {
    return cart.reduce((sum, item) => sum + (item.product.sale_price * item.quantity), 0);
  };

  const getDeliveryFee = () => {
    return getSubtotal() >= 5000 ? 0 : 500;
  };

  const getTotal = () => {
    return getSubtotal() + getDeliveryFee();
  };

  const getTotalItems = () => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-gray-600">Chajman...</div>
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

          <Link to="/shop/catalog">
            <Button variant="outline" className="border-green-600 text-green-600">
              <Package className="h-5 w-5 mr-2" />
              Kontinye Achte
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
          <span className="p-3 bg-green-700 font-semibold">PANYE MWEN</span>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Panye Mwen</h1>

        {cart.length === 0 ? (
          <Card className="border-0 shadow-lg">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <ShoppingCart className="h-24 w-24 text-gray-300 mb-6" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Panye ou vid</h2>
              <p className="text-gray-600 mb-6">Dekouvri pwodui nou yo epi ajoute yo nan panye ou</p>
              <Link to="/shop/catalog">
                <Button className="bg-green-600 hover:bg-green-700">
                  <Package className="h-5 w-5 mr-2" />
                  Dekouvri Pwodui
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              {cart.map((item) => (
                <Card key={item.product.id} className="border shadow-md" data-testid={`cart-item-${item.product.id}`}>
                  <CardContent className="p-6">
                    <div className="flex gap-6">
                      {/* Product Image */}
                      <Link to={`/shop/product/${item.product.id}`}>
                        <div className="w-24 h-24 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                          <img
                            src={item.product.image_url ? `${API.replace('/api', '')}${item.product.image_url}` : getProductImage(item.product.name)}
                            alt={item.product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </Link>

                      {/* Product Info */}
                      <div className="flex-1 min-w-0">
                        <Link to={`/shop/product/${item.product.id}`}>
                          <h3 className="text-lg font-bold text-gray-900 hover:text-green-600 transition-colors">
                            {item.product.name}
                          </h3>
                        </Link>
                        <p className="text-green-600 font-semibold mt-1">
                          {formatPrice(item.product.sale_price)}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          Stòk disponib: {item.product.quantity}
                        </p>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex flex-col items-end gap-3">
                        <div className="flex items-center border border-gray-300 rounded-lg">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <span className="w-10 text-center font-semibold">{item.quantity}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                            disabled={item.quantity >= item.product.quantity}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>

                        <p className="text-lg font-bold text-gray-900">
                          {formatPrice(item.product.sale_price * item.quantity)}
                        </p>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeItem(item.product.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Retire
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {/* Clear Cart Button */}
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  onClick={clearCart}
                  className="text-red-600 border-red-200 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Vide Panye
                </Button>
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <Card className="border-0 shadow-lg sticky top-20">
                <CardHeader className="border-b bg-green-600 text-white rounded-t-lg">
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingCart className="h-5 w-5" />
                    Rezime
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="flex justify-between text-gray-600">
                    <span>Kantite atik</span>
                    <span className="font-semibold">{getTotalItems()}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Sou-total</span>
                    <span className="font-semibold">{formatPrice(getSubtotal())}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Livrezon</span>
                    <span className={`font-semibold ${getDeliveryFee() === 0 ? 'text-green-600' : ''}`}>
                      {getDeliveryFee() === 0 ? 'GRATIS' : formatPrice(getDeliveryFee())}
                    </span>
                  </div>
                  {getSubtotal() < 5000 && (
                    <p className="text-xs text-orange-600 bg-orange-50 p-2 rounded">
                      💡 Ajoute {formatPrice(5000 - getSubtotal())} pou jwenn livrezon gratis!
                    </p>
                  )}
                  <div className="border-t pt-4">
                    <div className="flex justify-between text-xl font-bold">
                      <span>Total</span>
                      <span className="text-green-600">
                        {formatPrice(getTotal())}
                      </span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="p-6 pt-0 flex flex-col gap-3">
                  <Button
                    onClick={() => navigate('/shop/checkout')}
                    className="w-full h-12 bg-green-600 hover:bg-green-700 text-base font-semibold"
                  >
                    KÒMANDE
                    <ArrowRight className="h-5 w-5 ml-2" />
                  </Button>
                  <Link to="/shop/catalog" className="w-full">
                    <Button variant="outline" className="w-full border-green-600 text-green-600 hover:bg-green-50">
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Kontinye Achte
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            </div>
          </div>
        )}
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

export default Cart;
