import React, { useState, useEffect, useContext, useRef } from 'react';
import { AuthContext, API } from '../../App';
import { apiClient } from '../../utils/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Plus, Edit, Trash2, Image as ImageIcon, Upload, Eye, EyeOff } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';

const Banners = () => {
  const { token } = useContext(AuthContext);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    image_url: '',
    link_url: '',
    display_order: 0,
    active: true
  });

  useEffect(() => {
    loadBanners();
  }, []);

  const loadBanners = async () => {
    try {
      const api = apiClient(token);
      const data = await api.get('/banners');
      setBanners(data);
    } catch (error) {
      toast.error('Erreur lors du chargement des bannières');
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image trop grande (max 5MB)');
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const uploadImage = async (bannerId) => {
    if (!imageFile) return null;

    const formDataUpload = new FormData();
    formDataUpload.append('file', imageFile);

    try {
      const response = await fetch(`${API}/banners/${bannerId}/upload-image`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formDataUpload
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const api = apiClient(token);
      const data = {
        ...formData,
        display_order: parseInt(formData.display_order) || 0,
        image_url: formData.image_url || 'placeholder'
      };
      
      let bannerId;
      if (editingBanner) {
        await api.put(`/banners/${editingBanner.id}`, data);
        bannerId = editingBanner.id;
        toast.success('Bannière modifiée avec succès');
      } else {
        const result = await api.post('/banners', data);
        bannerId = result.id;
        toast.success('Bannière créée avec succès');
      }

      if (imageFile) {
        await uploadImage(bannerId);
      }

      setDialogOpen(false);
      resetForm();
      loadBanners();
    } catch (error) {
      toast.error('Erreur lors de l\'enregistrement');
    }
  };

  const handleEdit = (banner) => {
    setEditingBanner(banner);
    setFormData({
      title: banner.title,
      description: banner.description || '',
      image_url: banner.image_url || '',
      link_url: banner.link_url || '',
      display_order: banner.display_order || 0,
      active: banner.active !== false
    });
    if (banner.image_url && !banner.image_url.startsWith('http')) {
      setImagePreview(`${API.replace('/api', '')}${banner.image_url}`);
    } else if (banner.image_url) {
      setImagePreview(banner.image_url);
    }
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette bannière ?')) return;
    
    try {
      const api = apiClient(token);
      await api.delete(`/banners/${id}`);
      toast.success('Bannière supprimée avec succès');
      loadBanners();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({ title: '', description: '', image_url: '', link_url: '', display_order: 0, active: true });
    setEditingBanner(null);
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDialogChange = (open) => {
    setDialogOpen(open);
    if (!open) resetForm();
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Chargement...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in" data-testid="banners-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Bannières</h1>
          <p className="text-slate-500 mt-1">Gérez les bannières de la page d'accueil</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800" data-testid="add-banner-btn">
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle Bannière
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" data-testid="banner-dialog">
            <DialogHeader>
              <DialogTitle>{editingBanner ? 'Modifier la bannière' : 'Nouvelle bannière'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Image Upload */}
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-4">
                <Label className="text-base font-semibold">Image de la bannière</Label>
                <div className="mt-3 flex flex-col items-center gap-3">
                  {imagePreview ? (
                    <div className="relative w-full">
                      <img src={imagePreview} alt="Preview" className="w-full h-40 object-cover rounded-lg" />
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
                    <div className="w-full h-40 bg-slate-100 rounded-lg flex items-center justify-center">
                      <ImageIcon className="w-12 h-12 text-slate-400" />
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="banner-image-upload"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    {imagePreview ? 'Changer l\'image' : 'Télécharger une image'}
                  </Button>
                </div>
              </div>

              <div>
                <Label htmlFor="title">Titre *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ex: Bienvenue sur Afèpanou"
                  required
                  data-testid="banner-title-input"
                />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Description de la bannière..."
                  data-testid="banner-description-input"
                />
              </div>
              <div>
                <Label htmlFor="image_url">URL de l'image (optionnel si upload)</Label>
                <Input
                  id="image_url"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  placeholder="https://..."
                  data-testid="banner-image-url-input"
                />
              </div>
              <div>
                <Label htmlFor="link_url">Lien (optionnel)</Label>
                <Input
                  id="link_url"
                  value={formData.link_url}
                  onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
                  placeholder="/shop/catalog"
                  data-testid="banner-link-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="display_order">Ordre d'affichage</Label>
                  <Input
                    id="display_order"
                    type="number"
                    value={formData.display_order}
                    onChange={(e) => setFormData({ ...formData, display_order: e.target.value })}
                    data-testid="banner-order-input"
                  />
                </div>
                <div className="flex items-center space-x-2 pt-6">
                  <Switch
                    id="active"
                    checked={formData.active}
                    onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
                    data-testid="banner-active-toggle"
                  />
                  <Label htmlFor="active">Active</Label>
                </div>
              </div>
              <Button type="submit" className="w-full" data-testid="banner-submit-btn">
                {editingBanner ? 'Modifier' : 'Créer'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {banners.length === 0 ? (
        <Card className="border-0 shadow-md">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <ImageIcon className="h-16 w-16 text-slate-300 mb-4" />
            <p className="text-slate-500 text-center">Aucune bannière créée</p>
            <p className="text-slate-400 text-sm text-center mt-1">
              Créez des bannières pour votre page d'accueil
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {banners.map((banner) => (
            <Card key={banner.id} className="border-0 shadow-md overflow-hidden" data-testid={`banner-card-${banner.id}`}>
              <div className="relative h-40 bg-slate-100">
                {banner.image_url ? (
                  <img 
                    src={banner.image_url.startsWith('http') ? banner.image_url : `${API.replace('/api', '')}${banner.image_url}`}
                    alt={banner.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="w-12 h-12 text-slate-400" />
                  </div>
                )}
                <div className={`absolute top-2 right-2 px-2 py-1 rounded text-xs font-medium ${banner.active ? 'bg-green-500 text-white' : 'bg-slate-500 text-white'}`}>
                  {banner.active ? <Eye className="h-3 w-3 inline mr-1" /> : <EyeOff className="h-3 w-3 inline mr-1" />}
                  {banner.active ? 'Active' : 'Inactive'}
                </div>
              </div>
              <CardContent className="p-4">
                <h3 className="font-semibold text-slate-900 truncate">{banner.title}</h3>
                <p className="text-sm text-slate-500 truncate mt-1">{banner.description || 'Pas de description'}</p>
                <div className="flex items-center justify-between mt-4">
                  <span className="text-xs text-slate-400">Ordre: {banner.display_order}</span>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" onClick={() => handleEdit(banner)} data-testid={`edit-banner-${banner.id}`}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(banner.id)} className="text-red-600 hover:text-red-700 hover:bg-red-50" data-testid={`delete-banner-${banner.id}`}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default Banners;
