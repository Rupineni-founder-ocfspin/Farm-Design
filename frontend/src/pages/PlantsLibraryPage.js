import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Search, Download, Plus, Sprout, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const PlantsLibraryPage = () => {
  const navigate = useNavigate();
  const [plants, setPlants] = useState([]);
  const [filteredPlants, setFilteredPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedWater, setSelectedWater] = useState('all');
  const [selectedSun, setSelectedSun] = useState('all');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [uploadingCSV, setUploadingCSV] = useState(false);

  useEffect(() => {
    loadPlants();
  }, []);

  useEffect(() => {
    filterPlants();
  }, [plants, searchQuery, selectedType, selectedWater, selectedSun]);

  const loadPlants = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/plants`, {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setPlants(data);
      }
    } catch (error) {
      toast.error('Failed to load plants');
    } finally {
      setLoading(false);
    }
  };

  const filterPlants = () => {
    let filtered = plants;

    if (selectedType !== 'all') {
      filtered = filtered.filter(p => p.plant_type === selectedType);
    }

    if (selectedWater !== 'all') {
      filtered = filtered.filter(p => p.water_needs === selectedWater);
    }

    if (selectedSun !== 'all') {
      filtered = filtered.filter(p => p.sun_needs === selectedSun);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(query) ||
        p.scientific_name.toLowerCase().includes(query) ||
        (p.local_names.telugu && p.local_names.telugu.includes(query)) ||
        (p.local_names.hindi && p.local_names.hindi.includes(query))
      );
    }

    setFilteredPlants(filtered);
  };

  const exportToCSV = () => {
    const headers = ['Name', 'Scientific Name', 'Telugu', 'Hindi', 'Type', 'Canopy (m)', 'Spacing (m)', 'Water', 'Sun', 'Zones', 'Functions'];
    const rows = filteredPlants.map(p => [
      p.name,
      p.scientific_name,
      p.local_names.telugu || '',
      p.local_names.hindi || '',
      p.plant_type.replace('_', ' '),
      p.canopy_diameter,
      p.recommended_spacing,
      p.water_needs,
      p.sun_needs.replace('_', ' '),
      p.thriving_zones.join('; '),
      p.function_tags.join('; ')
    ]);

    const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plant-library.csv';
    a.click();
    toast.success('Plant library exported to CSV');
  };

  const handleDeletePlant = async (plantId, plantName) => {
    if (!window.confirm(`Are you sure you want to delete "${plantName}"?`)) {
      return;
    }

    try {
      const response = await fetch(`${BACKEND_URL}/api/plants/${plantId}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (response.ok) {
        toast.success('Plant deleted successfully');
        loadPlants();
      } else {
        const data = await response.json();
        toast.error(data.detail || 'Failed to delete plant');
      }
    } catch (error) {
      toast.error('Failed to delete plant');
    }
  };

  const handleCSVUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingCSV(true);
    const reader = new FileReader();
    
    reader.onload = async (event) => {
      try {
        const csv = event.target.result;
        const lines = csv.split('\n');
        const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
        
        let successCount = 0;
        let errorCount = 0;
        
        for (let i = 1; i < lines.length; i++) {
          if (!lines[i].trim()) continue;
          
          const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
          const plantData = {
            name: values[0] || '',
            scientific_name: values[1] || '',
            local_names: {
              telugu: values[2] || '',
              hindi: values[3] || ''
            },
            plant_type: values[4]?.replace(' ', '_').toLowerCase() || 'fruit_tree',
            canopy_diameter: parseFloat(values[5]) || 5,
            recommended_spacing: parseFloat(values[6]) || 6,
            water_needs: values[7]?.toLowerCase() || 'moderate',
            sun_needs: values[8]?.replace(' ', '_').toLowerCase() || 'full_sun',
            thriving_zones: values[9] ? values[9].split(';').map(z => z.trim()) : ['11b'],
            function_tags: values[10] ? values[10].split(';').map(t => t.trim()) : [],
            description: values[11] || '',
            custom_image: values[12] || ''
          };
          
          try {
            const response = await fetch(`${BACKEND_URL}/api/plants`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify(plantData)
            });
            
            if (response.ok) {
              successCount++;
            } else {
              errorCount++;
            }
          } catch (error) {
            errorCount++;
          }
        }
        
        toast.success(`Imported ${successCount} plants. ${errorCount} failed.`);
        loadPlants();
      } catch (error) {
        toast.error('Failed to parse CSV file');
      } finally {
        setUploadingCSV(false);
        e.target.value = '';
      }
    };
    
    reader.readAsText(file);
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
            <div className="flex items-center gap-3">
              <div className="bg-emerald-600 p-2 rounded-lg">
                <Sprout className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Plant Library</h1>
                <p className="text-xs text-slate-500">Compare and select plants for your design</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="file"
              accept=".csv"
              onChange={handleCSVUpload}
              className="hidden"
              id="csv-upload"
              disabled={uploadingCSV}
            />
            <Button 
              onClick={() => document.getElementById('csv-upload').click()}
              variant="outline" 
              size="sm" 
              className="gap-2"
              disabled={uploadingCSV}
              data-testid="upload-csv-button"
            >
              <Upload className="w-4 h-4" />
              {uploadingCSV ? 'Importing...' : 'Import CSV'}
            </Button>
            <Button onClick={exportToCSV} variant="outline" size="sm" className="gap-2" data-testid="export-csv-button">
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 gap-2" data-testid="add-custom-plant-header">
                  <Plus className="w-4 h-4" />
                  Add Custom Plant
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <AddCustomPlantForm onSuccess={() => { setShowAddDialog(false); loadPlants(); }} />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-6">
          <div className="flex gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search by name, scientific name, or local name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="plant-search-table"
              />
            </div>
            <Select value={selectedType} onValueChange={setSelectedType}>
              <SelectTrigger className="w-48" data-testid="filter-type">
                <SelectValue placeholder="Plant Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="fruit_tree">Fruit Trees</SelectItem>
                <SelectItem value="support_tree">Support Trees</SelectItem>
                <SelectItem value="shrub">Shrubs</SelectItem>
                <SelectItem value="ground_cover">Ground Cover</SelectItem>
                <SelectItem value="climber">Climbers</SelectItem>
              </SelectContent>
            </Select>
            <Select value={selectedWater} onValueChange={setSelectedWater}>
              <SelectTrigger className="w-40" data-testid="filter-water">
                <SelectValue placeholder="Water" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Water</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
            <Select value={selectedSun} onValueChange={setSelectedSun}>
              <SelectTrigger className="w-40" data-testid="filter-sun">
                <SelectValue placeholder="Sun" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sun</SelectItem>
                <SelectItem value="full_sun">Full Sun</SelectItem>
                <SelectItem value="partial_shade">Partial Shade</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="text-sm text-slate-600">Showing {filteredPlants.length} of {plants.length} plants</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-emerald-600 border-t-transparent"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="font-semibold">Name</TableHead>
                    <TableHead className="font-semibold">Scientific Name</TableHead>
                    <TableHead className="font-semibold">Local Names</TableHead>
                    <TableHead className="font-semibold">Type</TableHead>
                    <TableHead className="font-semibold text-right">Canopy (m)</TableHead>
                    <TableHead className="font-semibold text-right">Spacing (m)</TableHead>
                    <TableHead className="font-semibold">Water</TableHead>
                    <TableHead className="font-semibold">Sun</TableHead>
                    <TableHead className="font-semibold">Zones</TableHead>
                    <TableHead className="font-semibold">Functions</TableHead>
                    <TableHead className="font-semibold text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPlants.map((plant) => (
                    <TableRow key={plant.plant_id} className="hover:bg-slate-50" data-testid={`plant-row-${plant.plant_id}`}>
                      <TableCell className="font-medium">
                        {plant.name}
                        {plant.is_custom && <Badge variant="outline" className="ml-2 text-xs">Custom</Badge>}
                      </TableCell>
                      <TableCell className="text-sm italic text-slate-600">{plant.scientific_name}</TableCell>
                      <TableCell className="text-sm">
                        {plant.local_names.telugu && (
                          <div>Telugu: {plant.local_names.telugu}</div>
                        )}
                        {plant.local_names.hindi && (
                          <div>Hindi: {plant.local_names.hindi}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-xs">
                          {plant.plant_type.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">{plant.canopy_diameter}</TableCell>
                      <TableCell className="text-right">{plant.recommended_spacing}</TableCell>
                      <TableCell className="capitalize">{plant.water_needs}</TableCell>
                      <TableCell className="capitalize">{plant.sun_needs.replace('_', ' ')}</TableCell>
                      <TableCell className="text-sm">{plant.thriving_zones.join(', ')}</TableCell>
                      <TableCell className="text-xs">
                        <div className="flex flex-wrap gap-1">
                          {plant.function_tags.slice(0, 3).map((tag, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {tag.replace('_', ' ')}
                            </Badge>
                          ))}
                          {plant.function_tags.length > 3 && (
                            <Badge variant="outline" className="text-xs">+{plant.function_tags.length - 3}</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {plant.is_custom && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeletePlant(plant.plant_id, plant.name)}
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                            data-testid={`delete-plant-${plant.plant_id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                        {!plant.is_custom && (
                          <span className="text-xs text-slate-400">System</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

const AddCustomPlantForm = ({ onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    scientific_name: '',
    local_names: { telugu: '', hindi: '' },
    canopy_diameter: 5,
    recommended_spacing: 6,
    water_needs: 'moderate',
    sun_needs: 'full_sun',
    function_tags: [],
    thriving_zones: ['11b'],
    plant_type: 'fruit_tree',
    description: '',
    custom_image: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${BACKEND_URL}/api/plants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        toast.success('Custom plant added successfully');
        onSuccess();
      } else {
        const data = await response.json();
        toast.error(data.detail || 'Failed to add plant');
      }
    } catch (error) {
      toast.error('Failed to add plant');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>Add Custom Plant</DialogTitle>
        <DialogDescription>
          Add a plant to your personal library. It will be available for all your designs.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-4 py-4 max-h-96 overflow-y-auto">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Plant Name *</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              required
            />
          </div>
          <div>
            <Label>Scientific Name</Label>
            <Input
              value={formData.scientific_name}
              onChange={(e) => setFormData({...formData, scientific_name: e.target.value})}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Telugu Name</Label>
            <Input
              value={formData.local_names.telugu}
              onChange={(e) => setFormData({...formData, local_names: {...formData.local_names, telugu: e.target.value}})}
            />
          </div>
          <div>
            <Label>Hindi Name</Label>
            <Input
              value={formData.local_names.hindi}
              onChange={(e) => setFormData({...formData, local_names: {...formData.local_names, hindi: e.target.value}})}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Canopy Diameter (m) *</Label>
            <Input
              type="number"
              step="0.5"
              min="0.5"
              value={formData.canopy_diameter}
              onChange={(e) => setFormData({...formData, canopy_diameter: Number(e.target.value)})}
              required
            />
          </div>
          <div>
            <Label>Recommended Spacing (m) *</Label>
            <Input
              type="number"
              step="0.5"
              min="1"
              value={formData.recommended_spacing}
              onChange={(e) => setFormData({...formData, recommended_spacing: Number(e.target.value)})}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Water Needs *</Label>
            <Select value={formData.water_needs} onValueChange={(v) => setFormData({...formData, water_needs: v})}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Sun Requirements *</Label>
            <Select value={formData.sun_needs} onValueChange={(v) => setFormData({...formData, sun_needs: v})}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="full_sun">Full Sun</SelectItem>
                <SelectItem value="partial_shade">Partial Shade</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <Label>Plant Type *</Label>
          <Select value={formData.plant_type} onValueChange={(v) => setFormData({...formData, plant_type: v})}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fruit_tree">Fruit Tree</SelectItem>
              <SelectItem value="support_tree">Support Tree</SelectItem>
              <SelectItem value="shrub">Shrub</SelectItem>
              <SelectItem value="ground_cover">Ground Cover</SelectItem>
              <SelectItem value="climber">Climber</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Thriving Zones *</Label>
          <Input
            placeholder="e.g., 10b, 11a, 11b (comma-separated)"
            value={formData.thriving_zones.join(', ')}
            onChange={(e) => setFormData({...formData, thriving_zones: e.target.value.split(',').map(z => z.trim())})}
            required
          />
        </div>

        <div>
          <Label>Description</Label>
          <Input
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            placeholder="Brief description of the plant"
          />
        </div>

        <div>
          <Label>Custom Image URL (optional)</Label>
          <Input
            value={formData.custom_image}
            onChange={(e) => setFormData({...formData, custom_image: e.target.value})}
            placeholder="https://example.com/plant-image.jpg"
          />
          <p className="text-xs text-slate-500 mt-1">
            Enter an image URL to display custom plant image on canvas
          </p>
        </div>
      </div>
      <DialogFooter>
        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
          Add Plant
        </Button>
      </DialogFooter>
    </form>
  );
};

export default PlantsLibraryPage;