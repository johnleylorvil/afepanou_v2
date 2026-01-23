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
import { Plus, Calendar as CalendarIcon, XCircle } from 'lucide-react';

const Sessions = () => {
  const { token } = useContext(AuthContext);
  const [sessions, setSessions] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    site_id: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const api = apiClient(token);
      const [sessionsData, sitesData] = await Promise.all([
        api.get('/sessions'),
        api.get('/sites')
      ]);
      setSessions(sessionsData);
      setSites(sitesData);
    } catch (error) {
      toast.error('Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const api = apiClient(token);
      await api.post('/sessions', formData);
      toast.success('Session créée avec succès');
      setDialogOpen(false);
      resetForm();
      loadData();
    } catch (error) {
      toast.error(error.message || 'Erreur lors de la création');
    }
  };

  const closeSession = async (sessionId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir clôturer cette session ?')) return;
    
    try {
      const api = apiClient(token);
      await api.patch(`/sessions/${sessionId}/close`);
      toast.success('Session clôturée avec succès');
      loadData();
    } catch (error) {
      toast.error(error.message || 'Erreur lors de la clôture');
    }
  };

  const resetForm = () => {
    setFormData({ name: '', site_id: '' });
  };

  const handleDialogChange = (open) => {
    setDialogOpen(open);
    if (!open) resetForm();
  };

  const getSiteName = (siteId) => {
    const site = sites.find(s => s.id === siteId);
    return site ? site.name : '-';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Chargement...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in" data-testid="sessions-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Sessions</h1>
          <p className="text-slate-500 mt-1">Gérez vos sessions de vente</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800" data-testid="add-session-btn">
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle Session
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="session-dialog">
            <DialogHeader>
              <DialogTitle>Nouvelle session</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Nom de la session *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  placeholder="Session Janvier 2024"
                  data-testid="session-name-input"
                />
              </div>
              <div>
                <Label htmlFor="site_id">Site *</Label>
                <Select value={formData.site_id} onValueChange={(value) => setFormData({ ...formData, site_id: value })} required>
                  <SelectTrigger data-testid="session-site-select">
                    <SelectValue placeholder="Sélectionnez un site" />
                  </SelectTrigger>
                  <SelectContent position="popper" sideOffset={5}>
                    {sites.map((site) => (
                      <SelectItem key={site.id} value={site.id}>{site.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full" data-testid="session-submit-btn">
                Créer
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {sessions.length === 0 ? (
        <Card className="border-0 shadow-md">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CalendarIcon className="h-16 w-16 text-slate-300 mb-4" />
            <p className="text-slate-500 text-center">Aucune session enregistrée</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-0 shadow-md">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nom</TableHead>
                    <TableHead>Site</TableHead>
                    <TableHead>Date début</TableHead>
                    <TableHead>Date fin</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody data-testid="sessions-table">
                  {sessions.map((session) => (
                    <TableRow key={session.id} data-testid={`session-row-${session.id}`}>
                      <TableCell className="font-medium">{session.name}</TableCell>
                      <TableCell>{getSiteName(session.site_id)}</TableCell>
                      <TableCell>{formatDate(session.start_date)}</TableCell>
                      <TableCell>{session.end_date ? formatDate(session.end_date) : '-'}</TableCell>
                      <TableCell>
                        <Badge variant={session.status === 'active' ? 'default' : 'secondary'} data-testid={`session-status-${session.id}`}>
                          {session.status === 'active' ? 'Active' : 'Clôturée'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {session.status === 'active' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => closeSession(session.id)}
                            data-testid={`close-session-${session.id}`}
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Clôturer
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Sessions;
