import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../App';
import { apiClient } from '../../utils/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Package, LogOut, CheckCircle, MapPin, Phone, User } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

const LivreurDashboard = () => {
  const { user, token, logout } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [clients, setClients] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [deliverDialogOpen, setDeliverDialogOpen] = useState(false);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const api = apiClient(token);
      const [ordersData, clientsData] = await Promise.all([
        api.get('/orders'),
        api.get('/clients')
      ]);
      
      setOrders(ordersData.filter(o => o.status === 'assigned' || o.status === 'delivered'));
      
      const clientsMap = {};
      clientsData.forEach(client => {
        clientsMap[client.id] = client;
      });
      setClients(clientsMap);
    } catch (error) {
      toast.error('Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const openDeliverDialog = (order) => {
    setSelectedOrder(order);
    setDeliverDialogOpen(true);
  };

  const confirmDelivery = async () => {
    try {
      const api = apiClient(token);
      await api.patch(`/orders/${selectedOrder.id}/deliver`);
      toast.success('Livraison confirmée!');
      setDeliverDialogOpen(false);
      loadOrders();
    } catch (error) {
      toast.error(error.message || 'Erreur lors de la confirmation');
    }
  };

  const pendingOrders = orders.filter(o => o.status === 'assigned');
  const deliveredOrders = orders.filter(o => o.status === 'delivered');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-green-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <Package className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">E-LOGISTIK</h1>
              <p className="text-xs text-slate-500">Livreur</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium text-slate-700" data-testid="livreur-name">{user?.full_name}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={logout}
              className="border-red-200 text-red-600 hover:bg-red-50"
              data-testid="livreur-logout-btn"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6" data-testid="livreur-dashboard">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="border-0 shadow-md">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600">À livrer</p>
                  <p className="text-3xl font-bold text-orange-600" data-testid="pending-count">{pendingOrders.length}</p>
                </div>
                <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                  <Package className="w-6 h-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-md">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600">Livrées</p>
                  <p className="text-3xl font-bold text-green-600" data-testid="delivered-count">{deliveredOrders.length}</p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pending Orders */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-3">Commandes à livrer</h2>
          {pendingOrders.length === 0 ? (
            <Card className="border-0 shadow-md">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Package className="h-16 w-16 text-slate-300 mb-4" />
                <p className="text-slate-500 text-center">Aucune commande à livrer</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3" data-testid="pending-orders-list">
              {pendingOrders.map((order) => {
                const client = clients[order.client_id];
                return (
                  <Card key={order.id} className="border-0 shadow-md" data-testid={`order-card-${order.id}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-base">Commande #{order.po_number}</CardTitle>
                          <Badge variant="secondary" className="mt-1">Assignée</Badge>
                        </div>
                        <p className="text-lg font-bold text-slate-900">
                          {order.total_amount.toLocaleString()} FCFA
                        </p>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {client && (
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-slate-500" />
                            <span className="font-medium">{client.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-slate-500" />
                            <span>{client.address}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-slate-500" />
                            <a href={`tel:${client.phone}`} className="text-blue-600 hover:underline">
                              {client.phone}
                            </a>
                          </div>
                        </div>
                      )}
                      <div className="border-t pt-3">
                        <p className="text-sm font-medium mb-2">Articles ({order.items.length}):</p>
                        <div className="space-y-1">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-sm text-slate-600">
                              <span>{item.product_name} x{item.quantity}</span>
                              <span>{item.total.toLocaleString()} FCFA</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <Button
                        onClick={() => openDeliverDialog(order)}
                        className="w-full bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800"
                        data-testid={`deliver-btn-${order.id}`}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Marquer comme livrée
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Delivered Orders */}
        {deliveredOrders.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">Commandes livrées</h2>
            <div className="space-y-3" data-testid="delivered-orders-list">
              {deliveredOrders.map((order) => {
                const client = clients[order.client_id];
                return (
                  <Card key={order.id} className="border-0 shadow-md opacity-75" data-testid={`delivered-order-card-${order.id}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-base">Commande #{order.po_number}</CardTitle>
                          <Badge variant="default" className="mt-1 bg-green-600">Livrée</Badge>
                        </div>
                        <p className="text-lg font-bold text-slate-900">
                          {order.total_amount.toLocaleString()} FCFA
                        </p>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {client && (
                        <div className="text-sm text-slate-600">
                          <p className="font-medium">{client.name}</p>
                          <p>{client.address}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Deliver Confirmation Dialog */}
      <AlertDialog open={deliverDialogOpen} onOpenChange={setDeliverDialogOpen}>
        <AlertDialogContent data-testid="deliver-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la livraison</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr d'avoir livré la commande #{selectedOrder?.po_number} ?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="deliver-cancel-btn">Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelivery} data-testid="deliver-confirm-btn">
              Confirmer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default LivreurDashboard;
