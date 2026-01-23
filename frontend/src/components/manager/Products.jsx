import React, { useState, useEffect, useContext, useRef } from 'react';
import { AuthContext, API } from '../../App';
import { apiClient } from '../../utils/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Plus, Edit, Trash2, Package as PackageIcon, AlertTriangle, Upload, Image as ImageIcon } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';

const Products = () => {
  const { token } = useContext(AuthContext);
  const [products, setProducts] = useState([]);
  const [sites, setSites] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    sale_price: '',
    low_stock_threshold: '10',
    site_id: '',
    category_id: '',
    initial_quantity: '0',
    suppliers: [],
    visible_on_shop: true
  });
  
  const [supplierData, setSupplierData] = useState({
    supplier_id: '',
    purchase_price: '',
    lead_time_days: '',
    min_quantity: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const api = apiClient(token);
      const [productsData, sitesData, suppliersData, categoriesData] = await Promise.all([
        api.get('/products'),
        api.get('/sites'),
        api.get('/suppliers'),
        api.get('/categories')
      ]);
      setProducts(productsData);
      setSites(sitesData);
      setSuppliers(suppliersData);
      setCategories(categoriesData);
    } catch (error) {
      toast.error('Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast.error('Image trop grande (max 5MB)');
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const uploadImage = async (productId) => {
    if (!imageFile) return null;

    const formData = new FormData();
    formData.append('file', imageFile);

    try {
      const response = await fetch(`${API}/products/${productId}/upload-image`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        return data.image_url;
      }
    } catch (error) {
      console.error('Image upload error:', error);
    }
    return null;
  };

  const addSupplier = () => {
    if (!supplierData.supplier_id || !supplierData.purchase_price) {
      toast.error('Veuillez sélectionner un fournisseur et entrer un prix d\'achat');
      return;
    }
    const newSupplier = {
      supplier_id: supplierData.supplier_id,
      purchase_price: parseFloat(supplierData.purchase_price),
      lead_time_days: supplierData.lead_time_days ? parseInt(supplierData.lead_time_days) : null,
      min_quantity: supplierData.min_quantity ? parseInt(supplierData.min_quantity) : null
    };
    setFormData({ ...formData, suppliers: [...formData.suppliers, newSupplier] });
    setSupplierData({ supplier_id: '', purchase_price: '', lead_time_days: '', min_quantity: '' });
  };

  const removeSupplier = (index) => {
    const newSuppliers = formData.suppliers.filter((_, i) => i !== index);
    setFormData({ ...formData, suppliers: newSuppliers });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const api = apiClient(token);
      const data = {
        ...formData,
        sale_price: parseFloat(formData.sale_price),
        low_stock_threshold: parseInt(formData.low_stock_threshold),
        initial_quantity: parseInt(formData.initial_quantity)
      };
      
      let productId;
      if (editingProduct) {
        await api.put(`/products/${editingProduct.id}`, data);
        productId = editingProduct.id;
        toast.success('Produit modifié avec succès');
      } else {
        const result = await api.post('/products', data);
        productId = result.id;
        toast.success('Produit créé avec succès');
      }

      // Upload image if provided
      if (imageFile) {
        await uploadImage(productId);
      }

      setDialogOpen(false);
      resetForm();
      loadData();
    } catch (error) {
      toast.error('Erreur lors de l\'enregistrement');
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description || '',
      sale_price: product.sale_price.toString(),
      low_stock_threshold: product.low_stock_threshold.toString(),
      site_id: product.site_id,
      category_id: product.category_id || '',
      initial_quantity: product.quantity.toString(),
      suppliers: product.suppliers || [],
      visible_on_shop: product.visible_on_shop !== false
    });
    setImagePreview(product.image_url ? `${API.replace('/api', '')}${product.image_url}` : null);
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce produit ?')) return;
    
    try {
      const api = apiClient(token);
      await api.delete(`/products/${id}`);
      toast.success('Produit supprimé avec succès');
      loadData();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const updateQuantity = async (productId, newQuantity) => {
    try {
      const api = apiClient(token);
      await api.patch(`/products/${productId}/quantity?quantity=${newQuantity}`);
      toast.success('Quantité mise à jour');
      loadData();
    } catch (error) {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const resetForm = () => {
    setFormData({ 
      name: '', 
      description: '', 
      sale_price: '', 
      low_stock_threshold: '10', 
      site_id: '', 
      category_id: '',
      initial_quantity: '0', 
      suppliers: [],
      visible_on_shop: true 
    });
    setEditingProduct(null);
    setSupplierData({ supplier_id: '', purchase_price: '', lead_time_days: '', min_quantity: '' });
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDialogChange = (open) => {
    setDialogOpen(open);
    if (!open) resetForm();
  };

  const getSiteName = (siteId) => {
    const site = sites.find(s => s.id === siteId);
    return site ? site.name : '-';
  };

  const getSupplierName = (supplierId) => {
    const supplier = suppliers.find(s => s.id === supplierId);
    return supplier ? supplier.name : 'Unknown';
  };

  const getCategoryName = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    return category ? category.name : '-';
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Chargement...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in" data-testid="products-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Produits</h1>
          <p className="text-slate-500 mt-1">Gérez votre catalogue de produits</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800" data-testid="add-product-btn">
              <Plus className="h-4 w-4 mr-2" />
              Nouveau Produit
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="product-dialog">
            <DialogHeader>
              <DialogTitle>{editingProduct ? 'Modifier le produit' : 'Nouveau produit'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Image Upload Section */}
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-4">
                <Label className="text-base font-semibold">Image du produit</Label>
                <div className="mt-3 flex flex-col items-center gap-3">
                  {imagePreview ? (
                    <div className="relative">
                      <img src={imagePreview} alt="Preview" className="w-48 h-48 object-cover rounded-lg" />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={() => {
                          setImagePreview(null);
                          setImageFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="w-48 h-48 bg-slate-100 rounded-lg flex items-center justify-center">
                      <ImageIcon className="w-16 h-16 text-slate-400" />
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="image-upload"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    {imagePreview ? 'Changer l\'image' : 'Télécharger une image'}
                  </Button>
                  <p className="text-xs text-slate-500">JPG, PNG ou WEBP (max 5MB)</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label htmlFor="name">Nom du produit *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    data-testid="product-name-input"
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    data-testid="product-description-input"
                  />
                </div>
                <div>
                  <Label htmlFor="site_id">Site *</Label>
                  <Select value={formData.site_id} onValueChange={(value) => setFormData({ ...formData, site_id: value })} required>
                    <SelectTrigger data-testid="product-site-select">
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
                  <Label htmlFor="category_id">Catégorie</Label>
                  <Select value={formData.category_id || 'none'} onValueChange={(value) => setFormData({ ...formData, category_id: value === 'none' ? '' : value })}>
                    <SelectTrigger data-testid="product-category-select">
                      <SelectValue placeholder="Sélectionnez une catégorie" />
                    </SelectTrigger>
                    <SelectContent position="popper" sideOffset={5}>
                      <SelectItem value="none">Aucune catégorie</SelectItem>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="sale_price">Prix de vente (FCFA) *</Label>
                  <Input
                    id="sale_price"
                    type="number"
                    step="0.01"
                    value={formData.sale_price}
                    onChange={(e) => setFormData({ ...formData, sale_price: e.target.value })}
                    required
                    data-testid="product-sale-price-input"
                  />
                </div>
                <div>
                  <Label htmlFor="initial_quantity">Quantité initiale *</Label>
                  <Input
                    id="initial_quantity"
                    type="number"
                    value={formData.initial_quantity}
                    onChange={(e) => setFormData({ ...formData, initial_quantity: e.target.value })}
                    required
                    data-testid="product-quantity-input"
                  />
                </div>
                <div>
                  <Label htmlFor="low_stock_threshold">Seuil d'alerte stock *</Label>
                  <Input
                    id="low_stock_threshold"
                    type="number"
                    value={formData.low_stock_threshold}
                    onChange={(e) => setFormData({ ...formData, low_stock_threshold: e.target.value })}
                    required
                    data-testid="product-threshold-input"
                  />
                </div>
                <div className="col-span-2 flex items-center space-x-2">
                  <Switch
                    id="visible_on_shop"
                    checked={formData.visible_on_shop}
                    onCheckedChange={(checked) => setFormData({ ...formData, visible_on_shop: checked })}
                    data-testid="product-visible-toggle"
                  />
                  <Label htmlFor="visible_on_shop" className="cursor-pointer">
                    Visible sur le site e-commerce
                  </Label>
                </div>
              </div>

              <div className="border-t pt-4">
                <Label className="text-base font-semibold">Fournisseurs</Label>
                <div className="mt-3 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <Label htmlFor="supplier_id">Fournisseur</Label>
                      <Select value={supplierData.supplier_id} onValueChange={(value) => setSupplierData({ ...supplierData, supplier_id: value })}>
                        <SelectTrigger data-testid="product-supplier-select">
                          <SelectValue placeholder="Sélectionnez un fournisseur" />
                        </SelectTrigger>
                        <SelectContent position="popper" sideOffset={5}>
                          {suppliers.map((supplier) => (
                            <SelectItem key={supplier.id} value={supplier.id}>{supplier.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="purchase_price">Prix d'achat (FCFA)</Label>
                      <Input
                        id="purchase_price"
                        type="number"
                        step="0.01"
                        value={supplierData.purchase_price}
                        onChange={(e) => setSupplierData({ ...supplierData, purchase_price: e.target.value })}
                        data-testid="supplier-price-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="lead_time_days">Délai (jours)</Label>
                      <Input
                        id="lead_time_days"
                        type="number"
                        value={supplierData.lead_time_days}
                        onChange={(e) => setSupplierData({ ...supplierData, lead_time_days: e.target.value })}
                        data-testid="supplier-leadtime-input"
                      />
                    </div>
                    <div className="col-span-2">
                      <Button type="button" variant="outline" onClick={addSupplier} className="w-full" data-testid="add-supplier-to-product-btn">
                        <Plus className="h-4 w-4 mr-2" /> Ajouter fournisseur
                      </Button>
                    </div>
                  </div>
                  
                  {formData.suppliers.length > 0 && (
                    <div className="space-y-2">
                      {formData.suppliers.map((sup, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-slate-50 rounded" data-testid={`supplier-item-${index}`}>
                          <div className="text-sm">
                            <span className="font-medium">{getSupplierName(sup.supplier_id)}</span>
                            <span className="text-slate-500"> - {sup.purchase_price} FCFA</span>
                            {sup.lead_time_days && <span className="text-slate-500"> ({sup.lead_time_days}j)</span>}
                          </div>
                          <Button type="button" variant="ghost" size="sm" onClick={() => removeSupplier(index)} data-testid={`remove-supplier-${index}`}>
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <Button type="submit" className="w-full" data-testid="product-submit-btn">
                {editingProduct ? 'Modifier' : 'Créer'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {products.length === 0 ? (
        <Card className="border-0 shadow-md">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <PackageIcon className="h-16 w-16 text-slate-300 mb-4" />
            <p className="text-slate-500 text-center">Aucun produit enregistré</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-0 shadow-md">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Image</TableHead>
                    <TableHead>Nom</TableHead>
                    <TableHead>Catégorie</TableHead>
                    <TableHead>Site</TableHead>
                    <TableHead>Prix Vente</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>E-commerce</TableHead>
                    <TableHead>Fournisseurs</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody data-testid="products-table">
                  {products.map((product) => {
                    const isLowStock = product.quantity <= product.low_stock_threshold;
                    return (
                      <TableRow key={product.id} data-testid={`product-row-${product.id}`}>
                        <TableCell>
                          {product.image_url ? (
                            <img 
                              src={`${API.replace('/api', '')}${product.image_url}`} 
                              alt={product.name}
                              className="w-12 h-12 object-cover rounded"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-slate-100 rounded flex items-center justify-center">
                              <ImageIcon className="w-6 h-6 text-slate-400" />
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            {product.name}
                            {isLowStock && <AlertTriangle className="h-4 w-4 text-amber-500" />}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{getCategoryName(product.category_id)}</Badge>
                        </TableCell>
                        <TableCell>{getSiteName(product.site_id)}</TableCell>
                        <TableCell>{product.sale_price.toLocaleString()} FCFA</TableCell>
                        <TableCell>
                          <Badge variant={product.quantity === 0 ? 'destructive' : isLowStock ? 'secondary' : 'default'} data-testid={`product-quantity-${product.id}`}>
                            {product.quantity}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={product.visible_on_shop ? 'default' : 'secondary'}>
                            {product.visible_on_shop ? 'Visible' : 'Masqué'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{product.suppliers?.length || 0}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Input
                              type="number"
                              defaultValue={product.quantity}
                              onBlur={(e) => {
                                const newQty = parseInt(e.target.value);
                                if (newQty !== product.quantity) {
                                  updateQuantity(product.id, newQty);
                                }
                              }}
                              className="w-20 h-8 text-sm"
                              data-testid={`update-quantity-${product.id}`}
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(product)}
                              data-testid={`edit-product-${product.id}`}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(product.id)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              data-testid={`delete-product-${product.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Products;
