import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Plus, MapPin, Phone, FileText, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const ClientsPage = () => {
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    contact_info: '',
    notes: ''
  });

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/clients`, {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setClients(data);
      }
    } catch (error) {
      toast.error('Failed to load clients');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClient = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${BACKEND_URL}/api/clients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        toast.success('Client created successfully');
        setShowDialog(false);
        setFormData({ name: '', location: '', contact_info: '', notes: '' });
        loadClients();
      } else {
        toast.error('Failed to create client');
      }
    } catch (error) {
      toast.error('Failed to create client');
    }
  };

  const handleDeleteClient = async (clientId, clientName) => {
    if (!window.confirm(`Delete client "${clientName}" and all associated data?`)) {
      return;
    }

    try {
      const response = await fetch(`${BACKEND_URL}/api/clients/${clientId}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (response.ok) {
        toast.success('Client deleted successfully');
        loadClients();
      } else {
        toast.error('Failed to delete client');
      }
    } catch (error) {
      toast.error('Failed to delete client');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/dashboard')}
              data-testid="back-button"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Clients</h1>
              <p className="text-xs text-slate-500">Manage your farm design clients</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Your Clients</h2>
            <p className="text-slate-600 mt-1">Manage client information and site boundaries</p>
          </div>
          <Dialog open={showDialog} onOpenChange={setShowDialog}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700 gap-2" data-testid="new-client-button">
                <Plus className="w-4 h-4" />
                New Client
              </Button>
            </DialogTrigger>
            <DialogContent>
              <form onSubmit={handleCreateClient}>
                <DialogHeader>
                  <DialogTitle>Create New Client</DialogTitle>
                  <DialogDescription>
                    Add a new client to manage their farm designs and site boundaries.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div>
                    <Label>Client Name *</Label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      placeholder="e.g., Krishna Farms"
                      required
                      data-testid="client-name-input"
                    />
                  </div>
                  <div>
                    <Label>Location *</Label>
                    <Input
                      value={formData.location}
                      onChange={(e) => setFormData({...formData, location: e.target.value})}
                      placeholder="e.g., Warangal, Telangana"
                      required
                      data-testid="client-location-input"
                    />
                  </div>
                  <div>
                    <Label>Contact Info</Label>
                    <Input
                      value={formData.contact_info}
                      onChange={(e) => setFormData({...formData, contact_info: e.target.value})}
                      placeholder="Phone / Email"
                      data-testid="client-contact-input"
                    />
                  </div>
                  <div>
                    <Label>Notes</Label>
                    <Textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({...formData, notes: e.target.value})}
                      placeholder="Additional notes about the client or project"
                      rows={3}
                      data-testid="client-notes-input"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
                  <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" data-testid="create-client-submit">
                    Create Client
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-emerald-600 border-t-transparent"></div>
          </div>
        ) : clients.length === 0 ? (
          <Card className="border-dashed border-2">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <MapPin className="w-16 h-16 text-slate-300 mb-4" />
              <h3 className="text-lg font-semibold text-slate-700 mb-2">No clients yet</h3>
              <p className="text-slate-500 mb-4">Create your first client to start managing farm designs</p>
              <Button onClick={() => setShowDialog(true)} className="bg-emerald-600 hover:bg-emerald-700">
                Create Your First Client
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clients.map((client) => (
              <Card 
                key={client.client_id} 
                className="hover:shadow-lg transition-shadow cursor-pointer border-slate-200"
                data-testid={`client-card-${client.client_id}`}
              >
                <CardHeader>
                  <CardTitle className="text-lg flex items-center justify-between">
                    <span>{client.name}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteClient(client.client_id, client.name);
                      }}
                      className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                      data-testid={`delete-client-${client.client_id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </CardTitle>
                  <CardDescription className="flex items-center gap-2 text-xs">
                    <MapPin className="w-3 h-3" />
                    {client.location}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {client.contact_info && (
                    <div className="flex items-center gap-2 text-sm text-slate-600 mb-2">
                      <Phone className="w-3 h-3" />
                      {client.contact_info}
                    </div>
                  )}
                  {client.notes && (
                    <div className="flex items-start gap-2 text-sm text-slate-600 mb-4">
                      <FileText className="w-3 h-3 mt-0.5" />
                      <p className="text-xs line-clamp-2">{client.notes}</p>
                    </div>
                  )}
                  <Button
                    onClick={() => navigate(`/boundary/${client.client_id}`)}
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                    data-testid={`manage-boundary-${client.client_id}`}
                  >
                    Manage Site Boundary
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default ClientsPage;