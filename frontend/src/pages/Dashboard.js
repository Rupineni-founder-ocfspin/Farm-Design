import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, LogOut, Sprout, FileText, Calendar, Users, Leaf } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Dashboard = () => {
  const navigate = useNavigate();
  const [designs, setDesigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newDesignName, setNewDesignName] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    loadDesigns();
  }, []);

  const loadDesigns = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/designs`, {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setDesigns(data);
      }
    } catch (error) {
      toast.error('Failed to load designs');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDesign = async () => {
    if (!newDesignName.trim()) {
      toast.error('Please enter a design name');
      return;
    }

    try {
      const response = await fetch(`${BACKEND_URL}/api/designs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: newDesignName,
          canvas_data: { plants: [], grid_size: 1, zoom: 1, pan: { x: 0, y: 0 } }
        })
      });

      if (response.ok) {
        const newDesign = await response.json();
        toast.success('Design created successfully');
        navigate(`/editor/${newDesign.design_id}`);
      } else {
        toast.error('Failed to create design');
      }
    } catch (error) {
      toast.error('Failed to create design');
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${BACKEND_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });
      navigate('/login');
    } catch (error) {
      navigate('/login');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2 rounded-lg">
              <Sprout className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Food Forest Planner</h1>
              <p className="text-xs text-slate-500">Zone 11B Design Tool</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              onClick={() => navigate('/clients')}
              className="gap-2"
              data-testid="clients-nav-button"
            >
              <Users className="w-4 h-4" />
              Clients
            </Button>
            <Button 
              variant="outline" 
              onClick={() => navigate('/plants-library')}
              className="gap-2"
              data-testid="plants-nav-button"
            >
              <Leaf className="w-4 h-4" />
              Plant Library
            </Button>
            <Button 
              variant="outline" 
              onClick={handleLogout}
              className="gap-2"
              data-testid="logout-button"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Your Designs</h2>
            <p className="text-slate-600 mt-1">Create and manage your farm layout designs</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700 gap-2" data-testid="new-design-button">
                <Plus className="w-4 h-4" />
                New Design
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Design</DialogTitle>
                <DialogDescription>
                  Start a new farm layout design. You can add plants and configure the canvas in the editor.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="design-name">Design Name</Label>
                  <Input
                    id="design-name"
                    placeholder="e.g., Krishna Farm - Main Field"
                    value={newDesignName}
                    onChange={(e) => setNewDesignName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleCreateDesign()}
                    data-testid="design-name-input"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button 
                  onClick={handleCreateDesign}
                  className="bg-emerald-600 hover:bg-emerald-700"
                  data-testid="create-design-submit"
                >
                  Create Design
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-emerald-600 border-t-transparent"></div>
          </div>
        ) : designs.length === 0 ? (
          <Card className="border-dashed border-2">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="w-16 h-16 text-slate-300 mb-4" />
              <h3 className="text-lg font-semibold text-slate-700 mb-2">No designs yet</h3>
              <p className="text-slate-500 mb-4">Create your first farm design to get started</p>
              <Button 
                onClick={() => setDialogOpen(true)} 
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                Create Your First Design
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {designs.map((design) => (
              <Card 
                key={design.design_id} 
                className="hover:shadow-lg transition-shadow cursor-pointer border-slate-200"
                onClick={() => navigate(`/editor/${design.design_id}`)}
                data-testid={`design-card-${design.design_id}`}
              >
                <CardHeader>
                  <CardTitle className="text-lg">{design.name}</CardTitle>
                  <CardDescription className="flex items-center gap-2 text-xs">
                    <Calendar className="w-3 h-3" />
                    Updated {formatDate(design.updated_at)}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">
                      {design.canvas_data?.plants?.length || 0} plants
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      design.status === 'draft' ? 'bg-amber-100 text-amber-700' :
                      design.status === 'active' ? 'bg-emerald-100 text-emerald-700' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {design.status}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;