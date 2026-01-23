import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../App';
import { apiClient } from '../../utils/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { FileText, Printer, TrendingUp } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const Reports = () => {
  const { token } = useContext(AuthContext);
  const [sessions, setSessions] = useState([]);
  const [clients, setClients] = useState([]);
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedClient, setSelectedClient] = useState('');
  const [sessionReport, setSessionReport] = useState(null);
  const [clientInvoice, setClientInvoice] = useState(null);
  const [profitabilityReport, setProfitabilityReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const api = apiClient(token);
      const [sessionsData, clientsData] = await Promise.all([
        api.get('/sessions?status=closed'),
        api.get('/clients')
      ]);
      setSessions(sessionsData);
      setClients(clientsData);
    } catch (error) {
      toast.error('Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const loadSessionReport = async () => {
    if (!selectedSession) {
      toast.error('Veuillez sélectionner une session');
      return;
    }

    try {
      const api = apiClient(token);
      const data = await api.get(`/reports/session/${selectedSession}`);
      setSessionReport(data);
      toast.success('Rapport chargé');
    } catch (error) {
      toast.error('Erreur lors du chargement du rapport');
    }
  };

  const loadClientInvoice = async () => {
    if (!selectedSession || !selectedClient) {
      toast.error('Veuillez sélectionner une session et un client');
      return;
    }

    try {
      const api = apiClient(token);
      const data = await api.get(`/reports/client/${selectedClient}/session/${selectedSession}`);
      setClientInvoice(data);
      toast.success('Facture chargée');
    } catch (error) {
      toast.error('Erreur lors du chargement de la facture');
    }
  };

  const loadProfitabilityReport = async () => {
    try {
      const api = apiClient(token);
      const data = await api.get(`/reports/profitability${selectedSession ? `?session_id=${selectedSession}` : ''}`);
      setProfitabilityReport(data);
      toast.success('Rapport de rentabilité chargé');
    } catch (error) {
      toast.error('Erreur lors du chargement');
    }
  };

  const printReport = () => {
    window.print();
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Chargement...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in" data-testid="reports-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Rapports</h1>
          <p className="text-slate-500 mt-1">Consultez vos rapports et factures</p>
        </div>
        <Button variant="outline" onClick={printReport} className="no-print" data-testid="print-btn">
          <Printer className="h-4 w-4 mr-2" />
          Imprimer
        </Button>
      </div>

      <Tabs defaultValue="session" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="session" data-testid="tab-session">Rapport Session</TabsTrigger>
          <TabsTrigger value="invoice" data-testid="tab-invoice">Facture Client</TabsTrigger>
          <TabsTrigger value="profitability" data-testid="tab-profitability">Rentabilité</TabsTrigger>
        </TabsList>

        {/* Session Report Tab */}
        <TabsContent value="session" className="space-y-4">
          <Card className="border-0 shadow-md no-print">
            <CardHeader>
              <CardTitle>Générer un rapport de session</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Session</Label>
                <Select value={selectedSession} onValueChange={setSelectedSession}>
                  <SelectTrigger data-testid="report-session-select">
                    <SelectValue placeholder="Sélectionnez une session clôturée" />
                  </SelectTrigger>
                  <SelectContent position="popper" sideOffset={5}>
                    {sessions.map((session) => (
                      <SelectItem key={session.id} value={session.id}>{session.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={loadSessionReport} data-testid="load-session-report-btn">
                <FileText className="h-4 w-4 mr-2" />
                Charger le rapport
              </Button>
            </CardContent>
          </Card>

          {sessionReport && (
            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle>Rapport: {sessionReport.session.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <Card>
                    <CardContent className="pt-6">
                      <p className="text-sm text-slate-600">Total Ventes</p>
                      <p className="text-2xl font-bold text-slate-900" data-testid="session-total-sales">
                        {sessionReport.total_sales.toLocaleString()} FCFA
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <p className="text-sm text-slate-600">Total Commandes</p>
                      <p className="text-2xl font-bold text-slate-900" data-testid="session-total-orders">
                        {sessionReport.total_orders}
                      </p>
                    </CardContent>
                  </Card>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-3">Statistiques Produits</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Produit</TableHead>
                        <TableHead>Quantité Vendue</TableHead>
                        <TableHead>Revenu Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sessionReport.product_statistics.map((stat, index) => (
                        <TableRow key={index}>
                          <TableCell>{stat.product_name}</TableCell>
                          <TableCell>{stat.quantity_sold}</TableCell>
                          <TableCell>{stat.total_revenue.toLocaleString()} FCFA</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Client Invoice Tab */}
        <TabsContent value="invoice" className="space-y-4">
          <Card className="border-0 shadow-md no-print">
            <CardHeader>
              <CardTitle>Générer une facture client</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Session</Label>
                <Select value={selectedSession} onValueChange={setSelectedSession}>
                  <SelectTrigger data-testid="invoice-session-select">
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
                <Label>Client</Label>
                <Select value={selectedClient} onValueChange={setSelectedClient}>
                  <SelectTrigger data-testid="invoice-client-select">
                    <SelectValue placeholder="Sélectionnez un client" />
                  </SelectTrigger>
                  <SelectContent position="popper" sideOffset={5}>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={loadClientInvoice} data-testid="load-invoice-btn">
                <FileText className="h-4 w-4 mr-2" />
                Charger la facture
              </Button>
            </CardContent>
          </Card>

          {clientInvoice && (
            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle>Facture - {clientInvoice.client.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="font-semibold">Client:</p>
                    <p>{clientInvoice.client.name}</p>
                    <p>{clientInvoice.client.address}</p>
                    <p>{clientInvoice.client.phone}</p>
                  </div>
                  <div>
                    <p className="font-semibold">Session:</p>
                    <p>{clientInvoice.session.name}</p>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-3">Détails Produits</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Produit</TableHead>
                        <TableHead>Qté</TableHead>
                        <TableHead>Prix Vente</TableHead>
                        <TableHead>Prix Achat</TableHead>
                        <TableHead>Profit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {clientInvoice.product_details.map((detail, index) => (
                        <TableRow key={index}>
                          <TableCell>{detail.product_name}</TableCell>
                          <TableCell>{detail.quantity}</TableCell>
                          <TableCell>{detail.total_sale.toLocaleString()} FCFA</TableCell>
                          <TableCell>{detail.total_cost.toLocaleString()} FCFA</TableCell>
                          <TableCell className={detail.profit > 0 ? 'text-green-600' : 'text-red-600'}>
                            {detail.profit.toLocaleString()} FCFA
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="text-right">
                  <p className="text-2xl font-bold" data-testid="invoice-total-amount">
                    Total: {clientInvoice.total_amount.toLocaleString()} FCFA
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Profitability Report Tab */}
        <TabsContent value="profitability" className="space-y-4">
          <Card className="border-0 shadow-md no-print">
            <CardHeader>
              <CardTitle>Rapport de rentabilité</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Session (optionnel)</Label>
                <Select value={selectedSession} onValueChange={setSelectedSession}>
                  <SelectTrigger data-testid="profit-session-select">
                    <SelectValue placeholder="Toutes les sessions" />
                  </SelectTrigger>
                  <SelectContent position="popper" sideOffset={5}>
                    <SelectItem value="">Toutes les sessions</SelectItem>
                    {sessions.map((session) => (
                      <SelectItem key={session.id} value={session.id}>{session.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={loadProfitabilityReport} data-testid="load-profitability-btn">
                <TrendingUp className="h-4 w-4 mr-2" />
                Charger le rapport
              </Button>
            </CardContent>
          </Card>

          {profitabilityReport && (
            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle>Analyse de rentabilité par client</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {profitabilityReport.clients.map((clientData, index) => (
                  <Card key={index} className="border">
                    <CardHeader>
                      <CardTitle className="text-lg">{clientData.client_name}</CardTitle>
                      <div className="grid grid-cols-3 gap-2 text-sm mt-2">
                        <div>
                          <p className="text-slate-600">Ventes</p>
                          <p className="font-bold">{clientData.total_sales.toLocaleString()} FCFA</p>
                        </div>
                        <div>
                          <p className="text-slate-600">Coûts</p>
                          <p className="font-bold">{clientData.total_cost.toLocaleString()} FCFA</p>
                        </div>
                        <div>
                          <p className="text-slate-600">Profit</p>
                          <p className={`font-bold ${clientData.total_profit > 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {clientData.total_profit.toLocaleString()} FCFA
                          </p>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Produit</TableHead>
                            <TableHead>Qté</TableHead>
                            <TableHead>P. Vente</TableHead>
                            <TableHead>P. Achat</TableHead>
                            <TableHead>Profit</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {clientData.products.map((product, idx) => (
                            <TableRow key={idx}>
                              <TableCell>{product.product_name}</TableCell>
                              <TableCell>{product.quantity}</TableCell>
                              <TableCell>{product.total_sale.toLocaleString()} FCFA</TableCell>
                              <TableCell>{product.total_cost.toLocaleString()} FCFA</TableCell>
                              <TableCell className={product.profit > 0 ? 'text-green-600' : 'text-red-600'}>
                                {product.profit.toLocaleString()} FCFA
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Reports;
