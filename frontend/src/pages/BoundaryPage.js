import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, MapPin, Upload, Map as MapIcon } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const BoundaryPage = () => {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [boundaries, setBoundaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [coordinates, setCoordinates] = useState('');
  const [inputMethod, setInputMethod] = useState('gps');

  useEffect(() => {
    loadClient();
    loadBoundaries();
  }, [clientId]);

  const loadClient = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/clients/${clientId}`, {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setClient(data);
      }
    } catch (error) {
      toast.error('Failed to load client');
    } finally {
      setLoading(false);
    }
  };

  const loadBoundaries = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/boundaries/client/${clientId}`, {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setBoundaries(data);
      }
    } catch (error) {
      console.error('Failed to load boundaries');
    }
  };

  const handleGPSSubmit = async () => {
    try {
      // Parse coordinates from text input
      // Expected format: "lat,lng\nlat,lng\nlat,lng"
      const lines = coordinates.trim().split('\n');
      const coords = lines.map(line => {
        const [lat, lng] = line.split(',').map(s => parseFloat(s.trim()));
        return [lat, lng];
      });

      if (coords.length < 3) {
        toast.error('Please enter at least 3 coordinate points');
        return;
      }

      const response = await fetch(`${BACKEND_URL}/api/boundaries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          client_id: clientId,
          coordinates: coords,
          input_method: 'gps'
        })
      });

      if (response.ok) {
        const data = await response.json();
        toast.success(
          `Boundary created! Area: ${data.area_hectares.toFixed(2)} hectares (${data.area_sqm.toFixed(0)} sq.m)`
        );
        setCoordinates('');
        loadBoundaries();
      } else {
        const errorData = await response.json();
        toast.error(errorData.detail || 'Failed to create boundary');
      }
    } catch (error) {
      toast.error('Failed to create boundary. Please check coordinate format.');
    }
  };

  const handleDeleteBoundary = async (boundaryId) => {
    if (!window.confirm('Delete this boundary?')) return;

    try {
      const response = await fetch(`${BACKEND_URL}/api/boundaries/${boundaryId}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (response.ok) {
        toast.success('Boundary deleted');
        loadBoundaries();
      }
    } catch (error) {
      toast.error('Failed to delete boundary');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-emerald-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/clients')}
              data-testid="back-button"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Clients
            </Button>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Site Boundary</h1>
              <p className="text-xs text-slate-500">{client?.name} - {client?.location}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Methods */}
          <Card>
            <CardHeader>
              <CardTitle>Define Site Boundary</CardTitle>
              <CardDescription>Choose a method to define the farm boundary</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={inputMethod} onValueChange={setInputMethod}>
                <TabsList className="grid grid-cols-3 w-full">
                  <TabsTrigger value="gps">
                    <MapPin className="w-4 h-4 mr-2" />
                    GPS Coordinates
                  </TabsTrigger>
                  <TabsTrigger value="map" disabled>
                    <MapIcon className="w-4 h-4 mr-2" />
                    Draw on Map
                  </TabsTrigger>
                  <TabsTrigger value="file" disabled>
                    <Upload className="w-4 h-4 mr-2" />
                    Upload KML
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="gps" className="space-y-4">
                  <div>
                    <Label>Enter GPS Coordinates</Label>
                    <textarea
                      className="w-full h-48 mt-2 p-3 border rounded-md text-sm font-mono"
                      placeholder={"Enter coordinates (one per line):\n17.3850,78.4867\n17.3851,78.4880\n17.3845,78.4885\n17.3840,78.4870"}
                      value={coordinates}
                      onChange={(e) => setCoordinates(e.target.value)}
                      data-testid="gps-coordinates-input"
                    />
                    <p className="text-xs text-slate-500 mt-2">
                      Format: latitude,longitude (one point per line). Minimum 3 points required.
                    </p>
                  </div>
                  <Button
                    onClick={handleGPSSubmit}
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                    data-testid="create-boundary-button"
                  >
                    Calculate Area & Create Boundary
                  </Button>
                </TabsContent>

                <TabsContent value="map">
                  <div className="text-center py-8 text-slate-500">
                    <MapIcon className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                    <p>Interactive map drawing coming soon</p>
                    <p className="text-xs mt-1">Use GPS coordinates for now</p>
                  </div>
                </TabsContent>

                <TabsContent value="file">
                  <div className="text-center py-8 text-slate-500">
                    <Upload className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                    <p>KML/KMZ file upload coming soon</p>
                    <p className="text-xs mt-1">Use GPS coordinates for now</p>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Existing Boundaries */}
          <Card>
            <CardHeader>
              <CardTitle>Existing Boundaries</CardTitle>
              <CardDescription>View and manage defined boundaries</CardDescription>
            </CardHeader>
            <CardContent>
              {boundaries.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <MapPin className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                  <p>No boundaries defined yet</p>
                  <p className="text-xs mt-1">Create your first boundary using GPS coordinates</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {boundaries.map((boundary) => (
                    <div
                      key={boundary.boundary_id}
                      className="p-4 border rounded-lg hover:shadow-md transition-shadow"
                      data-testid={`boundary-${boundary.boundary_id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <MapPin className="w-4 h-4 text-emerald-600" />
                            <span className="font-semibold text-sm">Boundary {boundary.boundary_id.slice(-6)}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <span className="text-slate-600">Area:</span>
                              <span className="ml-2 font-medium">{boundary.area_hectares.toFixed(2)} ha</span>
                            </div>
                            <div>
                              <span className="text-slate-600">Area:</span>
                              <span className="ml-2 font-medium">{boundary.area_sqm.toFixed(0)} m²</span>
                            </div>
                            <div>
                              <span className="text-slate-600">Perimeter:</span>
                              <span className="ml-2 font-medium">{boundary.perimeter_m.toFixed(0)} m</span>
                            </div>
                            <div>
                              <span className="text-slate-600">Points:</span>
                              <span className="ml-2 font-medium">{boundary.coordinates.length}</span>
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteBoundary(boundary.boundary_id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          data-testid={`delete-boundary-${boundary.boundary_id}`}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default BoundaryPage;