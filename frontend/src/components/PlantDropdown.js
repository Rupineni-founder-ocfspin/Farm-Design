import { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Leaf, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const PlantDropdown = ({ onSelectPlant }) => {
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlantId, setSelectedPlantId] = useState('');

  useEffect(() => {
    loadPlants();
  }, []);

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

  const handleAdd = () => {
    const plant = plants.find(p => p.plant_id === selectedPlantId);
    if (plant && onSelectPlant) {
      onSelectPlant(plant);
      toast.success(`${plant.name} added to canvas`);
    }
  };

  const groupedPlants = plants.reduce((acc, plant) => {
    const type = plant.plant_type;
    if (!acc[type]) acc[type] = [];
    acc[type].push(plant);
    return acc;
  }, {});

  const typeLabels = {
    fruit_tree: 'Fruit Trees',
    support_tree: 'Support Trees',
    shrub: 'Shrubs',
    ground_cover: 'Ground Cover',
    climber: 'Climbers'
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-semibold text-slate-900">Add Plant from Library</Label>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => window.open('/plants-library', '_blank')}
          className="gap-1 text-xs h-7 px-2"
          data-testid="view-all-plants-link"
        >
          <ExternalLink className="w-3 h-3" />
          View All Plants
        </Button>
      </div>
      
      <Select value={selectedPlantId} onValueChange={setSelectedPlantId} disabled={loading}>
        <SelectTrigger className="w-full" data-testid="plant-dropdown">
          <SelectValue placeholder={loading ? "Loading plants..." : "Select a plant..."} />
        </SelectTrigger>
        <SelectContent className="max-h-80">
          {Object.entries(groupedPlants).map(([type, typePlants]) => (
            <div key={type}>
              <div className="px-2 py-1.5 text-xs font-semibold text-slate-500 bg-slate-50">
                {typeLabels[type] || type}
              </div>
              {typePlants.map((plant) => (
                <SelectItem key={plant.plant_id} value={plant.plant_id} data-testid={`plant-option-${plant.plant_id}`}>
                  <div className="flex items-center justify-between w-full">
                    <span>{plant.name}</span>
                    <span className="text-xs text-slate-500 ml-2">({plant.canopy_diameter}m)</span>
                  </div>
                </SelectItem>
              ))}
            </div>
          ))}
        </SelectContent>
      </Select>

      <Button
        onClick={handleAdd}
        disabled={!selectedPlantId}
        className="w-full bg-emerald-600 hover:bg-emerald-700"
        data-testid="add-selected-plant-button"
      >
        <Leaf className="w-4 h-4 mr-2" />
        Add to Canvas
      </Button>

      <p className="text-xs text-slate-500">
        💡 {plants.length} plants | Climbers/ground cover can overlap with trees/shrubs
      </p>
    </div>
  );
};

export default PlantDropdown;