import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, ZoomIn, ZoomOut, Grid3x3, Save, Ruler, Undo, Redo, Copy, Scissors, Clipboard, Download, FileText, Image as ImageIcon, Calculator } from 'lucide-react';
import { toast } from 'sonner';
import PlantDropdown from '@/components/PlantDropdown';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const CanvasEditor = () => {
  const { designId } = useParams();
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const [design, setDesign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [gridSize, setGridSize] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [plants, setPlants] = useState([]);
  const [selectedPlant, setSelectedPlant] = useState(null);
  const [isDraggingPlant, setIsDraggingPlant] = useState(false);
  const [draggedPlant, setDraggedPlant] = useState(null);
  const [showSpacingWarnings, setShowSpacingWarnings] = useState(true);
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [clipboard, setClipboard] = useState(null);
  const [plantImages, setPlantImages] = useState({});
  const [snapToPlant, setSnapToPlant] = useState(true);
  const [snapSuggestion, setSnapSuggestion] = useState(null);
  const [showReplicationDialog, setShowReplicationDialog] = useState(false);
  const [replicationData, setReplicationData] = useState(null);

  useEffect(() => {
    loadDesign();
  }, [designId]);

  useEffect(() => {
    if (canvasRef.current && design) {
      drawCanvas();
    }
  }, [zoom, pan, plants, selectedPlant, gridSize, plantImages]);

  useEffect(() => {
    // Preload custom images
    plants.forEach(plant => {
      if (plant.custom_image && !plantImages[plant.id]) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          setPlantImages(prev => ({ ...prev, [plant.id]: img }));
        };
        img.onerror = () => {
          console.error(`Failed to load image for ${plant.name}`);
        };
        img.src = plant.custom_image;
      }
    });
  }, [plants]);

  useEffect(() => {
    // Keyboard shortcuts
    const handleKeyDown = (e) => {
      // Undo: Ctrl/Cmd + Z
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }
      // Redo: Ctrl/Cmd + Shift + Z or Ctrl/Cmd + Y
      if (((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'z') || ((e.ctrlKey || e.metaKey) && e.key === 'y')) {
        e.preventDefault();
        handleRedo();
      }
      // Copy: Ctrl/Cmd + C
      if ((e.ctrlKey || e.metaKey) && e.key === 'c' && selectedPlant) {
        e.preventDefault();
        handleCopy();
      }
      // Cut: Ctrl/Cmd + X
      if ((e.ctrlKey || e.metaKey) && e.key === 'x' && selectedPlant) {
        e.preventDefault();
        handleCut();
      }
      // Paste: Ctrl/Cmd + V
      if ((e.ctrlKey || e.metaKey) && e.key === 'v' && clipboard) {
        e.preventDefault();
        handlePaste();
      }
      // Delete: Delete or Backspace
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedPlant) {
        e.preventDefault();
        handleDeletePlant();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedPlant, clipboard, historyIndex, history, plants]);

  const saveToHistory = (newPlants) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(JSON.parse(JSON.stringify(newPlants)));
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setPlants(JSON.parse(JSON.stringify(history[historyIndex - 1])));
      setSelectedPlant(null);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setPlants(JSON.parse(JSON.stringify(history[historyIndex + 1])));
      setSelectedPlant(null);
    }
  };

  const handleCopy = () => {
    if (selectedPlant) {
      setClipboard(JSON.parse(JSON.stringify(selectedPlant)));
      toast.success('Plant copied');
    }
  };

  const handleCut = () => {
    if (selectedPlant) {
      setClipboard(JSON.parse(JSON.stringify(selectedPlant)));
      const newPlants = plants.filter(p => p.id !== selectedPlant.id);
      setPlants(newPlants);
      saveToHistory(newPlants);
      setSelectedPlant(null);
      toast.success('Plant cut');
    }
  };

  const handlePaste = () => {
    if (clipboard) {
      const newPlant = {
        ...clipboard,
        id: `plant-${Date.now()}`,
        x: clipboard.x + 2,
        y: clipboard.y + 2
      };
      const newPlants = [...plants, newPlant];
      setPlants(newPlants);
      saveToHistory(newPlants);
      setSelectedPlant(newPlant);
      toast.success('Plant pasted');
    }
  };

  const loadDesign = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/designs/${designId}`, {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setDesign(data);
        const loadedPlants = data.canvas_data?.plants || [];
        setPlants(loadedPlants);
        setHistory([JSON.parse(JSON.stringify(loadedPlants))]);
        setHistoryIndex(0);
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

    ctx.clearRect(0, 0, width, height);
    ctx.save();

    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    const cellSize = 40;
    const gridCols = Math.ceil(width / (cellSize * zoom)) + 2;
    const gridRows = Math.ceil(height / (cellSize * zoom)) + 2;
    const startCol = Math.floor(-pan.x / (cellSize * zoom));
    const startRow = Math.floor(-pan.y / (cellSize * zoom));

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1 / zoom;

    for (let i = 0; i < gridCols; i++) {
      const x = (startCol + i) * cellSize;
      ctx.beginPath();
      ctx.moveTo(x, startRow * cellSize);
      ctx.lineTo(x, (startRow + gridRows) * cellSize);
      ctx.stroke();
    }

    for (let i = 0; i < gridRows; i++) {
      const y = (startRow + i) * cellSize;
      ctx.beginPath();
      ctx.moveTo(startCol * cellSize, y);
      ctx.lineTo((startCol + gridCols) * cellSize, y);
      ctx.stroke();
    }

    // Draw spacing circles and warnings (Phase 3)
    if (showSpacingWarnings) {
      plants.forEach((plant) => {
        const x = plant.x * cellSize;
        const y = plant.y * cellSize;
        const recommendedRadius = (plant.recommended_spacing || plant.canopy_diameter) / 2 * (cellSize / gridSize);
        
        // Draw recommended spacing circle (dashed)
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)';
        ctx.lineWidth = 1 / zoom;
        ctx.setLineDash([5 / zoom, 5 / zoom]);
        ctx.beginPath();
        ctx.arc(x, y, recommendedRadius, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
      });
    }

    // Draw plants
    plants.forEach((plant) => {
      const x = plant.x * cellSize;
      const y = plant.y * cellSize;
      const radius = (plant.canopy_diameter / 2) * (cellSize / gridSize);
      
      // Check for overlap warnings
      const hasOverlap = checkPlantOverlap(plant, plants);
      const isSelected = selectedPlant?.id === plant.id;

      if (plant.custom_image && plantImages[plant.id]) {
        // Draw custom image if available and loaded
        const img = plantImages[plant.id];
        const imgSize = radius * 2;
        
        // Draw selection highlight
        if (isSelected) {
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 3 / zoom;
          ctx.strokeRect(x - imgSize/2 - 5/zoom, y - imgSize/2 - 5/zoom, imgSize + 10/zoom, imgSize + 10/zoom);
        }
        
        // Draw image
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.clip();
        ctx.drawImage(img, x - imgSize/2, y - imgSize/2, imgSize, imgSize);
        ctx.restore();
        
        // Draw border around image
        ctx.strokeStyle = isSelected ? '#10b981' : (hasOverlap && showSpacingWarnings ? '#ef4444' : '#94a3b8');
        ctx.lineWidth = 2 / zoom;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.stroke();
        
        // Draw center point
        ctx.fillStyle = '#059669';
        ctx.beginPath();
        ctx.arc(x, y, 3 / zoom, 0, 2 * Math.PI);
        ctx.fill();
        
        // Draw label below image
        ctx.fillStyle = '#0f172a';
        ctx.font = `${12 / zoom}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(plant.name, x, y + radius + 15 / zoom);
        
        // Draw overlap warning icon
        if (hasOverlap && showSpacingWarnings) {
          ctx.fillStyle = '#ef4444';
          ctx.font = `bold ${14 / zoom}px Arial`;
          ctx.fillText('⚠', x + radius - 10 / zoom, y - radius + 10 / zoom);
        }
      } else {
        // Draw default circle/square representation
        drawDefaultPlantShape();
      }
      
      function drawDefaultPlantShape() {
        // Draw planting cell (square)
        ctx.strokeStyle = isSelected ? '#10b981' : (hasOverlap && showSpacingWarnings ? '#ef4444' : '#94a3b8');
        ctx.lineWidth = 2 / zoom;
        ctx.strokeRect(x - cellSize/2, y - cellSize/2, cellSize, cellSize);

        // Draw canopy (circle)
        ctx.fillStyle = isSelected ? 'rgba(16, 185, 129, 0.3)' : (hasOverlap && showSpacingWarnings ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)');
        ctx.strokeStyle = hasOverlap && showSpacingWarnings ? '#ef4444' : '#10b981';
        ctx.lineWidth = 2 / zoom;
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
        
        // Draw overlap warning icon
        if (hasOverlap && showSpacingWarnings) {
          ctx.fillStyle = '#ef4444';
          ctx.font = `bold ${14 / zoom}px Arial`;
          ctx.fillText('⚠', x + radius - 10 / zoom, y - radius + 10 / zoom);
        }
      }
    });

    // Draw distance lines between selected plant and all others (Phase 3)
    if (selectedPlant) {
      const x1 = selectedPlant.x * cellSize;
      const y1 = selectedPlant.y * cellSize;
      
      plants.forEach((otherPlant) => {
        if (otherPlant.id === selectedPlant.id) return;
        
        const x2 = otherPlant.x * cellSize;
        const y2 = otherPlant.y * cellSize;
        const distance = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2)) * gridSize / cellSize;
        const recommendedMin = ((selectedPlant.recommended_spacing || selectedPlant.canopy_diameter) + 
                               (otherPlant.recommended_spacing || otherPlant.canopy_diameter)) / 2;
        const isTooClose = distance < recommendedMin;

        ctx.strokeStyle = isTooClose ? '#ef4444' : '#3b82f6';
        ctx.lineWidth = 1.5 / zoom;
        ctx.setLineDash([5 / zoom, 5 / zoom]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Draw distance label
        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;
        ctx.fillStyle = isTooClose ? '#ef4444' : '#3b82f6';
        ctx.font = `bold ${12 / zoom}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(`${distance.toFixed(1)}m`, midX, midY - 10 / zoom);
        
        if (isTooClose) {
          ctx.fillText(`(min: ${recommendedMin.toFixed(1)}m)`, midX, midY + 5 / zoom);
        }
      });
    }

    ctx.restore();
  };

  const checkPlantOverlap = (plant, allPlants) => {
    const canopyRadius = plant.canopy_diameter / 2;
    
    for (let otherPlant of allPlants) {
      if (otherPlant.id === plant.id) continue;
      
      // Ground cover can overlap with trees/shrubs/climbers, but not other ground cover
      if (plant.plant_type === 'ground_cover' && otherPlant.plant_type !== 'ground_cover') {
        continue;
      }
      
      // Climbers can overlap with trees/shrubs/ground_cover, but not other climbers
      if (plant.plant_type === 'climber' && otherPlant.plant_type !== 'climber') {
        continue;
      }
      
      // Trees and shrubs don't check against ground cover or climbers
      if ((plant.plant_type === 'fruit_tree' || plant.plant_type === 'support_tree' || plant.plant_type === 'shrub') &&
          (otherPlant.plant_type === 'climber' || otherPlant.plant_type === 'ground_cover')) {
        continue;
      }
      
      const distance = Math.sqrt(
        Math.pow(plant.x - otherPlant.x, 2) + 
        Math.pow(plant.y - otherPlant.y, 2)
      ) * gridSize;
      
      const otherRadius = otherPlant.canopy_diameter / 2;
      const minDistance = canopyRadius + otherRadius;
      
      // Consider it overlapping if canopies touch or overlap
      if (distance < minDistance * 0.9) { // 10% tolerance
        return true;
      }
    }
    return false;
  };

  const getSpacingValidation = () => {
    const issues = [];
    
    plants.forEach((plant, idx) => {
      plants.slice(idx + 1).forEach((otherPlant) => {
        // Ground cover only checks against other ground cover
        if (plant.plant_type === 'ground_cover' && otherPlant.plant_type !== 'ground_cover') {
          return;
        }
        
        // Climbers only check against other climbers
        if (plant.plant_type === 'climber' && otherPlant.plant_type !== 'climber') {
          return;
        }
        
        // Trees/shrubs don't check against climbers or ground cover
        if ((plant.plant_type === 'fruit_tree' || plant.plant_type === 'support_tree' || plant.plant_type === 'shrub') &&
            (otherPlant.plant_type === 'climber' || otherPlant.plant_type === 'ground_cover')) {
          return;
        }
        
        // If other plant is ground cover or climber and current is not, skip
        if ((otherPlant.plant_type === 'ground_cover' && plant.plant_type !== 'ground_cover') ||
            (otherPlant.plant_type === 'climber' && plant.plant_type !== 'climber')) {
          return;
        }
        
        const distance = Math.sqrt(
          Math.pow(plant.x - otherPlant.x, 2) + 
          Math.pow(plant.y - otherPlant.y, 2)
        ) * gridSize;
        
        const recommendedMin = ((plant.recommended_spacing || plant.canopy_diameter) + 
                               (otherPlant.recommended_spacing || otherPlant.canopy_diameter)) / 2;
        
        if (distance < recommendedMin) {
          issues.push({
            plant1: plant.name,
            plant2: otherPlant.name,
            actual: distance.toFixed(1),
            recommended: recommendedMin.toFixed(1),
            severity: distance < recommendedMin * 0.7 ? 'critical' : 'warning'
          });
        }
      });
    });
    
    return issues;
  };

  const handleCanvasClick = (e) => {
    if (isDraggingPlant) return;
    
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - pan.x) / zoom;
    const y = (e.clientY - rect.top - pan.y) / zoom;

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
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - pan.x) / zoom;
    const y = (e.clientY - rect.top - pan.y) / zoom;

    const cellSize = 40;
    const clickedPlant = plants.find((plant) => {
      const px = plant.x * cellSize;
      const py = plant.y * cellSize;
      const radius = (plant.canopy_diameter / 2) * (cellSize / gridSize);
      const distance = Math.sqrt(Math.pow(x - px, 2) + Math.pow(y - py, 2));
      return distance <= radius;
    });

    if (clickedPlant && e.button === 0) {
      // Left click on plant - start dragging plant
      e.preventDefault();
      setIsDraggingPlant(true);
      setDraggedPlant(clickedPlant);
      setSelectedPlant(clickedPlant);
      setDragStart({ x: e.clientX, y: e.clientY });
    } else if (e.button === 0) {
      // Left click on empty space - start panning canvas
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e) => {
    if (isDraggingPlant && draggedPlant) {
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      const cellSize = 40;
      
      // Calculate new position in grid coordinates (free movement, no snapping)
      const canvasX = (e.clientX - rect.left - pan.x) / zoom;
      const canvasY = (e.clientY - rect.top - pan.y) / zoom;
      let newGridX = canvasX / cellSize;
      let newGridY = canvasY / cellSize;
      
      // Snap to plant feature
      let suggestion = null;
      if (snapToPlant) {
        const snapDistance = 50 / zoom; // pixels
        for (let otherPlant of plants) {
          if (otherPlant.id === draggedPlant.id) continue;
          
          const recommendedSpacing = ((draggedPlant.recommended_spacing || draggedPlant.canopy_diameter) + 
                                     (otherPlant.recommended_spacing || otherPlant.canopy_diameter)) / 2;
          const recommendedGridDistance = recommendedSpacing / gridSize;
          
          // Calculate vector from other plant at recommended distance
          const dx = newGridX - otherPlant.x;
          const dy = newGridY - otherPlant.y;
          const currentDistance = Math.sqrt(dx * dx + dy * dy);
          
          // If within snap range, suggest snap position
          if (Math.abs(currentDistance - recommendedGridDistance) < snapDistance / cellSize) {
            const angle = Math.atan2(dy, dx);
            const snapX = otherPlant.x + Math.cos(angle) * recommendedGridDistance;
            const snapY = otherPlant.y + Math.sin(angle) * recommendedGridDistance;
            
            suggestion = {
              x: snapX,
              y: snapY,
              fromPlant: otherPlant.name,
              distance: recommendedSpacing
            };
            
            newGridX = snapX;
            newGridY = snapY;
            break;
          }
        }
      }
      
      setSnapSuggestion(suggestion);
      
      // Update plant position with precise decimal values (no rounding)
      setPlants(plants.map(p => 
        p.id === draggedPlant.id 
          ? { ...p, x: newGridX, y: newGridY }
          : p
      ));
      setSelectedPlant({ ...draggedPlant, x: newGridX, y: newGridY });
      setDraggedPlant({ ...draggedPlant, x: newGridX, y: newGridY });
    } else if (isDragging) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    if (isDraggingPlant && draggedPlant) {
      // Show snap notification
      if (snapSuggestion) {
        toast.success(`Snapped to optimal spacing from ${snapSuggestion.fromPlant} (${snapSuggestion.distance.toFixed(1)}m)`);
      }
      
      // Save to history after plant movement
      saveToHistory(plants);
      
      // Check for spacing issues after moving
      const movedPlant = plants.find(p => p.id === draggedPlant?.id);
      if (movedPlant && checkPlantOverlap(movedPlant, plants)) {
        toast.warning('Warning: Plant spacing may be too close');
      }
    }
    setIsDragging(false);
    setIsDraggingPlant(false);
    setDraggedPlant(null);
    setSnapSuggestion(null);
  };

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.2, 3));
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 0.2, 0.5));
  };

  const handlePlantSelect = (libraryPlant) => {
    const newPlant = {
      id: `plant-${Date.now()}`,
      plant_id: libraryPlant.plant_id,
      name: libraryPlant.name,
      canopy_diameter: libraryPlant.canopy_diameter,
      recommended_spacing: libraryPlant.recommended_spacing,
      plant_type: libraryPlant.plant_type,
      custom_image: libraryPlant.custom_image,
      x: 10 + plants.length * 3,
      y: 10 + plants.length * 3
    };
    const newPlants = [...plants, newPlant];
    setPlants(newPlants);
    saveToHistory(newPlants);
  };

  const handleDeletePlant = () => {
    if (selectedPlant) {
      const newPlants = plants.filter(p => p.id !== selectedPlant.id);
      setPlants(newPlants);
      saveToHistory(newPlants);
      setSelectedPlant(null);
      toast.success('Plant removed from canvas');
    }
  };

  const handleReplicateTemplate = async () => {
    if (!design.client_id) {
      toast.error('Please associate this design with a client first');
      return;
    }

    try {
      const response = await fetch(`${BACKEND_URL}/api/designs/${designId}/replicate`, {
        method: 'POST',
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();
        setReplicationData(data);
        setShowReplicationDialog(true);
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Failed to calculate replication');
      }
    } catch (error) {
      toast.error('Failed to calculate replication');
    }
  };

  const handleExportDesign = async (format) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/designs/${designId}/export?format=${format}`, {
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();
        
        if (format === 'plant_list') {
          // Download as CSV
          const csv = ['Plant Name,Quantity\n'];
          Object.entries(data.plant_counts).forEach(([name, count]) => {
            csv.push(`${name},${count}\n`);
          });
          const blob = new Blob(csv, { type: 'text/csv' });
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${design.name}-plant-list.csv`;
          a.click();
          toast.success('Plant list exported');
        } else {
          // Download as JSON
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${design.name}-design.json`;
          a.click();
          toast.success('Design exported');
        }
      }
    } catch (error) {
      toast.error('Failed to export');
    }
  };

  const handleExportImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${design.name}-layout.png`;
      a.click();
      toast.success('Image exported');
    } catch (error) {
      toast.error('Failed to export image');
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/designs/${designId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: newStatus })
      });

      if (response.ok) {
        setDesign({ ...design, status: newStatus });
        toast.success(`Status updated to ${newStatus}`);
      }
    } catch (error) {
      toast.error('Failed to update status');
    }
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
              <p className="text-xs text-slate-500">Phase 3: Spacing Calculator & Validation</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Edit Controls */}
            <div className="flex items-center gap-1 mr-2 border-r pr-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleUndo}
                disabled={historyIndex <= 0}
                title="Undo (Ctrl+Z)"
                data-testid="undo-button"
              >
                <Undo className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRedo}
                disabled={historyIndex >= history.length - 1}
                title="Redo (Ctrl+Shift+Z)"
                data-testid="redo-button"
              >
                <Redo className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex items-center gap-1 mr-2 border-r pr-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCut}
                disabled={!selectedPlant}
                title="Cut (Ctrl+X)"
                data-testid="cut-button"
              >
                <Scissors className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopy}
                disabled={!selectedPlant}
                title="Copy (Ctrl+C)"
                data-testid="copy-button"
              >
                <Copy className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handlePaste}
                disabled={!clipboard}
                title="Paste (Ctrl+V)"
                data-testid="paste-button"
              >
                <Clipboard className="w-4 h-4" />
              </Button>
            </div>
            
            {/* Phase 5: Template Replication */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleReplicateTemplate}
              title="Calculate template replication"
              data-testid="replicate-button"
            >
              <Calculator className="w-4 h-4 mr-1" />
              Replicate
            </Button>
            
            {/* Phase 7: Export */}
            <div className="flex items-center gap-1 mr-2 border-l pl-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportImage}
                title="Export as Image"
                data-testid="export-image-button"
              >
                <ImageIcon className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExportDesign('plant_list')}
                title="Export Plant List"
                data-testid="export-list-button"
              >
                <FileText className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExportDesign('json')}
                title="Export Design Data"
                data-testid="export-json-button"
              >
                <Download className="w-4 h-4" />
              </Button>
            </div>
            
            <Button
              onClick={saveDesign}
              className="bg-emerald-600 hover:bg-emerald-700 gap-2"
              data-testid="save-button"
            >
              <Save className="w-4 h-4" />
              Save
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-96 bg-white border-r border-slate-200 overflow-y-auto p-6">
          <div className="space-y-6">
            {/* Plant Dropdown Selector */}
            <div>
              <PlantDropdown onSelectPlant={handlePlantSelect} />
            </div>

            {/* Phase 6: Project Status */}
            <div className="border-t pt-6">
              <h2 className="text-sm font-semibold text-slate-900 mb-4">Project Status</h2>
              <Select value={design?.status || 'draft'} onValueChange={handleUpdateStatus}>
                <SelectTrigger data-testid="status-selector">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="presented">Presented</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="implemented">Implemented</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Canvas Controls */}
            <div className="border-t pt-6">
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

            {/* Phase 3: Spacing Validation */}
            <div className="border-t pt-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-slate-900">Spacing Validation</h2>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showSpacingWarnings}
                    onChange={(e) => setShowSpacingWarnings(e.target.checked)}
                    className="rounded"
                    data-testid="spacing-warnings-toggle"
                  />
                  <span className="text-xs text-slate-600">Show warnings</span>
                </label>
              </div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-xs font-semibold">Snap to Plant</Label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={snapToPlant}
                    onChange={(e) => setSnapToPlant(e.target.checked)}
                    className="rounded"
                    data-testid="snap-to-plant-toggle"
                  />
                  <span className="text-xs text-slate-600">Auto-suggest spacing</span>
                </label>
              </div>
              <p className="text-xs text-slate-500 mb-3">
                When enabled, plants snap to recommended spacing when dragged near others
              </p>
              {plants.length >= 2 && (() => {
                const issues = getSpacingValidation();
                return (
                  <div className="space-y-2">
                    {issues.length === 0 ? (
                      <div className="text-xs text-emerald-600 bg-emerald-50 p-3 rounded-lg">
                        ✓ All plants have adequate spacing
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {issues.map((issue, idx) => (
                          <div 
                            key={idx} 
                            className={`text-xs p-3 rounded-lg ${
                              issue.severity === 'critical' 
                                ? 'bg-red-50 text-red-700 border border-red-200' 
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                            data-testid={`spacing-issue-${idx}`}
                          >
                            <div className="font-semibold mb-1">
                              {issue.severity === 'critical' ? '⚠ Critical' : '⚠ Warning'}
                            </div>
                            <div>{issue.plant1} ↔ {issue.plant2}</div>
                            <div className="mt-1">
                              Actual: {issue.actual}m | Recommended: {issue.recommended}m
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
              {plants.length < 2 && (
                <p className="text-xs text-slate-500">Add 2+ plants to see spacing validation</p>
              )}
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
                      <span className="text-slate-600">Type:</span>
                      <span className="ml-2 capitalize">{selectedPlant.plant_type?.replace('_', ' ')}</span>
                    </div>
                    <div>
                      <span className="text-slate-600">Canopy:</span>
                      <span className="ml-2 font-medium">{selectedPlant.canopy_diameter}m</span>
                    </div>
                    <div>
                      <span className="text-slate-600">Recommended Spacing:</span>
                      <span className="ml-2 font-medium">{selectedPlant.recommended_spacing || selectedPlant.canopy_diameter}m</span>
                    </div>
                    <div>
                      <span className="text-slate-600">Position:</span>
                      <span className="ml-2 font-medium">({selectedPlant.x.toFixed(2)}, {selectedPlant.y.toFixed(2)})</span>
                    </div>
                    {(selectedPlant.plant_type === 'climber' || selectedPlant.plant_type === 'ground_cover') && (
                      <div className="pt-2 border-t">
                        <p className="text-xs text-emerald-600 bg-emerald-50 p-2 rounded">
                          ✓ Can overlap with trees/shrubs
                          {selectedPlant.plant_type === 'climber' && <br />}
                          {selectedPlant.plant_type === 'climber' && '⚠ Cannot overlap other climbers'}
                          {selectedPlant.plant_type === 'ground_cover' && <br />}
                          {selectedPlant.plant_type === 'ground_cover' && '⚠ Cannot overlap other ground cover'}
                        </p>
                      </div>
                    )}
                    <div className="pt-2 border-t">
                      <p className="text-xs text-slate-500 mb-2">💡 Drag plant on canvas to move</p>
                    </div>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      className="w-full mt-3"
                      onClick={handleDeletePlant}
                      data-testid="delete-plant-button"
                    >
                      Remove Plant
                    </Button>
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
              <p className="text-xs text-slate-500 mt-2">
                {plants.length} plant{plants.length !== 1 ? 's' : ''} on canvas
              </p>
            </div>
          </div>
        </aside>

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

      {/* Phase 5: Replication Dialog */}
      <Dialog open={showReplicationDialog} onOpenChange={setShowReplicationDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Template Replication Report</DialogTitle>
            <DialogDescription>
              Calculated for farm boundary area
            </DialogDescription>
          </DialogHeader>
          {replicationData && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Card className="p-4">
                  <div className="text-sm text-slate-600">Template Size</div>
                  <div className="text-2xl font-bold text-emerald-600">
                    {replicationData.template_dimensions.width.toFixed(1)}m × {replicationData.template_dimensions.height.toFixed(1)}m
                  </div>
                  <div className="text-xs text-slate-500">{replicationData.template_area_sqm.toFixed(0)} m²</div>
                </Card>
                <Card className="p-4">
                  <div className="text-sm text-slate-600">Number of Templates</div>
                  <div className="text-2xl font-bold text-emerald-600">
                    {replicationData.num_templates}
                  </div>
                  <div className="text-xs text-slate-500">{replicationData.coverage_percentage.toFixed(1)}% coverage</div>
                </Card>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Plants Per Template</h3>
                <div className="bg-slate-50 p-4 rounded-lg space-y-2">
                  {Object.entries(replicationData.plant_counts_per_template).map(([name, count]) => (
                    <div key={name} className="flex justify-between text-sm">
                      <span>{name}</span>
                      <span className="font-medium">{count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Total Plant Requirements</h3>
                <div className="bg-emerald-50 p-4 rounded-lg space-y-2">
                  {Object.entries(replicationData.total_plant_counts).map(([name, count]) => (
                    <div key={name} className="flex justify-between text-sm">
                      <span className="font-medium">{name}</span>
                      <span className="font-bold text-emerald-700">{count} plants</span>
                    </div>
                  ))}
                  <div className="border-t pt-2 mt-2">
                    <div className="flex justify-between font-bold">
                      <span>Total Plants</span>
                      <span className="text-emerald-700">
                        {Object.values(replicationData.total_plant_counts).reduce((a, b) => a + b, 0)} plants
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <Button
                onClick={() => handleExportDesign('plant_list')}
                className="w-full bg-emerald-600 hover:bg-emerald-700"
              >
                <Download className="w-4 h-4 mr-2" />
                Export Complete Shopping List
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CanvasEditor;