import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../App';
import { apiClient } from '../../utils/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, Users, ShoppingCart, DollarSign, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

const Overview = () => {
  const { token } = useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const api = apiClient(token);
      const [statsData, lowStockData] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/products/low-stock')
      ]);
      setStats(statsData);
      setLowStockProducts(lowStockData);
    } catch (error) {
      toast.error('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Produits',
      value: stats?.total_products || 0,
      icon: Package,
      color: 'from-blue-500 to-blue-600',
      testId: 'stat-products'
    },
    {
      title: 'Total Clients',
      value: stats?.total_clients || 0,
      icon: Users,
      color: 'from-green-500 to-green-600',
      testId: 'stat-clients'
    },
    {
      title: 'Total Commandes',
      value: stats?.total_orders || 0,
      icon: ShoppingCart,
      color: 'from-purple-500 to-purple-600',
      testId: 'stat-orders'
    },
    {
      title: 'Ventes Totales',
      value: `${(stats?.total_sales || 0).toLocaleString('fr-FR')} FCFA`,
      icon: DollarSign,
      color: 'from-amber-500 to-amber-600',
      testId: 'stat-sales'
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in" data-testid="overview-page">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Tableau de bord</h1>
        <p className="text-slate-500 mt-1">Vue d'ensemble de votre activité</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <Card key={index} className="overflow-hidden border-0 shadow-md hover:shadow-lg transition-shadow" data-testid={stat.testId}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">{stat.title}</p>
                  <p className="text-2xl font-bold text-slate-900 mt-2" data-testid={`${stat.testId}-value`}>
                    {stat.value}
                  </p>
                </div>
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg`}>
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Low Stock Alert */}
      {stats?.low_stock_alerts > 0 && (
        <Alert className="bg-amber-50 border-amber-200" data-testid="low-stock-alert">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <AlertDescription className="text-amber-800 font-medium">
            <span data-testid="low-stock-count">{stats.low_stock_alerts}</span> produit(s) en rupture de stock ou stock faible
          </AlertDescription>
        </Alert>
      )}

      {/* Low Stock Products */}
      {lowStockProducts.length > 0 && (
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-slate-900">Produits à réapprovisionner</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3" data-testid="low-stock-list">
              {lowStockProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                  data-testid={`low-stock-product-${product.id}`}
                >
                  <div>
                    <p className="font-medium text-slate-900">{product.name}</p>
                    <p className="text-sm text-slate-500">Seuil: {product.low_stock_threshold}</p>
                  </div>
                  <Badge variant={product.quantity === 0 ? 'destructive' : 'secondary'} data-testid={`product-quantity-${product.id}`}>
                    {product.quantity} {product.quantity === 0 ? 'Rupture' : 'en stock'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Overview;