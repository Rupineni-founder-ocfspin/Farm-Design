import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, ZoomIn, ZoomOut, Grid3x3, Save, Ruler } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

// Sample plant for Phase 1 demo
const SAMPLE_PLANT = {
  id: 'sample-plant-1',
  name: 'Mango',
  canopy_diameter: 8, // meters
  x: 10, // grid position
  y: 10
};

const CanvasEditor = () => {
  const { designId } = useParams();
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const [design, setDesign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [gridSize, setGridSize] = useState(1); // meters per cell
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [plants, setPlants] = useState([]);
  const [selectedPlant, setSelectedPlant] = useState(null);

  useEffect(() => {
    loadDesign();
  }, [designId]);

  useEffect(() => {
    if (canvasRef.current && design) {
      drawCanvas();
    }
  }, [zoom, pan, plants, selectedPlant, gridSize]);

  const loadDesign = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/designs/${designId}`, {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setDesign(data);
        setPlants(data.canvas_data?.plants || []);
        setGridSize(data.canvas_data?.grid_size || 1);
        setZoom(data.canvas_data?.zoom || 1);
        setPan(data.canvas_data?.pan || { x: 0, y: 0 });
      } else {
        toast.error('Failed to load design');
        navigate('/dashboard');
      }
    } catch (error) {
      toast.error('Failed to load design');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const saveDesign = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/designs/${designId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          canvas_data: {
            plants,
            grid_size: gridSize,
            zoom,
            pan
          }
        })
      });
      if (response.ok) {
        toast.success('Design saved successfully');
      } else {
        toast.error('Failed to save design');
      }
    } catch (error) {
      toast.error('Failed to save design');
    }
  };

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    ctx.save();

    // Apply pan and zoom
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    // Draw grid
    const cellSize = 40; // pixels per grid cell (1m x 1m by default)
    const gridCols = Math.ceil(width / (cellSize * zoom)) + 2;
    const gridRows = Math.ceil(height / (cellSize * zoom)) + 2;
    const startCol = Math.floor(-pan.x / (cellSize * zoom));
    const startRow = Math.floor(-pan.y / (cellSize * zoom));

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1 / zoom;

    // Vertical lines
    for (let i = 0; i < gridCols; i++) {
      const x = (startCol + i) * cellSize;
      ctx.beginPath();
      ctx.moveTo(x, startRow * cellSize);
      ctx.lineTo(x, (startRow + gridRows) * cellSize);
      ctx.stroke();
    }

    // Horizontal lines
    for (let i = 0; i < gridRows; i++) {
      const y = (startRow + i) * cellSize;
      ctx.beginPath();
      ctx.moveTo(startCol * cellSize, y);
      ctx.lineTo((startCol + gridCols) * cellSize, y);
      ctx.stroke();
    }

    // Draw plants
    plants.forEach((plant) => {
      const x = plant.x * cellSize;
      const y = plant.y * cellSize;
      const radius = (plant.canopy_diameter / 2) * (cellSize / gridSize);

      // Draw planting cell (square)
      ctx.strokeStyle = selectedPlant?.id === plant.id ? '#10b981' : '#94a3b8';
      ctx.lineWidth = 2 / zoom;
      ctx.strokeRect(x - cellSize/2, y - cellSize/2, cellSize, cellSize);

      // Draw canopy (circle)
      ctx.fillStyle = selectedPlant?.id === plant.id ? 'rgba(16, 185, 129, 0.3)' : 'rgba(16, 185, 129, 0.2)';
      ctx.strokeStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();

      // Draw center point
      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.arc(x, y, 3 / zoom, 0, 2 * Math.PI);
      ctx.fill();

      // Draw label
      ctx.fillStyle = '#0f172a';
      ctx.font = `${12 / zoom}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(plant.name, x, y - radius - 8 / zoom);
      ctx.fillText(`${plant.canopy_diameter}m`, x, y + radius + 12 / zoom);
    });

    // Draw distance line if two plants selected
    if (selectedPlant && plants.length > 1) {
      const otherPlant = plants.find(p => p.id !== selectedPlant.id);
      if (otherPlant) {
        const x1 = selectedPlant.x * cellSize;
        const y1 = selectedPlant.y * cellSize;
        const x2 = otherPlant.x * cellSize;
        const y2 = otherPlant.y * cellSize;
        const distance = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2)) * gridSize / cellSize;

        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2 / zoom;
        ctx.setLineDash([5 / zoom, 5 / zoom]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Draw distance label
        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;
        ctx.fillStyle = '#3b82f6';
        ctx.font = `bold ${14 / zoom}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(`${distance.toFixed(1)}m`, midX, midY - 10 / zoom);
      }
    }

    ctx.restore();
  };

  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - pan.x) / zoom;
    const y = (e.clientY - rect.top - pan.y) / zoom;

    // Check if clicked on a plant
    const cellSize = 40;
    const clickedPlant = plants.find((plant) => {
      const px = plant.x * cellSize;
      const py = plant.y * cellSize;
      const radius = (plant.canopy_diameter / 2) * (cellSize / gridSize);
      const distance = Math.sqrt(Math.pow(x - px, 2) + Math.pow(y - py, 2));
      return distance <= radius;
    });

    if (clickedPlant) {
      setSelectedPlant(clickedPlant);
    } else {
      setSelectedPlant(null);
    }
  };

  const handleMouseDown = (e) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.2, 3));
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 0.2, 0.5));
  };

  const addSamplePlant = () => {
    const newPlant = {
      ...SAMPLE_PLANT,
      id: `plant-${Date.now()}`,
      x: 10 + plants.length * 3,
      y: 10 + plants.length * 3
    };
    setPlants([...plants, newPlant]);
    toast.success('Plant added to canvas');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-emerald-600 border-t-transparent"></div>
          <p className="mt-4 text-slate-600">Loading design...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/dashboard')}
              data-testid="back-button"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-lg font-bold text-slate-900">{design?.name}</h1>
              <p className="text-xs text-slate-500">Phase 1: Interactive Canvas</p>
            </div>
          </div>
          <Button
            onClick={saveDesign}
            className="bg-emerald-600 hover:bg-emerald-700 gap-2"
            data-testid="save-button"
          >
            <Save className="w-4 h-4" />
            Save Design
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-80 bg-white border-r border-slate-200 overflow-y-auto">
          <div className="p-6 space-y-6">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 mb-4">Canvas Controls</h2>
              <div className="space-y-3">
                <div>
                  <Label className="text-xs text-slate-600">Grid Size (meters)</Label>
                  <Input
                    type="number"
                    min="0.5"
                    max="5"
                    step="0.5"
                    value={gridSize}
                    onChange={(e) => setGridSize(Number(e.target.value))}
                    className="mt-1"
                    data-testid="grid-size-input"
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleZoomOut} variant="outline" size="sm" className="flex-1" data-testid="zoom-out-button">
                    <ZoomOut className="w-4 h-4 mr-1" />
                    Zoom Out
                  </Button>
                  <Button onClick={handleZoomIn} variant="outline" size="sm" className="flex-1" data-testid="zoom-in-button">
                    <ZoomIn className="w-4 h-4 mr-1" />
                    Zoom In
                  </Button>
                </div>
                <div className="text-xs text-slate-500 flex items-center justify-between">
                  <span>Zoom: {(zoom * 100).toFixed(0)}%</span>
                  <span className="flex items-center gap-1">
                    <Grid3x3 className="w-3 h-3" />
                    {gridSize}m grid
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t pt-6">
              <h2 className="text-sm font-semibold text-slate-900 mb-4">Quick Actions</h2>
              <Button
                onClick={addSamplePlant}
                className="w-full bg-emerald-600 hover:bg-emerald-700"
                data-testid="add-sample-plant-button"
              >
                Add Sample Plant (Mango)
              </Button>
              <p className="text-xs text-slate-500 mt-2">
                Phase 1 Demo: Click to add sample plants. Full plant library coming in Phase 2.
              </p>
            </div>

            {selectedPlant && (
              <div className="border-t pt-6">
                <h2 className="text-sm font-semibold text-slate-900 mb-4">Selected Plant</h2>
                <Card className="p-4">
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-slate-600">Name:</span>
                      <span className="ml-2 font-medium">{selectedPlant.name}</span>
                    </div>
                    <div>
                      <span className="text-slate-600">Canopy:</span>
                      <span className="ml-2 font-medium">{selectedPlant.canopy_diameter}m</span>
                    </div>
                    <div>
                      <span className="text-slate-600">Position:</span>
                      <span className="ml-2 font-medium">({selectedPlant.x}, {selectedPlant.y})</span>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            <div className="border-t pt-6">
              <div className="flex items-center gap-2 text-xs text-slate-600 mb-2">
                <Ruler className="w-3 h-3" />
                <span className="font-semibold">Scale Indicator</span>
              </div>
              <div className="bg-slate-100 p-3 rounded-lg">
                <div className="flex items-center justify-between text-xs">
                  <span>1 cell = {gridSize}m × {gridSize}m</span>
                </div>
                <div className="mt-2 h-1 bg-slate-300 rounded relative">
                  <div className="absolute inset-0 bg-emerald-600 rounded" style={{ width: '50%' }}></div>
                </div>
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>0m</span>
                  <span>{gridSize * 5}m</span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Canvas Area */}
        <main className="flex-1 p-6">
          <Card className="h-full shadow-lg">
            <canvas
              ref={canvasRef}
              width={1400}
              height={800}
              onClick={handleCanvasClick}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              className="w-full h-full cursor-move"
              data-testid="design-canvas"
            />
          </Card>
        </main>
      </div>
    </div>
  );
};

export default CanvasEditor;