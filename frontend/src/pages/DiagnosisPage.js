import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import axios from 'axios';
import { Loader2, Leaf, AlertTriangle, Shield, ChevronRight, Edit2, Save, X } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function DiagnosisPage() {
  const { t, language } = useLanguage();
  const { user, token } = useAuth();
  
  const [crops, setCrops] = useState([]);
  const [categories, setCategories] = useState(null);
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [selectedStage, setSelectedStage] = useState(null);
  const [stageData, setStageData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingStage, setLoadingStage] = useState(false);
  
  // Admin editing
  const [editing, setEditing] = useState(false);
  const [editPrecautions, setEditPrecautions] = useState('');
  const [editPrecautionsTe, setEditPrecautionsTe] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCrops();
    fetchCategories();
  }, []);

  const fetchCrops = async () => {
    try {
      const response = await axios.get(`${API}/crop-issues`);
      setCrops(response.data);
    } catch (error) {
      console.error('Failed to fetch crops:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/crop-categories`);
      setCategories(response.data);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const handleCropSelect = (cropId) => {
    const crop = crops.find(c => c.id === cropId);
    setSelectedCrop(crop);
    setSelectedStage(null);
    setStageData(null);
  };

  const handleStageSelect = async (stage) => {
    if (!selectedCrop) return;
    
    setSelectedStage(stage);
    setLoadingStage(true);
    setEditing(false);
    
    try {
      const response = await axios.get(`${API}/crop-issues/${selectedCrop.id}/stage/${stage}`);
      setStageData(response.data);
      setEditPrecautions(response.data.precautions || '');
      setEditPrecautionsTe(response.data.precautions_te || '');
    } catch (error) {
      console.error('Failed to fetch stage data:', error);
      toast.error('Failed to load stage data');
    } finally {
      setLoadingStage(false);
    }
  };

  const handleSavePrecautions = async () => {
    if (!selectedCrop || !selectedStage) return;
    
    setSaving(true);
    try {
      await axios.put(
        `${API}/crop-issues/${selectedCrop.id}/stage/${selectedStage}/precautions`,
        {
          precautions: editPrecautions,
          precautions_te: editPrecautionsTe
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setStageData({
        ...stageData,
        precautions: editPrecautions,
        precautions_te: editPrecautionsTe
      });
      setEditing(false);
      toast.success(language === 'te' ? 'జాగ్రత్తలు అప్‌డేట్ చేయబడ్డాయి!' : 'Precautions updated!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#2D5A27]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] py-8" data-testid="diagnosis-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1A2E1E] mb-4">
            {language === 'te' ? 'పంట సమస్యలు & జాగ్రత్తలు' : 'Crop Issues & Precautions'}
          </h1>
          <p className="text-[#6A756C] text-lg max-w-2xl mx-auto">
            {language === 'te' 
              ? 'మీ పంట ఎంచుకోండి, దశ ఎంచుకోండి - సమస్యలు మరియు జాగ్రత్తలు చూడండి'
              : 'Select your crop and stage - view issues and precautionary measures'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Crop Selection */}
          <Card className="bg-white border-[#DEDBD0]" data-testid="crop-selection-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#1A2E1E]">
                <Leaf className="w-5 h-5 text-[#2D5A27]" />
                {language === 'te' ? 'పంట ఎంచుకోండి' : 'Select Crop'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={selectedCrop?.id || ''} onValueChange={handleCropSelect}>
                <SelectTrigger className="bg-[#F7F6F2] border-[#DEDBD0]" data-testid="crop-select">
                  <SelectValue placeholder={language === 'te' ? 'పంట ఎంచుకోండి' : 'Choose a crop'} />
                </SelectTrigger>
                <SelectContent>
                  {crops.map((crop) => (
                    <SelectItem key={crop.id} value={crop.id}>
                      {language === 'te' ? crop.crop_name_te : crop.crop_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {selectedCrop && (
                <div className="mt-6 space-y-2">
                  <p className="text-sm font-medium text-[#3A4A3E]">
                    {language === 'te' ? 'దశ ఎంచుకోండి:' : 'Select Stage:'}
                  </p>
                  <div className="space-y-2">
                    {selectedCrop.stages?.map((stage) => (
                      <button
                        key={stage.stage}
                        onClick={() => handleStageSelect(stage.stage)}
                        className={`w-full flex items-center justify-between p-3 rounded-lg text-left text-sm transition-all
                          ${selectedStage === stage.stage 
                            ? 'bg-[#2D5A27] text-white' 
                            : 'bg-[#F7F6F2] text-[#3A4A3E] hover:bg-[#EAE7DE]'}`}
                        data-testid={`stage-btn-${stage.stage}`}
                      >
                        <span>{language === 'te' ? stage.stage_te : stage.stage.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Issues & Precautions */}
          <div className="lg:col-span-2 space-y-6">
            {loadingStage ? (
              <Card className="bg-white border-[#DEDBD0]">
                <CardContent className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-[#2D5A27]" />
                </CardContent>
              </Card>
            ) : stageData ? (
              <>
                {/* Issues */}
                <Card className="bg-white border-[#DEDBD0]" data-testid="issues-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-[#B83A26]">
                      <AlertTriangle className="w-5 h-5" />
                      {language === 'te' ? 'సాధారణ సమస్యలు' : 'Common Issues'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {stageData.issues?.map((issue, index) => (
                        <div key={index} className="p-4 bg-[#B83A26]/5 rounded-lg border border-[#B83A26]/20">
                          <h4 className="font-semibold text-[#B83A26] mb-1">
                            {language === 'te' ? issue.issue_te : issue.issue}
                          </h4>
                          <p className="text-sm text-[#6A756C]">
                            <span className="font-medium">{language === 'te' ? 'లక్షణాలు: ' : 'Symptoms: '}</span>
                            {language === 'te' ? issue.symptoms_te : issue.symptoms}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Precautions */}
                <Card className="bg-white border-[#DEDBD0]" data-testid="precautions-card">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-[#2D5A27]">
                      <Shield className="w-5 h-5" />
                      {language === 'te' ? 'జాగ్రత్తలు & చికిత్స' : 'Precautions & Treatment'}
                    </CardTitle>
                    {user?.is_admin && !editing && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditing(true)}
                        className="text-[#2D5A27]"
                        data-testid="edit-precautions-btn"
                      >
                        <Edit2 className="w-4 h-4 mr-1" />
                        {language === 'te' ? 'సవరించు' : 'Edit'}
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent>
                    {editing ? (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label className="text-[#3A4A3E]">English</Label>
                          <Textarea
                            value={editPrecautions}
                            onChange={(e) => setEditPrecautions(e.target.value)}
                            rows={5}
                            className="bg-[#F7F6F2] border-[#DEDBD0]"
                            data-testid="edit-precautions-en"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[#3A4A3E]">తెలుగు</Label>
                          <Textarea
                            value={editPrecautionsTe}
                            onChange={(e) => setEditPrecautionsTe(e.target.value)}
                            rows={5}
                            className="bg-[#F7F6F2] border-[#DEDBD0]"
                            data-testid="edit-precautions-te"
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={handleSavePrecautions}
                            disabled={saving}
                            className="bg-[#2D5A27] hover:bg-[#22451E] text-white"
                            data-testid="save-precautions-btn"
                          >
                            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Save className="w-4 h-4 mr-1" />}
                            {language === 'te' ? 'సేవ్' : 'Save'}
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => setEditing(false)}
                            className="border-[#DEDBD0]"
                          >
                            <X className="w-4 h-4 mr-1" />
                            {language === 'te' ? 'రద్దు' : 'Cancel'}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-6 bg-[#2D5A27]/5 rounded-lg border border-[#2D5A27]/20">
                        <p className="text-[#3A4A3E] leading-relaxed whitespace-pre-wrap">
                          {language === 'te' ? stageData.precautions_te : stageData.precautions}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card className="bg-white border-[#DEDBD0]">
                <CardContent className="text-center py-12 text-[#6A756C]">
                  <Leaf className="w-16 h-16 mx-auto mb-4 text-[#DEDBD0]" />
                  <p className="text-lg font-medium mb-2">
                    {language === 'te' ? 'పంట మరియు దశ ఎంచుకోండి' : 'Select a Crop and Stage'}
                  </p>
                  <p className="text-sm">
                    {language === 'te' 
                      ? 'ఎడమవైపు జాబితా నుండి పంట ఎంచుకుని, దశ క్లిక్ చేయండి'
                      : 'Choose a crop from the list and click on a stage to view issues'}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* All Crops Quick View */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-[#1A2E1E] mb-6">
            {language === 'te' ? 'అందుబాటులో ఉన్న పంటలు' : 'Available Crops'}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {crops.map((crop) => (
              <button
                key={crop.id}
                onClick={() => handleCropSelect(crop.id)}
                className={`p-4 rounded-xl text-center transition-all hover:shadow-md
                  ${selectedCrop?.id === crop.id 
                    ? 'bg-[#2D5A27] text-white' 
                    : 'bg-white border border-[#DEDBD0] text-[#3A4A3E] hover:border-[#2D5A27]'}`}
                data-testid={`crop-card-${crop.id}`}
              >
                <Leaf className={`w-8 h-8 mx-auto mb-2 ${selectedCrop?.id === crop.id ? 'text-white' : 'text-[#2D5A27]'}`} />
                <p className="font-medium text-sm">
                  {language === 'te' ? crop.crop_name_te : crop.crop_name}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
