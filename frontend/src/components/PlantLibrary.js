import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Plus, Leaf, Droplets, Sun, MapPin, Info } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const PlantLibrary = ({ onSelectPlant }) => {
  const [plants, setPlants] = useState([]);
  const [filteredPlants, setFilteredPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedPlant, setSelectedPlant] = useState(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showInfoDialog, setShowInfoDialog] = useState(false);

  useEffect(() => {
    loadPlants();
  }, []);

  useEffect(() => {
    filterPlants();
  }, [plants, searchQuery, selectedType]);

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
      toast.error('Failed to load plant library');
    } finally {
      setLoading(false);
    }
  };

  const filterPlants = () => {
    let filtered = plants;

    // Filter by type
    if (selectedType !== 'all') {
      filtered = filtered.filter(p => p.plant_type === selectedType);
    }

    // Filter by search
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

  const handlePlantSelect = (plant) => {
    if (onSelectPlant) {
      onSelectPlant(plant);
      toast.success(`${plant.name} added to canvas`);
    }
  };

  const showPlantInfo = (plant) => {
    setSelectedPlant(plant);
    setShowInfoDialog(true);
  };

  const getWaterIcon = (waterNeeds) => {
    const colors = {
      low: 'text-amber-600',
      moderate: 'text-blue-600',
      high: 'text-blue-800'
    };
    return <Droplets className={`w-4 h-4 ${colors[waterNeeds] || 'text-slate-600'}`} />;
  };

  const getSunIcon = (sunNeeds) => {
    const colors = {
      full_sun: 'text-orange-500',
      partial_shade: 'text-amber-500'
    };
    return <Sun className={`w-4 h-4 ${colors[sunNeeds] || 'text-slate-600'}`} />;
  };

  const plantTypes = [
    { value: 'all', label: 'All Plants' },
    { value: 'fruit_tree', label: 'Fruit Trees' },
    { value: 'support_tree', label: 'Support Trees' },
    { value: 'shrub', label: 'Shrubs' },
    { value: 'ground_cover', label: 'Ground Cover' },
    { value: 'climber', label: 'Climbers' }
  ];

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 bg-white">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Leaf className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-slate-900">Plant Library</h2>
          </div>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="gap-2" data-testid="add-custom-plant-button">
                <Plus className="w-4 h-4" />
                Add Custom
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <AddCustomPlantForm onSuccess={() => { setShowAddDialog(false); loadPlants(); }} />
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search by name, scientific name, or local name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="plant-search-input"
          />
        </div>

        {/* Type Filter */}
        <Tabs value={selectedType} onValueChange={setSelectedType} className="w-full">
          <TabsList className="w-full grid grid-cols-6 h-auto">
            {plantTypes.map(type => (
              <TabsTrigger key={type.value} value={type.value} className="text-xs px-2 py-1.5">
                {type.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Plant Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-emerald-600 border-t-transparent"></div>
          </div>
        ) : filteredPlants.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <Leaf className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p>No plants found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {filteredPlants.map((plant) => (
              <Card 
                key={plant.plant_id} 
                className="hover:shadow-md transition-shadow cursor-pointer border-slate-200"
                data-testid={`plant-card-${plant.plant_id}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-sm font-semibold">{plant.name}</CardTitle>
                      <CardDescription className="text-xs italic">{plant.scientific_name}</CardDescription>
                      {plant.local_names.telugu && (
                        <p className="text-xs text-slate-600 mt-1">{plant.local_names.telugu}</p>
                      )}
                    </div>
                    {plant.is_custom && (
                      <Badge variant="outline" className="text-xs">Custom</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex items-center gap-4 text-xs text-slate-600 mb-3">
                    <div className="flex items-center gap-1" title="Canopy diameter">
                      <Leaf className="w-3 h-3" />
                      <span>{plant.canopy_diameter}m</span>
                    </div>
                    <div className="flex items-center gap-1" title="Water needs">
                      {getWaterIcon(plant.water_needs)}
                      <span className="capitalize">{plant.water_needs}</span>
                    </div>
                    <div className="flex items-center gap-1" title="Sun needs">
                      {getSunIcon(plant.sun_needs)}
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap gap-1 mb-3">
                    {plant.function_tags.slice(0, 3).map((tag, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xs">
                        {tag.replace('_', ' ')}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                      onClick={() => handlePlantSelect(plant)}
                      data-testid={`add-plant-${plant.plant_id}`}
                    >
                      Add to Canvas
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => showPlantInfo(plant)}
                      data-testid={`info-plant-${plant.plant_id}`}
                    >
                      <Info className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Plant Info Dialog */}
      <Dialog open={showInfoDialog} onOpenChange={setShowInfoDialog}>
        <DialogContent className="max-w-2xl">
          {selectedPlant && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl">{selectedPlant.name}</DialogTitle>
                <DialogDescription className="italic">{selectedPlant.scientific_name}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                {selectedPlant.local_names.telugu && (
                  <div>
                    <Label className="text-xs font-semibold">Local Names</Label>
                    <p className="text-sm">
                      Telugu: {selectedPlant.local_names.telugu}
                      {selectedPlant.local_names.hindi && ` | Hindi: ${selectedPlant.local_names.hindi}`}
                    </p>
                  </div>
                )}
                
                <div>
                  <Label className="text-xs font-semibold">Description</Label>
                  <p className="text-sm text-slate-600">{selectedPlant.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-semibold">Canopy Diameter</Label>
                    <p className="text-sm">{selectedPlant.canopy_diameter}m at maturity</p>
                  </div>
                  <div>
                    <Label className="text-xs font-semibold">Recommended Spacing</Label>
                    <p className="text-sm">{selectedPlant.recommended_spacing}m center-to-center</p>
                  </div>
                  <div>
                    <Label className="text-xs font-semibold">Water Needs</Label>
                    <p className="text-sm capitalize">{selectedPlant.water_needs}</p>
                  </div>
                  <div>
                    <Label className="text-xs font-semibold">Sun Requirements</Label>
                    <p className="text-sm">{selectedPlant.sun_needs.replace('_', ' ')}</p>
                  </div>
                </div>

                <div>
                  <Label className="text-xs font-semibold">Function Tags</Label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedPlant.function_tags.map((tag, idx) => (
                      <Badge key={idx} variant="secondary">
                        {tag.replace('_', ' ')}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <Label className="text-xs font-semibold flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    Thriving Zones
                  </Label>
                  <p className="text-sm">{selectedPlant.thriving_zones.join(', ')}</p>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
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
    description: ''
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
        toast.error('Failed to add plant');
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
              data-testid="custom-plant-name"
            />
          </div>
          <div>
            <Label>Scientific Name</Label>
            <Input
              value={formData.scientific_name}
              onChange={(e) => setFormData({...formData, scientific_name: e.target.value})}
              data-testid="custom-plant-scientific"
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
      </div>
      <DialogFooter>
        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" data-testid="submit-custom-plant">
          Add Plant
        </Button>
      </DialogFooter>
    </form>
  );
};

export default PlantLibrary;