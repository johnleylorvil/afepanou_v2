import React, { useState, useEffect, useContext, useRef } from 'react';
import { AuthContext, API } from '../../App';
import { apiClient } from '../../utils/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Edit, Trash2, Image as ImageIcon, Upload, Eye, EyeOff, FileText, X } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';

const MediaContent = () => {
  const { token } = useContext(AuthContext);
  const [mediaContent, setMediaContent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingContent, setEditingContent] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [newTag, setNewTag] = useState('');
  const fileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    image_url: '',
    product_tags: [],
    display_order: 0,
    active: true
  });

  useEffect(() => {
    loadMediaContent();
  }, []);

  const loadMediaContent = async () => {
    try {
      const api = apiClient(token);
      const data = await api.get('/media-content');
      setMediaContent(data);
    } catch (error) {
      toast.error('Erreur lors du chargement du contenu média');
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

  const uploadImage = async (contentId) => {
    if (!imageFile) return null;

    const formDataUpload = new FormData();
    formDataUpload.append('file', imageFile);

    try {
      const response = await fetch(`${API}/media-content/${contentId}/upload-image`, {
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

  const addTag = () => {
    if (newTag.trim() && !formData.product_tags.includes(newTag.trim())) {
      setFormData({ ...formData, product_tags: [...formData.product_tags, newTag.trim()] });
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove) => {
    setFormData({ 
      ...formData, 
      product_tags: formData.product_tags.filter(tag => tag !== tagToRemove) 
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const api = apiClient(token);
      const data = {
        ...formData,
        display_order: parseInt(formData.display_order) || 0
      };
      
      let contentId;
      if (editingContent) {
        await api.put(`/media-content/${editingContent.id}`, data);
        contentId = editingContent.id;
        toast.success('Contenu modifié avec succès');
      } else {
        const result = await api.post('/media-content', data);
        contentId = result.id;
        toast.success('Contenu créé avec succès');
      }

      if (imageFile) {
        await uploadImage(contentId);
      }

      setDialogOpen(false);
      resetForm();
      loadMediaContent();
    } catch (error) {
      toast.error('Erreur lors de l\'enregistrement');
    }
  };

  const handleEdit = (content) => {
    setEditingContent(content);
    setFormData({
      title: content.title,
      description: content.description || '',
      image_url: content.image_url || '',
      product_tags: content.product_tags || [],
      display_order: content.display_order || 0,
      active: content.active !== false
    });
    if (content.image_url && !content.image_url.startsWith('http')) {
      setImagePreview(`${API.replace('/api', '')}${content.image_url}`);
    } else if (content.image_url) {
      setImagePreview(content.image_url);
    }
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce contenu ?')) return;
    
    try {
      const api = apiClient(token);
      await api.delete(`/media-content/${id}`);
      toast.success('Contenu supprimé avec succès');
      loadMediaContent();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({ title: '', description: '', image_url: '', product_tags: [], display_order: 0, active: true });
    setEditingContent(null);
    setImageFile(null);
    setImagePreview(null);
    setNewTag('');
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
    <div className="space-y-6 animate-fade-in" data-testid="media-content-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Contenu Média</h1>
          <p className="text-slate-500 mt-1">Gérez les sections de contenu de la page d'accueil (ex: Artisanat Haïtien)</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800" data-testid="add-media-content-btn">
              <Plus className="h-4 w-4 mr-2" />
              Nouveau Contenu
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" data-testid="media-content-dialog">
            <DialogHeader>
              <DialogTitle>{editingContent ? 'Modifier le contenu' : 'Nouveau contenu'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Image Upload */}
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-4">
                <Label className="text-base font-semibold">Image</Label>
                <div className="mt-3 flex flex-col items-center gap-3">
                  {imagePreview ? (
                    <div className="relative w-full">
                      <img src={imagePreview} alt="Preview" className="w-full h-48 object-cover rounded-lg" />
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
                    <div className="w-full h-48 bg-slate-100 rounded-lg flex items-center justify-center">
                      <ImageIcon className="w-12 h-12 text-slate-400" />
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="media-image-upload"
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
                  placeholder="Ex: Artisanat Haïtien Authentique"
                  required
                  data-testid="media-content-title-input"
                />
              </div>
              <div>
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Description du contenu..."
                  rows={4}
                  required
                  data-testid="media-content-description-input"
                />
              </div>

              {/* Product Tags */}
              <div>
                <Label>Tags de produits (pour lier des produits)</Label>
                <div className="flex gap-2 mt-2">
                  <Input
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="Ex: panier, artisanat"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                    data-testid="media-content-tag-input"
                  />
                  <Button type="button" variant="outline" onClick={addTag}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {formData.product_tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formData.product_tags.map((tag, index) => (
                      <Badge key={index} variant="secondary" className="flex items-center gap-1">
                        {tag}
                        <button type="button" onClick={() => removeTag(tag)} className="ml-1 hover:text-red-600">
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="display_order">Ordre d'affichage</Label>
                  <Input
                    id="display_order"
                    type="number"
                    value={formData.display_order}
                    onChange={(e) => setFormData({ ...formData, display_order: e.target.value })}
                    data-testid="media-content-order-input"
                  />
                </div>
                <div className="flex items-center space-x-2 pt-6">
                  <Switch
                    id="active"
                    checked={formData.active}
                    onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
                    data-testid="media-content-active-toggle"
                  />
                  <Label htmlFor="active">Actif</Label>
                </div>
              </div>
              <Button type="submit" className="w-full" data-testid="media-content-submit-btn">
                {editingContent ? 'Modifier' : 'Créer'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {mediaContent.length === 0 ? (
        <Card className="border-0 shadow-md">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-16 w-16 text-slate-300 mb-4" />
            <p className="text-slate-500 text-center">Aucun contenu média créé</p>
            <p className="text-slate-400 text-sm text-center mt-1">
              Créez des sections de contenu pour votre page d'accueil
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {mediaContent.map((content) => (
            <Card key={content.id} className="border-0 shadow-md overflow-hidden" data-testid={`media-content-card-${content.id}`}>
              <div className="flex">
                <div className="w-40 h-40 flex-shrink-0 bg-slate-100">
                  {content.image_url ? (
                    <img 
                      src={content.image_url.startsWith('http') ? content.image_url : `${API.replace('/api', '')}${content.image_url}`}
                      alt={content.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-12 h-12 text-slate-400" />
                    </div>
                  )}
                </div>
                <CardContent className="flex-1 p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-slate-900 truncate">{content.title}</h3>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${content.active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                          {content.active ? 'Actif' : 'Inactif'}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 line-clamp-2 mt-1">{content.description}</p>
                      {content.product_tags && content.product_tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {content.product_tags.slice(0, 3).map((tag, index) => (
                            <Badge key={index} variant="outline" className="text-xs">{tag}</Badge>
                          ))}
                          {content.product_tags.length > 3 && (
                            <Badge variant="outline" className="text-xs">+{content.product_tags.length - 3}</Badge>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-1 ml-2">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(content)} data-testid={`edit-media-content-${content.id}`}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(content.id)} className="text-red-600 hover:text-red-700 hover:bg-red-50" data-testid={`delete-media-content-${content.id}`}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default MediaContent;
