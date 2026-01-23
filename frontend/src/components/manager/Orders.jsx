import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../App';
import { apiClient } from '../../utils/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, ShoppingCart as CartIcon, Trash2, Check, UserPlus } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

const Orders = () => {
  const { token } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);
  const [sites, setSites] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [livreurs, setLivreurs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedLivreur, setSelectedLivreur] = useState('');
  const [formData, setFormData] = useState({
    client_id: '',
    site_id: '',
    session_id: '',
    po_number: '',
    items: []
  });
  const [currentItem, setCurrentItem] = useState({
    product_id: '',
    quantity: '1'
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const api = apiClient(token);
      const [ordersData, clientsData, productsData, sitesData, sessionsData, livreursData] = await Promise.all([
        api.get('/orders'),
        api.get('/clients'),
        api.get('/products'),
        api.get('/sites'),
        api.get('/sessions?status=active'),
        api.get('/users?role=livreur')
      ]);
      setOrders(ordersData);
      setClients(clientsData);
      setProducts(productsData);
      setSites(sitesData);
      setSessions(sessionsData);
      setLivreurs(livreursData);
    } catch (error) {
      toast.error('Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const addItem = () => {
    if (!currentItem.product_id) {
      toast.error('Veuillez sélectionner un produit');
      return;
    }
    const product = products.find(p => p.id === currentItem.product_id);
    if (!product) return;

    const quantity = parseInt(currentItem.quantity);
    if (quantity > product.quantity) {
      toast.error(`Stock insuffisant! Disponible: ${product.quantity}`);
      return;
    }

    const existingItemIndex = formData.items.findIndex(item => item.product_id === currentItem.product_id);
    if (existingItemIndex >= 0) {
      toast.error('Ce produit est déjà dans la commande');
      return;
    }

    const newItem = {
      product_id: product.id,
      product_name: product.name,
      quantity: quantity,
      unit_price: product.sale_price,
      total: quantity * product.sale_price
    };

    setFormData({ ...formData, items: [...formData.items, newItem] });
    setCurrentItem({ product_id: '', quantity: '1' });
  };

  const removeItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.items.length === 0) {
      toast.error('Veuillez ajouter au moins un produit');
      return;
    }

    try {
      const api = apiClient(token);
      await api.post('/orders', formData);
      toast.success('Commande créée avec succès');
      setDialogOpen(false);
      resetForm();
      loadData();
    } catch (error) {
      toast.error(error.message || 'Erreur lors de la création');
    }
  };

  const validateOrder = async (orderId) => {
    try {
      const api = apiClient(token);
      await api.patch(`/orders/${orderId}/validate`);
      toast.success('Commande validée avec succès');
      loadData();
    } catch (error) {
      toast.error(error.message || 'Erreur lors de la validation');
    }
  };

  const openAssignDialog = (order) => {
    setSelectedOrder(order);
    setSelectedLivreur('');
    setAssignDialogOpen(true);
  };

  const assignOrder = async () => {
    if (!selectedLivreur) {
      toast.error('Veuillez sélectionner un livreur');
      return;
    }

    try {
      const api = apiClient(token);
      await api.patch(`/orders/${selectedOrder.id}/assign?livreur_id=${selectedLivreur}`);
      toast.success('Commande assignée avec succès');
      setAssignDialogOpen(false);
      loadData();
    } catch (error) {
      toast.error(error.message || 'Erreur lors de l\'assignation');
    }
  };

  const cancelOrder = async (orderId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir annuler cette commande ?')) return;
    
    try {
      const api = apiClient(token);
      await api.patch(`/orders/${orderId}/cancel`);
      toast.success('Commande annulée avec succès');
      loadData();
    } catch (error) {
      toast.error('Erreur lors de l\'annulation');
    }
  };

  const resetForm = () => {
    setFormData({ client_id: '', site_id: '', session_id: '', po_number: '', items: [] });
    setCurrentItem({ product_id: '', quantity: '1' });
  };

  const handleDialogChange = (open) => {
    setDialogOpen(open);
    if (!open) resetForm();
  };

  const getClientName = (clientId) => {
    const client = clients.find(c => c.id === clientId);
    return client ? client.name : '-';
  };

  const getLivreurName = (livreurId) => {
    const livreur = livreurs.find(l => l.id === livreurId);
    return livreur ? livreur.full_name : '-';
  };

  const getStatusBadge = (status) => {
    const variants = {
      draft: { variant: 'secondary', label: 'Brouillon' },
      validated: { variant: 'default', label: 'Validée' },
      assigned: { variant: 'default', label: 'Assignée' },
      delivered: { variant: 'default', label: 'Livrée' },
      cancelled: { variant: 'destructive', label: 'Annulée' }
    };
    const config = variants[status] || variants.draft;
    return <Badge variant={config.variant} data-testid={`order-status-${status}`}>{config.label}</Badge>;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Chargement...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in" data-testid="orders-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Commandes</h1>
          <p className="text-slate-500 mt-1">Gérez les commandes clients</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800" data-testid="add-order-btn">
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle Commande
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="order-dialog">
            <DialogHeader>
              <DialogTitle>Nouvelle commande</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="client_id">Client *</Label>
                  <Select value={formData.client_id} onValueChange={(value) => setFormData({ ...formData, client_id: value })} required>
                    <SelectTrigger data-testid="order-client-select">
                      <SelectValue placeholder="Sélectionnez un client" />
                    </SelectTrigger>
                    <SelectContent position="popper" sideOffset={5}>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="site_id">Site *</Label>
                  <Select value={formData.site_id} onValueChange={(value) => setFormData({ ...formData, site_id: value })} required>
                    <SelectTrigger data-testid="order-site-select">
                      <SelectValue placeholder="Sélectionnez un site" />
                    </SelectTrigger>
                    <SelectContent position="popper" sideOffset={5}>
                      {sites.map((site) => (
                        <SelectItem key={site.id} value={site.id}>{site.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="session_id">Session (optionnel)</Label>
                  <Select value={formData.session_id} onValueChange={(value) => setFormData({ ...formData, session_id: value })}>
                    <SelectTrigger data-testid="order-session-select">
                      <SelectValue placeholder="Sélectionnez une session" />
                    </SelectTrigger>
                    <SelectContent position="popper" sideOffset={5}>
                      {sessions.map((session) => (
                        <SelectItem key={session.id} value={session.id}>{session.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="po_number">Numéro PO *</Label>
                  <Input
                    id="po_number"
                    value={formData.po_number}
                    onChange={(e) => setFormData({ ...formData, po_number: e.target.value })}
                    required
                    placeholder="PO-001"
                    data-testid="order-po-input"
                  />
                </div>
              </div>

              <div className="border-t pt-4">
                <Label className="text-base font-semibold">Articles</Label>
                <div className="mt-3 grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <Label htmlFor="product_id">Produit</Label>
                    <Select value={currentItem.product_id} onValueChange={(value) => setCurrentItem({ ...currentItem, product_id: value })}>
                      <SelectTrigger data-testid="order-product-select">
                        <SelectValue placeholder="Sélectionnez un produit" />
                      </SelectTrigger>
                      <SelectContent position="popper" sideOffset={5}>
                        {products.filter(p => p.site_id === formData.site_id && p.quantity > 0).map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.name} (Stock: {product.quantity})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="quantity">Quantité</Label>
                    <Input
                      id="quantity"
                      type="number"
                      min="1"
                      value={currentItem.quantity}
                      onChange={(e) => setCurrentItem({ ...currentItem, quantity: e.target.value })}
                      data-testid="order-quantity-input"
                    />
                  </div>
                  <div className="col-span-3">
                    <Button type="button" variant="outline" onClick={addItem} className="w-full" data-testid="add-item-btn">
                      <Plus className="h-4 w-4 mr-2" /> Ajouter l'article
                    </Button>
                  </div>
                </div>
                
                {formData.items.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Produit</TableHead>
                          <TableHead>Qté</TableHead>
                          <TableHead>Prix Unit.</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {formData.items.map((item, index) => (
                          <TableRow key={index} data-testid={`order-item-${index}`}>
                            <TableCell>{item.product_name}</TableCell>
                            <TableCell>{item.quantity}</TableCell>
                            <TableCell>{item.unit_price.toLocaleString()} FCFA</TableCell>
                            <TableCell>{item.total.toLocaleString()} FCFA</TableCell>
                            <TableCell>
                              <Button type="button" variant="ghost" size="sm" onClick={() => removeItem(index)} data-testid={`remove-item-${index}`}>
                                <Trash2 className="h-4 w-4 text-red-600" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                        <TableRow>
                          <TableCell colSpan={3} className="text-right font-bold">Total:</TableCell>
                          <TableCell className="font-bold" data-testid="order-total">
                            {formData.items.reduce((sum, item) => sum + item.total, 0).toLocaleString()} FCFA
                          </TableCell>
                          <TableCell></TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>

              <Button type="submit" className="w-full" data-testid="order-submit-btn">
                Créer la commande
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {orders.length === 0 ? (
        <Card className="border-0 shadow-md">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CartIcon className="h-16 w-16 text-slate-300 mb-4" />
            <p className="text-slate-500 text-center">Aucune commande enregistrée</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-0 shadow-md">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>PO #</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Montant</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Livreur</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody data-testid="orders-table">
                  {orders.map((order) => (
                    <TableRow key={order.id} data-testid={`order-row-${order.id}`}>
                      <TableCell className="font-medium">{order.po_number}</TableCell>
                      <TableCell>{getClientName(order.client_id)}</TableCell>
                      <TableCell>{order.total_amount.toLocaleString()} FCFA</TableCell>
                      <TableCell>{getStatusBadge(order.status)}</TableCell>
                      <TableCell>{order.assigned_to ? getLivreurName(order.assigned_to) : '-'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {order.status === 'draft' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => validateOrder(order.id)}
                              data-testid={`validate-order-${order.id}`}
                            >
                              <Check className="h-4 w-4 mr-1" />
                              Valider
                            </Button>
                          )}
                          {order.status === 'validated' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openAssignDialog(order)}
                              data-testid={`assign-order-${order.id}`}
                            >
                              <UserPlus className="h-4 w-4 mr-1" />
                              Assigner
                            </Button>
                          )}
                          {order.status !== 'delivered' && order.status !== 'cancelled' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => cancelOrder(order.id)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              data-testid={`cancel-order-${order.id}`}
                            >
                              Annuler
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Assign Dialog */}
      <AlertDialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <AlertDialogContent data-testid="assign-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Assigner la commande à un livreur</AlertDialogTitle>
            <AlertDialogDescription>
              Sélectionnez un livreur pour la commande {selectedOrder?.po_number}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Select value={selectedLivreur} onValueChange={setSelectedLivreur}>
              <SelectTrigger data-testid="assign-livreur-select">
                <SelectValue placeholder="Sélectionnez un livreur" />
              </SelectTrigger>
              <SelectContent position="popper" sideOffset={5}>
                {livreurs.map((livreur) => (
                  <SelectItem key={livreur.id} value={livreur.id}>{livreur.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="assign-cancel-btn">Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={assignOrder} data-testid="assign-confirm-btn">
              Assigner
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Orders;
