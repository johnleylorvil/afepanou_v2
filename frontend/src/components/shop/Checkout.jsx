import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API } from '../../App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  ShoppingCart, Phone, Home, Upload, CheckCircle, Copy, 
  AlertCircle, CreditCard, Smartphone, DollarSign, RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";

// Format price in Gourdes
const formatPrice = (price) => {
  return `${price.toLocaleString()} HTG`;
};

// Format price in USD
const formatUSD = (price) => {
  return `$${price.toFixed(2)} USD`;
};

// Product images placeholders
const PRODUCT_IMAGES = {
  'riz': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400',
  'huile': 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400',
  'sucre': 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=400',
  'tomate': 'https://images.unsplash.com/photo-1546470427-e5cc76f21b5b?w=400',
  'banane': 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400',
  'default': 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400'
};

const getProductImage = (productName) => {
  const name = productName.toLowerCase();
  for (const [key, url] of Object.entries(PRODUCT_IMAGES)) {
    if (name.includes(key)) return url;
  }
  return PRODUCT_IMAGES.default;
};

const Checkout = () => {
  const navigate = useNavigate();
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Info, 2: Payment, 3: Confirmation
  const [paymentProof, setPaymentProof] = useState(null);
  const [paymentProofPreview, setPaymentProofPreview] = useState(null);
  const [orderNumber, setOrderNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('moncash'); // 'moncash' or 'paypal'
  const [paypalConfig, setPaypalConfig] = useState(null);
  const [exchangeRate, setExchangeRate] = useState(132); // Default rate
  const [paypalOrderId, setPaypalOrderId] = useState(null);
  
  // Form data
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    notes: ''
  });

  // MonCash info (configurable by admin)
  const MONCASH_NUMBER = '+509 4756 1234';
  const MONCASH_NAME = 'AFEPANOU STORE';

  useEffect(() => {
    loadCart();
    loadPaypalConfig();
  }, []);

  const loadPaypalConfig = async () => {
    try {
      const response = await fetch(`${API}/paypal/config`);
      if (response.ok) {
        const config = await response.json();
        setPaypalConfig(config);
        if (config.exchange_rate) {
          setExchangeRate(config.exchange_rate);
        }
      }
    } catch (error) {
      console.error('Error loading PayPal config:', error);
    }
  };

  const loadCart = () => {
    const savedCart = localStorage.getItem('afepanou_cart');
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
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

  // Convert HTG to USD using current exchange rate
  const convertToUSD = (amountHTG) => {
    return (amountHTG / exchangeRate).toFixed(2);
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Fichye a twò gwo! Max 5MB');
        return;
      }
      setPaymentProof(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPaymentProofPreview(reader.result);
      };
      reader.readAsDataURL(file);
      toast.success('Prèv peman an chaje!');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Nimewo kopye!');
  };

  const validateStep1 = () => {
    if (!formData.fullName || !formData.phone || !formData.address || !formData.city) {
      toast.error('Tanpri ranpli tout chan obligatwa yo');
      return false;
    }
    return true;
  };

  const proceedToPayment = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  // Prepare cart items for order
  const prepareCartItems = () => {
    return cart.map(item => ({
      product_id: item.product.id,
      product_name: item.product.name,
      quantity: item.quantity,
      unit_price: item.product.sale_price,
      total: item.product.sale_price * item.quantity
    }));
  };

  const submitOrder = async () => {
    if (!paymentProof) {
      toast.error('Tanpri uploade prèv peman MonCash ou');
      return;
    }

    setLoading(true);

    try {
      // Create form data for file upload
      const formDataUpload = new FormData();
      formDataUpload.append('payment_proof', paymentProof);
      formDataUpload.append('customer_name', formData.fullName);
      formDataUpload.append('customer_email', formData.email || '');
      formDataUpload.append('customer_phone', formData.phone);
      formDataUpload.append('delivery_address', `${formData.address}, ${formData.city}`);
      formDataUpload.append('notes', formData.notes || '');
      formDataUpload.append('total_amount', getTotal().toString());
      formDataUpload.append('items', JSON.stringify(prepareCartItems()));

      const response = await fetch(`${API}/shop/orders/moncash`, {
        method: 'POST',
        body: formDataUpload
      });

      if (response.ok) {
        const data = await response.json();
        setOrderNumber(data.order_number || `WEB-${Date.now()}`);
        setStep(3);
        // Clear cart
        localStorage.removeItem('afepanou_cart');
        window.dispatchEvent(new Event('cartUpdated'));
        toast.success('Kòmand ou soumèt avèk siksè!');
      } else {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Order submission failed');
      }
    } catch (error) {
      console.error('Error submitting order:', error);
      toast.error(error.message || 'Erè nan soumisyon kòmand lan. Tanpri eseye ankò.');
    } finally {
      setLoading(false);
    }
  };

  // Create PayPal order
  const createPayPalOrder = async () => {
    try {
      const response = await fetch(`${API}/paypal/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          total_amount_htg: getTotal(),
          description: `Afepanou - Commande`,
          customer_name: formData.fullName,
          customer_phone: formData.phone,
          customer_email: formData.email || null,
          delivery_address: `${formData.address}, ${formData.city}`,
          items: prepareCartItems(),
          notes: formData.notes || null
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Erreur création commande');
      }
      
      const data = await response.json();
      setPaypalOrderId(data.order_id);
      return data.id;
    } catch (error) {
      console.error('PayPal create order error:', error);
      toast.error(error.message || 'Erè nan kreye kòmand PayPal');
      throw error;
    }
  };

  // Capture PayPal payment
  const capturePayPalPayment = async (data) => {
    try {
      const response = await fetch(
        `${API}/paypal/orders/${data.orderID}/capture?payer_id=${data.payerID}${paypalOrderId ? `&order_id=${paypalOrderId}` : ''}`, 
        { method: 'POST' }
      );
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Erreur capture paiement');
      }
      
      const result = await response.json();
      
      if (result.status === 'COMPLETED') {
        setOrderNumber(result.order_number || `PP-${data.orderID.slice(0, 8)}`);
        setStep(3);
        localStorage.removeItem('afepanou_cart');
        window.dispatchEvent(new Event('cartUpdated'));
        toast.success('Peman regle avèk siksè!');
      }
      
      return result;
    } catch (error) {
      console.error('PayPal capture error:', error);
      toast.error(error.message || 'Erè nan peman PayPal');
      throw error;
    }
  };

  if (cart.length === 0 && step !== 3) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 py-4">
          <div className="container mx-auto px-4 flex items-center justify-center">
            <Link to="/shop" className="flex items-center gap-2">
              <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-xl">A</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">
                <span className="text-green-600">Afè</span>panou
              </h1>
            </Link>
          </div>
        </header>

        <div className="container mx-auto px-4 py-16 text-center">
          <ShoppingCart className="w-24 h-24 text-gray-300 mx-auto mb-6" />
          <h2 className="text-2xl font-bold mb-4">Panye ou vid</h2>
          <p className="text-gray-600 mb-6">Ajoute kèk pwodui nan panye ou anvan ou peye</p>
          <Link to="/shop/catalog">
            <Button className="bg-green-600 hover:bg-green-700">
              Kontinye Achte
            </Button>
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
          <span>🇭🇹 Kreyòl | HTG (Gourde)</span>
          <span>Peman sekirize via MonCash oswa PayPal</span>
        </div>
      </div>

      {/* Header */}
      <header className="bg-white border-b border-gray-200 py-4">
        <div className="container mx-auto px-4 flex items-center justify-between">
          <Link to="/shop" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-xl">A</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              <span className="text-green-600">Afè</span>panou
            </h1>
          </Link>
          <Link to="/shop/cart">
            <Button variant="outline" className="border-green-600 text-green-600">
              <ShoppingCart className="w-5 h-5 mr-2" />
              Retounen nan Panye
            </Button>
          </Link>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-green-600 text-white">
        <div className="container mx-auto px-4 flex items-center">
          <Link to="/shop" className="bg-red-500 p-3">
            <Home className="w-5 h-5" />
          </Link>
          <span className="p-3 font-semibold">CHECKOUT</span>
        </div>
      </nav>

      {/* Progress Steps */}
      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-center gap-4">
            <div className={`flex items-center gap-2 ${step >= 1 ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 1 ? 'bg-green-600 text-white' : 'bg-gray-200'}`}>1</div>
              <span className="font-semibold">Enfòmasyon</span>
            </div>
            <div className={`w-12 h-1 ${step >= 2 ? 'bg-green-600' : 'bg-gray-200'}`} />
            <div className={`flex items-center gap-2 ${step >= 2 ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 2 ? 'bg-green-600 text-white' : 'bg-gray-200'}`}>2</div>
              <span className="font-semibold">Peman</span>
            </div>
            <div className={`w-12 h-1 ${step >= 3 ? 'bg-green-600' : 'bg-gray-200'}`} />
            <div className={`flex items-center gap-2 ${step >= 3 ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 3 ? 'bg-green-600 text-white' : 'bg-gray-200'}`}>3</div>
              <span className="font-semibold">Konfimasyon</span>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Step 1: Customer Information */}
            {step === 1 && (
              <Card className="shadow-lg">
                <CardHeader className="bg-green-600 text-white rounded-t-lg">
                  <CardTitle className="flex items-center gap-2">
                    <Phone className="w-5 h-5" />
                    Enfòmasyon Kliyan
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="fullName">Non Konplè *</Label>
                      <Input
                        id="fullName"
                        name="fullName"
                        data-testid="checkout-fullname-input"
                        value={formData.fullName}
                        onChange={handleInputChange}
                        placeholder="Non ou ak siyati"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone">Nimewo Telefòn *</Label>
                      <Input
                        id="phone"
                        name="phone"
                        data-testid="checkout-phone-input"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="+509 XXXX XXXX"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="email">Imèl (opsyonèl)</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      data-testid="checkout-email-input"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="email@example.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="address">Adrès Livrezon *</Label>
                    <Input
                      id="address"
                      name="address"
                      data-testid="checkout-address-input"
                      value={formData.address}
                      onChange={handleInputChange}
                      placeholder="Ri, nimewo kay, katye"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="city">Vil *</Label>
                    <Input
                      id="city"
                      name="city"
                      data-testid="checkout-city-input"
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="Pòtoprens, Okay, Gonayiv..."
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="notes">Nòt (opsyonèl)</Label>
                    <Textarea
                      id="notes"
                      name="notes"
                      data-testid="checkout-notes-input"
                      value={formData.notes}
                      onChange={handleInputChange}
                      placeholder="Enstriksyon espesyal pou livrezon..."
                      rows={3}
                    />
                  </div>
                  <Button 
                    onClick={proceedToPayment}
                    data-testid="proceed-to-payment-btn"
                    className="w-full h-12 bg-green-600 hover:bg-green-700 text-lg font-semibold"
                  >
                    Kontinye nan Peman
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Step 2: Payment */}
            {step === 2 && (
              <div className="space-y-6">
                {/* Payment Method Selection */}
                <Card className="shadow-lg">
                  <CardHeader className="bg-[#1A7F4B] text-white rounded-t-lg">
                    <CardTitle className="flex items-center gap-2">
                      <CreditCard className="w-5 h-5" />
                      Chwazi Metòd Peman
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <button
                        onClick={() => setPaymentMethod('moncash')}
                        data-testid="payment-method-moncash"
                        className={`p-4 rounded-lg border-2 transition-all ${
                          paymentMethod === 'moncash' 
                            ? 'border-orange-500 bg-orange-50' 
                            : 'border-gray-200 hover:border-orange-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Smartphone className={`w-8 h-8 ${paymentMethod === 'moncash' ? 'text-orange-500' : 'text-gray-400'}`} />
                          <div className="text-left">
                            <p className="font-semibold text-gray-900">MonCash</p>
                            <p className="text-sm text-gray-500">Peman mobil lokal</p>
                          </div>
                        </div>
                      </button>
                      
                      {paypalConfig?.is_configured && (
                        <button
                          onClick={() => setPaymentMethod('paypal')}
                          data-testid="payment-method-paypal"
                          className={`p-4 rounded-lg border-2 transition-all ${
                            paymentMethod === 'paypal' 
                              ? 'border-blue-500 bg-blue-50' 
                              : 'border-gray-200 hover:border-blue-300'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <CreditCard className={`w-8 h-8 ${paymentMethod === 'paypal' ? 'text-blue-500' : 'text-gray-400'}`} />
                            <div className="text-left">
                              <p className="font-semibold text-gray-900">PayPal</p>
                              <p className="text-sm text-gray-500">Kat kredi / PayPal</p>
                            </div>
                          </div>
                        </button>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* PayPal Payment */}
                {paymentMethod === 'paypal' && paypalConfig?.is_configured && (
                  <Card className="shadow-lg border-2 border-blue-400">
                    <CardHeader className="bg-blue-600 text-white rounded-t-lg">
                      <CardTitle className="flex items-center gap-2">
                        <CreditCard className="w-5 h-5" />
                        Peman via PayPal
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                      {/* Currency Conversion Info */}
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4 mb-6">
                        <div className="flex items-center gap-2 mb-3">
                          <RefreshCw className="w-5 h-5 text-blue-600" />
                          <h4 className="font-semibold text-blue-900">Konvèsyon Deviz</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-white p-3 rounded-lg border">
                            <p className="text-xs text-gray-500 mb-1">Montan an Goud</p>
                            <p className="text-xl font-bold text-green-600">{formatPrice(getTotal())}</p>
                          </div>
                          <div className="bg-white p-3 rounded-lg border">
                            <p className="text-xs text-gray-500 mb-1">Ekivalan PayPal</p>
                            <p className="text-xl font-bold text-blue-600">{formatUSD(parseFloat(convertToUSD(getTotal())))}</p>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                          <DollarSign className="w-4 h-4" />
                          <span>Taux: 1 USD = {exchangeRate} HTG</span>
                        </div>
                      </div>

                      {paypalConfig.mode === 'sandbox' && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                          <p className="text-sm text-yellow-800">
                            ⚠️ <strong>Mode Test:</strong> Itilize kont sandbox PayPal pou teste
                          </p>
                        </div>
                      )}
                      
                      <PayPalScriptProvider options={{ 
                        clientId: paypalConfig.client_id,
                        currency: "USD"
                      }}>
                        <PayPalButtons
                          style={{ layout: "vertical", shape: "rect" }}
                          data-testid="paypal-buttons"
                          createOrder={createPayPalOrder}
                          onApprove={capturePayPalPayment}
                          onError={(err) => {
                            console.error('PayPal error:', err);
                            toast.error('Erè nan peman PayPal. Tanpri eseye ankò.');
                          }}
                          onCancel={() => {
                            toast.info('Peman PayPal anile');
                          }}
                        />
                      </PayPalScriptProvider>

                      <div className="mt-4">
                        <Button 
                          variant="outline" 
                          onClick={() => setStep(1)}
                          data-testid="back-to-info-btn"
                          className="w-full"
                        >
                          ← Retounen
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* MonCash Instructions */}
                {paymentMethod === 'moncash' && (
                <>
                <Card className="shadow-lg border-2 border-orange-400">
                  <CardHeader className="bg-orange-500 text-white rounded-t-lg">
                    <CardTitle className="flex items-center gap-2">
                      <Smartphone className="w-5 h-5" />
                      Peman via MonCash
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
                      <h4 className="font-bold text-orange-800 mb-2">📱 Kòman pou peye:</h4>
                      <ol className="list-decimal list-inside text-orange-700 space-y-2">
                        <li>Ouvè aplikasyon MonCash ou</li>
                        <li>Ale nan "Voye Lajan" oswa "Transfer"</li>
                        <li>Antre nimewo sa a: <strong>{MONCASH_NUMBER}</strong></li>
                        <li>Antre montan: <strong>{formatPrice(getTotal())}</strong></li>
                        <li>Konfime transfè a</li>
                        <li>Fè yon <strong>screenshot</strong> konfirmasyon an</li>
                        <li>Upload screenshot la anba a</li>
                      </ol>
                    </div>

                    <div className="bg-gray-100 rounded-lg p-4 mb-6">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="text-sm text-gray-500">Nimewo MonCash:</p>
                          <p className="text-xl font-bold text-gray-900">{MONCASH_NUMBER}</p>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm"
                          data-testid="copy-moncash-btn"
                          onClick={() => copyToClipboard(MONCASH_NUMBER.replace(/\s/g, ''))}
                        >
                          <Copy className="w-4 h-4 mr-1" />
                          Kopye
                        </Button>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Non kont:</p>
                        <p className="text-lg font-semibold text-gray-900">{MONCASH_NAME}</p>
                      </div>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                        <div>
                          <p className="text-sm text-blue-800">
                            <strong>Enpòtan:</strong> Tanpri asire w ke ou voye <strong>egzakteman {formatPrice(getTotal())}</strong> pou evite pwoblèm ak kòmand ou.
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-lg">
                  <CardHeader className="bg-green-600 text-white rounded-t-lg">
                    <CardTitle className="flex items-center gap-2">
                      <Upload className="w-5 h-5" />
                      Upload Prèv Peman
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                      {paymentProofPreview ? (
                        <div className="space-y-4">
                          <img 
                            src={paymentProofPreview} 
                            alt="Payment proof" 
                            className="max-h-64 mx-auto rounded-lg shadow"
                          />
                          <div className="flex items-center justify-center gap-2 text-green-600">
                            <CheckCircle className="w-5 h-5" />
                            <span className="font-semibold">Prèv peman chaje!</span>
                          </div>
                          <Button 
                            variant="outline" 
                            onClick={() => {
                              setPaymentProof(null);
                              setPaymentProofPreview(null);
                            }}
                          >
                            Chanje Imaj
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <Upload className="w-16 h-16 text-gray-400 mx-auto" />
                          <div>
                            <p className="text-gray-600 mb-2">
                              Klike oswa deplase screenshot konfirmasyon MonCash ou isit la
                            </p>
                            <p className="text-sm text-gray-400">PNG, JPG jiska 5MB</p>
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileUpload}
                            className="hidden"
                            id="payment-proof"
                            data-testid="payment-proof-input"
                          />
                          <Label 
                            htmlFor="payment-proof" 
                            className="inline-block px-6 py-3 bg-green-600 text-white rounded-lg cursor-pointer hover:bg-green-700 transition-colors"
                          >
                            Chwazi Fichye
                          </Label>
                        </div>
                      )}
                    </div>

                    <div className="mt-6 flex gap-4">
                      <Button 
                        variant="outline" 
                        onClick={() => setStep(1)}
                        className="flex-1"
                        data-testid="moncash-back-btn"
                      >
                        ← Retounen
                      </Button>
                      <Button 
                        onClick={submitOrder}
                        disabled={!paymentProof || loading}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                        data-testid="submit-moncash-order-btn"
                      >
                        {loading ? 'Ap soumèt...' : 'Soumèt Kòmand'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
                </>
                )}
              </div>
            )}

            {/* Step 3: Confirmation */}
            {step === 3 && (
              <Card className="shadow-lg" data-testid="order-confirmation">
                <CardContent className="p-12 text-center">
                  <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle className="w-12 h-12 text-green-600" />
                  </div>
                  <h2 className="text-3xl font-bold text-gray-900 mb-2">Mèsi pou kòmand ou!</h2>
                  <p className="text-gray-600 mb-6">
                    {paymentMethod === 'paypal' 
                      ? 'Peman ou resevwa. N ap prepare kòmand ou.'
                      : 'Nou resevwa kòmand ou ak prèv peman an. N ap verifye epi kontakte ou byen vit.'
                    }
                  </p>
                  
                  <div className="bg-gray-100 rounded-lg p-6 mb-6">
                    <p className="text-sm text-gray-500 mb-1">Nimewo Kòmand:</p>
                    <p className="text-2xl font-bold text-green-600" data-testid="order-number">{orderNumber}</p>
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 text-left">
                    <h4 className="font-semibold text-yellow-800 mb-2">⏳ Kisa k ap pase apre sa?</h4>
                    <ul className="text-sm text-yellow-700 space-y-1">
                      {paymentMethod === 'moncash' && (
                        <li>1. Nou pral verifye peman MonCash ou</li>
                      )}
                      <li>{paymentMethod === 'moncash' ? '2' : '1'}. Ou pral resevwa yon apèl oswa mesaj konfirmasyon</li>
                      <li>{paymentMethod === 'moncash' ? '3' : '2'}. Kòmand ou ap prepare pou livrezon</li>
                      <li>{paymentMethod === 'moncash' ? '4' : '3'}. Livrezon nan 24-48 èdtan</li>
                    </ul>
                  </div>

                  <div className="flex gap-4 justify-center">
                    <Link to="/shop">
                      <Button variant="outline" className="border-green-600 text-green-600" data-testid="return-home-btn">
                        Retounen Lakay
                      </Button>
                    </Link>
                    <Link to="/shop/catalog">
                      <Button className="bg-green-600 hover:bg-green-700" data-testid="continue-shopping-btn">
                        Kontinye Achte
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <Card className="shadow-lg sticky top-4">
              <CardHeader className="bg-green-600 text-white rounded-t-lg">
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5" />
                  Rezime Kòmand
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                {/* Cart Items */}
                <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                  {cart.map((item) => (
                    <div key={item.product.id} className="flex gap-3 pb-3 border-b">
                      <div className="w-16 h-16 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                        <img 
                          src={item.product.image_url ? `${API.replace('/api', '')}${item.product.image_url}` : getProductImage(item.product.name)}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm line-clamp-1">{item.product.name}</p>
                        <p className="text-xs text-gray-500">Kantite: {item.quantity}</p>
                        <p className="text-sm text-green-600 font-semibold">
                          {formatPrice(item.product.sale_price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="space-y-2 pt-4 border-t">
                  <div className="flex justify-between text-gray-600">
                    <span>Sou-total</span>
                    <span>{formatPrice(getSubtotal())}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Livrezon</span>
                    <span className={getDeliveryFee() === 0 ? 'text-green-600 font-semibold' : ''}>
                      {getDeliveryFee() === 0 ? 'GRATIS' : formatPrice(getDeliveryFee())}
                    </span>
                  </div>
                  {getSubtotal() < 5000 && (
                    <p className="text-xs text-orange-600 bg-orange-50 p-2 rounded">
                      💡 Ajoute {formatPrice(5000 - getSubtotal())} pou jwenn livrezon gratis!
                    </p>
                  )}
                  <div className="flex justify-between text-xl font-bold pt-2 border-t">
                    <span>Total</span>
                    <span className="text-green-600" data-testid="order-total">{formatPrice(getTotal())}</span>
                  </div>
                  
                  {/* USD Equivalent for PayPal */}
                  {paymentMethod === 'paypal' && paypalConfig?.is_configured && (
                    <div className="bg-blue-50 p-2 rounded mt-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-blue-700">PayPal (USD)</span>
                        <span className="font-semibold text-blue-700" data-testid="order-total-usd">
                          {formatUSD(parseFloat(convertToUSD(getTotal())))}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment Method Indicator */}
                <div className="mt-4 p-3 rounded-lg" style={{ 
                  backgroundColor: paymentMethod === 'paypal' ? '#EFF6FF' : '#FFF7ED' 
                }}>
                  <div className="flex items-center gap-2" style={{ 
                    color: paymentMethod === 'paypal' ? '#1D4ED8' : '#C2410C' 
                  }}>
                    {paymentMethod === 'paypal' ? (
                      <CreditCard className="w-5 h-5" />
                    ) : (
                      <Smartphone className="w-5 h-5" />
                    )}
                    <span className="font-semibold">
                      Peman via {paymentMethod === 'paypal' ? 'PayPal' : 'MonCash'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-6 mt-12">
        <div className="container mx-auto px-4 text-center text-gray-400 text-sm">
          © 2024 Afèpanou. Tout dwa rezève. 🇭🇹
        </div>
      </footer>
    </div>
  );
};

export default Checkout;
