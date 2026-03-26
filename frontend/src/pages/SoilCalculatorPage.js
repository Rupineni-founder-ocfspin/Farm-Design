import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Slider } from '../components/ui/slider';
import axios from 'axios';
import { 
  Loader2, FlaskConical, Leaf, CheckCircle, AlertTriangle, XCircle, 
  Calculator, Save, Beaker, Droplets, Zap
} from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function SoilCalculatorPage() {
  const { t, language } = useLanguage();
  const { user, token } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [crops, setCrops] = useState({});
  const [savedAnalyses, setSavedAnalyses] = useState([]);
  
  // Soil parameters
  const [ph, setPh] = useState(6.5);
  const [organicCarbon, setOrganicCarbon] = useState(0.5);
  const [ec, setEc] = useState(1.0);
  const [nitrogen, setNitrogen] = useState(200);
  const [phosphorus, setPhosphorus] = useState(20);
  const [potassium, setPotassium] = useState(150);
  const [surveyNumber, setSurveyNumber] = useState('');
  
  // Calculator inputs
  const [selectedCrop, setSelectedCrop] = useState('');
  const [extent, setExtent] = useState(1);
  
  // Results
  const [suitabilityResult, setSuitabilityResult] = useState(null);
  const [nutrientResult, setNutrientResult] = useState(null);

  useEffect(() => {
    fetchCropRequirements();
    fetchSavedAnalyses();
  }, []);

  const fetchCropRequirements = async () => {
    try {
      const response = await axios.get(`${API}/soil/crop-requirements`);
      setCrops(response.data);
    } catch (error) {
      console.error('Failed to fetch crop requirements:', error);
    }
  };

  const fetchSavedAnalyses = async () => {
    try {
      const response = await axios.get(`${API}/soil/analysis`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSavedAnalyses(response.data);
    } catch (error) {
      console.error('Failed to fetch analyses:', error);
    }
  };

  const handleSaveSoilAnalysis = async () => {
    if (!surveyNumber) {
      toast.error(language === 'te' ? 'సర్వే నంబర్ ఎంచుకోండి' : 'Please select survey number');
      return;
    }
    
    setLoading(true);
    try {
      await axios.post(`${API}/soil/analysis`, {
        survey_number: surveyNumber,
        ph,
        organic_carbon: organicCarbon,
        electrical_conductivity: ec,
        nitrogen,
        phosphorus,
        potassium
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success(language === 'te' ? 'నేల విశ్లేషణ సేవ్ చేయబడింది!' : 'Soil analysis saved!');
      fetchSavedAnalyses();
    } catch (error) {
      toast.error('Failed to save');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckSuitability = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/soil/check-suitability`, {
        ph,
        organic_carbon: organicCarbon,
        electrical_conductivity: ec
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setSuitabilityResult(response.data);
    } catch (error) {
      toast.error('Failed to check suitability');
    } finally {
      setLoading(false);
    }
  };

  const handleCalculateNutrients = async () => {
    if (!selectedCrop) {
      toast.error(language === 'te' ? 'పంట ఎంచుకోండి' : 'Please select a crop');
      return;
    }
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/soil/calculate-nutrients`, {
        crop_id: selectedCrop,
        extent_acres: extent,
        current_nitrogen: nitrogen,
        current_phosphorus: phosphorus,
        current_potassium: potassium,
        organic_carbon: organicCarbon
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setNutrientResult(response.data);
    } catch (error) {
      toast.error('Failed to calculate');
    } finally {
      setLoading(false);
    }
  };

  const loadSavedAnalysis = (analysis) => {
    setPh(analysis.ph);
    setOrganicCarbon(analysis.organic_carbon);
    setEc(analysis.electrical_conductivity);
    setNitrogen(analysis.nitrogen);
    setPhosphorus(analysis.phosphorus);
    setPotassium(analysis.potassium);
    setSurveyNumber(analysis.survey_number);
    toast.success(language === 'te' ? 'డేటా లోడ్ అయింది' : 'Data loaded');
  };

  const getPhStatus = () => {
    if (ph < 5.5) return { color: 'text-red-600', label: language === 'te' ? 'చాలా ఆమ్లం' : 'Too Acidic' };
    if (ph > 8.0) return { color: 'text-red-600', label: language === 'te' ? 'చాలా క్షార' : 'Too Alkaline' };
    if (ph >= 6.0 && ph <= 7.5) return { color: 'text-green-600', label: language === 'te' ? 'అనుకూలం' : 'Optimal' };
    return { color: 'text-yellow-600', label: language === 'te' ? 'సరిచేయాలి' : 'Needs Adjustment' };
  };

  const getOCStatus = () => {
    if (organicCarbon < 0.4) return { color: 'text-red-600', label: language === 'te' ? 'చాలా తక్కువ' : 'Very Low' };
    if (organicCarbon < 0.75) return { color: 'text-yellow-600', label: language === 'te' ? 'తక్కువ' : 'Low' };
    if (organicCarbon <= 1.0) return { color: 'text-green-600', label: language === 'te' ? 'మధ్యస్థం' : 'Medium' };
    return { color: 'text-green-700', label: language === 'te' ? 'అధికం' : 'High' };
  };

  const getECStatus = () => {
    if (ec < 1.0) return { color: 'text-green-600', label: language === 'te' ? 'సాధారణ' : 'Normal' };
    if (ec <= 2.0) return { color: 'text-yellow-600', label: language === 'te' ? 'కొద్దిగా లవణం' : 'Slightly Saline' };
    if (ec <= 4.0) return { color: 'text-orange-600', label: language === 'te' ? 'మితంగా లవణం' : 'Moderately Saline' };
    return { color: 'text-red-600', label: language === 'te' ? 'అధిక లవణం' : 'Highly Saline' };
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] py-8" data-testid="soil-calculator-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1A2E1E] mb-4">
            {language === 'te' ? 'నేల విశ్లేషణ & పంట కాలిక్యులేటర్' : 'Soil Analysis & Crop Calculator'}
          </h1>
          <p className="text-[#6A756C] text-lg max-w-2xl mx-auto">
            {language === 'te' 
              ? 'మీ నేల పరామితులను నమోదు చేయండి - అనుకూల పంటలు మరియు ఎరువుల అవసరాలను తెలుసుకోండి'
              : 'Enter your soil parameters - find suitable crops and fertilizer requirements'}
          </p>
        </div>

        <Tabs defaultValue="input" className="w-full">
          <TabsList className="grid w-full max-w-2xl mx-auto grid-cols-3 mb-8">
            <TabsTrigger value="input" className="data-[state=active]:bg-[#2D5A27] data-[state=active]:text-white" data-testid="input-tab">
              <Beaker className="w-4 h-4 mr-2" />
              {language === 'te' ? 'నేల డేటా' : 'Soil Data'}
            </TabsTrigger>
            <TabsTrigger value="suitability" className="data-[state=active]:bg-[#2D5A27] data-[state=active]:text-white" data-testid="suitability-tab">
              <Leaf className="w-4 h-4 mr-2" />
              {language === 'te' ? 'పంట అనుకూలత' : 'Crop Suitability'}
            </TabsTrigger>
            <TabsTrigger value="calculator" className="data-[state=active]:bg-[#2D5A27] data-[state=active]:text-white" data-testid="calculator-tab">
              <Calculator className="w-4 h-4 mr-2" />
              {language === 'te' ? 'ఎరువుల గణన' : 'Fertilizer Calc'}
            </TabsTrigger>
          </TabsList>

          {/* Soil Data Input Tab */}
          <TabsContent value="input">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Input Form */}
              <div className="lg:col-span-2 space-y-6">
                <Card className="bg-white border-[#DEDBD0]" data-testid="soil-input-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-[#1A2E1E]">
                      <FlaskConical className="w-5 h-5 text-[#2D5A27]" />
                      {language === 'te' ? 'నేల పరామితులు' : 'Soil Parameters'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Survey Number */}
                    {user?.land_details?.length > 0 && (
                      <div className="space-y-2">
                        <Label className="text-[#3A4A3E]">{language === 'te' ? 'సర్వే నంబర్' : 'Survey Number'}</Label>
                        <Select value={surveyNumber} onValueChange={setSurveyNumber}>
                          <SelectTrigger className="bg-[#F7F6F2] border-[#DEDBD0]" data-testid="survey-select">
                            <SelectValue placeholder={language === 'te' ? 'భూమి ఎంచుకోండి' : 'Select land'} />
                          </SelectTrigger>
                          <SelectContent>
                            {user.land_details.map((land, index) => (
                              <SelectItem key={index} value={land.survey_number}>
                                {land.survey_number} ({land.extent_acres} {language === 'te' ? 'ఎకరాలు' : 'acres'})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {/* pH */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-[#3A4A3E]">
                          {language === 'te' ? 'నేల pH' : 'Soil pH'}
                        </Label>
                        <span className={`text-sm font-semibold ${getPhStatus().color}`}>
                          {ph.toFixed(1)} - {getPhStatus().label}
                        </span>
                      </div>
                      <Slider
                        value={[ph]}
                        onValueChange={([v]) => setPh(v)}
                        min={4}
                        max={10}
                        step={0.1}
                        className="py-2"
                        data-testid="ph-slider"
                      />
                      <div className="flex justify-between text-xs text-[#6A756C]">
                        <span>{language === 'te' ? 'ఆమ్లం (4)' : 'Acidic (4)'}</span>
                        <span>{language === 'te' ? 'తటస్థం (7)' : 'Neutral (7)'}</span>
                        <span>{language === 'te' ? 'క్షార (10)' : 'Alkaline (10)'}</span>
                      </div>
                    </div>

                    {/* Organic Carbon */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-[#3A4A3E]">
                          {language === 'te' ? 'సేంద్రీయ కార్బన్ (%)' : 'Organic Carbon (%)'}
                        </Label>
                        <span className={`text-sm font-semibold ${getOCStatus().color}`}>
                          {organicCarbon.toFixed(2)}% - {getOCStatus().label}
                        </span>
                      </div>
                      <Slider
                        value={[organicCarbon]}
                        onValueChange={([v]) => setOrganicCarbon(v)}
                        min={0.1}
                        max={2.5}
                        step={0.05}
                        className="py-2"
                        data-testid="oc-slider"
                      />
                      <div className="flex justify-between text-xs text-[#6A756C]">
                        <span>{language === 'te' ? 'తక్కువ (0.1)' : 'Low (0.1)'}</span>
                        <span>{language === 'te' ? 'మధ్యం (0.75)' : 'Medium (0.75)'}</span>
                        <span>{language === 'te' ? 'అధికం (2.5)' : 'High (2.5)'}</span>
                      </div>
                    </div>

                    {/* Electrical Conductivity */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-[#3A4A3E]">
                          {language === 'te' ? 'విద్యుత్ వాహకత (dS/m)' : 'Electrical Conductivity (dS/m)'}
                        </Label>
                        <span className={`text-sm font-semibold ${getECStatus().color}`}>
                          {ec.toFixed(1)} - {getECStatus().label}
                        </span>
                      </div>
                      <Slider
                        value={[ec]}
                        onValueChange={([v]) => setEc(v)}
                        min={0}
                        max={8}
                        step={0.1}
                        className="py-2"
                        data-testid="ec-slider"
                      />
                    </div>

                    {/* NPK Inputs */}
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label className="text-[#3A4A3E] text-sm">
                          N ({language === 'te' ? 'నత్రజని' : 'Nitrogen'}) kg/ha
                        </Label>
                        <Input
                          type="number"
                          value={nitrogen}
                          onChange={(e) => setNitrogen(parseFloat(e.target.value) || 0)}
                          className="bg-[#F7F6F2] border-[#DEDBD0]"
                          data-testid="nitrogen-input"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[#3A4A3E] text-sm">
                          P ({language === 'te' ? 'భాస్వరం' : 'Phosphorus'}) kg/ha
                        </Label>
                        <Input
                          type="number"
                          value={phosphorus}
                          onChange={(e) => setPhosphorus(parseFloat(e.target.value) || 0)}
                          className="bg-[#F7F6F2] border-[#DEDBD0]"
                          data-testid="phosphorus-input"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[#3A4A3E] text-sm">
                          K ({language === 'te' ? 'పొటాషియం' : 'Potassium'}) kg/ha
                        </Label>
                        <Input
                          type="number"
                          value={potassium}
                          onChange={(e) => setPotassium(parseFloat(e.target.value) || 0)}
                          className="bg-[#F7F6F2] border-[#DEDBD0]"
                          data-testid="potassium-input"
                        />
                      </div>
                    </div>

                    <Button
                      onClick={handleSaveSoilAnalysis}
                      disabled={loading || !surveyNumber}
                      className="w-full bg-[#2D5A27] hover:bg-[#22451E] text-white"
                      data-testid="save-analysis-btn"
                    >
                      {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                      {language === 'te' ? 'విశ్లేషణ సేవ్ చేయండి' : 'Save Analysis'}
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Saved Analyses */}
              <Card className="bg-white border-[#DEDBD0]" data-testid="saved-analyses-card">
                <CardHeader>
                  <CardTitle className="text-[#1A2E1E]">
                    {language === 'te' ? 'సేవ్ చేసిన విశ్లేషణలు' : 'Saved Analyses'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {savedAnalyses.length > 0 ? (
                    <div className="space-y-3">
                      {savedAnalyses.map((analysis, index) => (
                        <button
                          key={index}
                          onClick={() => loadSavedAnalysis(analysis)}
                          className="w-full p-3 bg-[#F7F6F2] rounded-lg text-left hover:bg-[#EAE7DE] transition-colors"
                          data-testid={`saved-analysis-${index}`}
                        >
                          <p className="font-semibold text-[#1A2E1E]">{analysis.survey_number}</p>
                          <div className="text-xs text-[#6A756C] mt-1 grid grid-cols-2 gap-1">
                            <span>pH: {analysis.ph}</span>
                            <span>OC: {analysis.organic_carbon}%</span>
                            <span>EC: {analysis.electrical_conductivity}</span>
                            <span>N: {analysis.nitrogen}</span>
                          </div>
                          <p className="text-xs text-[#6A756C] mt-1">
                            {new Date(analysis.analysis_date).toLocaleDateString()}
                          </p>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-[#6A756C] py-4">
                      {language === 'te' ? 'సేవ్ చేసిన విశ్లేషణలు లేవు' : 'No saved analyses'}
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Crop Suitability Tab */}
          <TabsContent value="suitability">
            <Card className="bg-white border-[#DEDBD0] mb-6" data-testid="suitability-input-card">
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  <div className="space-y-2">
                    <Label className="text-[#3A4A3E]">pH</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={ph}
                      onChange={(e) => setPh(parseFloat(e.target.value) || 7)}
                      className="bg-[#F7F6F2] border-[#DEDBD0]"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[#3A4A3E]">{language === 'te' ? 'సేంద్రీయ కార్బన్ %' : 'Organic Carbon %'}</Label>
                    <Input
                      type="number"
                      step="0.05"
                      value={organicCarbon}
                      onChange={(e) => setOrganicCarbon(parseFloat(e.target.value) || 0.5)}
                      className="bg-[#F7F6F2] border-[#DEDBD0]"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[#3A4A3E]">EC (dS/m)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={ec}
                      onChange={(e) => setEc(parseFloat(e.target.value) || 1)}
                      className="bg-[#F7F6F2] border-[#DEDBD0]"
                    />
                  </div>
                  <Button
                    onClick={handleCheckSuitability}
                    disabled={loading}
                    className="bg-[#2D5A27] hover:bg-[#22451E] text-white"
                    data-testid="check-suitability-btn"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Leaf className="w-4 h-4 mr-2" />}
                    {language === 'te' ? 'తనిఖీ చేయండి' : 'Check Suitability'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {suitabilityResult && (
              <div className="space-y-6">
                {/* Suitable Crops */}
                {suitabilityResult.suitable_crops.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-[#2D5A27] mb-4 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      {language === 'te' ? 'అనుకూల పంటలు' : 'Suitable Crops'}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {suitabilityResult.suitable_crops.map((crop) => (
                        <Card key={crop.crop_id} className="bg-[#2D5A27]/5 border-[#2D5A27]/30" data-testid={`suitable-${crop.crop_id}`}>
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-semibold text-[#1A2E1E]">
                                {language === 'te' ? crop.name_te : crop.name}
                              </h4>
                              <span className="text-xs bg-[#2D5A27] text-white px-2 py-1 rounded-full">
                                {crop.suitability_score}%
                              </span>
                            </div>
                            <p className="text-sm text-[#6A756C]">
                              {language === 'te' ? crop.description_te : crop.description}
                            </p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}

                {/* Partially Suitable */}
                {suitabilityResult.partially_suitable.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-[#D2691E] mb-4 flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5" />
                      {language === 'te' ? 'పాక్షికంగా అనుకూలం' : 'Partially Suitable'}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {suitabilityResult.partially_suitable.map((crop) => (
                        <Card key={crop.crop_id} className="bg-[#D2691E]/5 border-[#D2691E]/30" data-testid={`partial-${crop.crop_id}`}>
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-semibold text-[#1A2E1E]">
                                {language === 'te' ? crop.name_te : crop.name}
                              </h4>
                              <span className="text-xs bg-[#D2691E] text-white px-2 py-1 rounded-full">
                                {crop.suitability_score}%
                              </span>
                            </div>
                            {crop.issues.length > 0 && (
                              <ul className="text-sm text-[#D2691E] mt-2 space-y-1">
                                {(language === 'te' ? crop.issues_te : crop.issues).map((issue, i) => (
                                  <li key={i} className="flex items-start gap-1">
                                    <span className="text-xs">•</span> {issue}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}

                {/* Not Suitable */}
                {suitabilityResult.not_suitable.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-[#B83A26] mb-4 flex items-center gap-2">
                      <XCircle className="w-5 h-5" />
                      {language === 'te' ? 'అనుకూలం కాదు' : 'Not Suitable'}
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {suitabilityResult.not_suitable.map((crop) => (
                        <div key={crop.crop_id} className="p-3 bg-[#B83A26]/5 rounded-lg border border-[#B83A26]/20" data-testid={`unsuitable-${crop.crop_id}`}>
                          <p className="font-medium text-[#B83A26] text-sm">
                            {language === 'te' ? crop.name_te : crop.name}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* Nutrient Calculator Tab */}
          <TabsContent value="calculator">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Input */}
              <Card className="bg-white border-[#DEDBD0]" data-testid="nutrient-input-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-[#1A2E1E]">
                    <Calculator className="w-5 h-5 text-[#2D5A27]" />
                    {language === 'te' ? 'ఎరువుల గణన' : 'Fertilizer Calculator'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-[#3A4A3E]">{language === 'te' ? 'పంట ఎంచుకోండి' : 'Select Crop'}</Label>
                    <Select value={selectedCrop} onValueChange={setSelectedCrop}>
                      <SelectTrigger className="bg-[#F7F6F2] border-[#DEDBD0]" data-testid="crop-select">
                        <SelectValue placeholder={language === 'te' ? 'పంట ఎంచుకోండి' : 'Select crop'} />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(crops).map(([id, crop]) => (
                          <SelectItem key={id} value={id}>
                            {language === 'te' ? crop.name_te : crop.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[#3A4A3E]">{language === 'te' ? 'విస్తీర్ణం (ఎకరాలు)' : 'Extent (Acres)'}</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={extent}
                      onChange={(e) => setExtent(parseFloat(e.target.value) || 1)}
                      className="bg-[#F7F6F2] border-[#DEDBD0]"
                      data-testid="extent-input"
                    />
                  </div>

                  <div className="p-4 bg-[#F7F6F2] rounded-lg">
                    <h4 className="font-medium text-[#3A4A3E] mb-3">
                      {language === 'te' ? 'ప్రస్తుత నేల పోషకాలు (kg/ha)' : 'Current Soil Nutrients (kg/ha)'}
                    </h4>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="text-center">
                        <p className="text-xs text-[#6A756C]">N</p>
                        <p className="font-semibold text-[#2D5A27]">{nitrogen}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-[#6A756C]">P</p>
                        <p className="font-semibold text-[#D2691E]">{phosphorus}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-[#6A756C]">K</p>
                        <p className="font-semibold text-[#8B4513]">{potassium}</p>
                      </div>
                    </div>
                    <p className="text-xs text-[#6A756C] mt-2 text-center">
                      OC: {organicCarbon}%
                    </p>
                  </div>

                  <Button
                    onClick={handleCalculateNutrients}
                    disabled={loading || !selectedCrop}
                    className="w-full bg-[#2D5A27] hover:bg-[#22451E] text-white"
                    data-testid="calculate-btn"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Zap className="w-4 h-4 mr-2" />}
                    {language === 'te' ? 'గణించండి' : 'Calculate'}
                  </Button>
                </CardContent>
              </Card>

              {/* Results */}
              {nutrientResult && (
                <Card className="bg-white border-[#DEDBD0]" data-testid="nutrient-result-card">
                  <CardHeader>
                    <CardTitle className="text-[#1A2E1E]">
                      {language === 'te' ? nutrientResult.crop.name_te : nutrientResult.crop.name} - {nutrientResult.area.acres} {language === 'te' ? 'ఎకరాలు' : 'acres'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Nutrient Deficit */}
                    <div>
                      <h4 className="font-medium text-[#3A4A3E] mb-3">
                        {language === 'te' ? 'పోషక లోపం (kg/ha)' : 'Nutrient Deficit (kg/ha)'}
                      </h4>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="p-3 bg-[#2D5A27]/10 rounded-lg text-center">
                          <p className="text-xs text-[#6A756C]">N</p>
                          <p className="text-xl font-bold text-[#2D5A27]">{nutrientResult.nutrient_deficit_per_ha.nitrogen}</p>
                        </div>
                        <div className="p-3 bg-[#D2691E]/10 rounded-lg text-center">
                          <p className="text-xs text-[#6A756C]">P</p>
                          <p className="text-xl font-bold text-[#D2691E]">{nutrientResult.nutrient_deficit_per_ha.phosphorus}</p>
                        </div>
                        <div className="p-3 bg-[#8B4513]/10 rounded-lg text-center">
                          <p className="text-xs text-[#6A756C]">K</p>
                          <p className="text-xl font-bold text-[#8B4513]">{nutrientResult.nutrient_deficit_per_ha.potassium}</p>
                        </div>
                      </div>
                    </div>

                    {/* Chemical Fertilizers */}
                    <div className="p-4 bg-[#F7F6F2] rounded-lg">
                      <h4 className="font-medium text-[#1A2E1E] mb-3">
                        {language === 'te' ? 'రసాయన ఎరువులు' : 'Chemical Fertilizers'}
                      </h4>
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div>
                          <p className="text-sm text-[#6A756C]">{language === 'te' ? 'యూరియా' : 'Urea'}</p>
                          <p className="text-2xl font-bold text-[#1A2E1E]">{nutrientResult.chemical_fertilizers.urea_kg}</p>
                          <p className="text-xs text-[#6A756C]">kg</p>
                        </div>
                        <div>
                          <p className="text-sm text-[#6A756C]">DAP</p>
                          <p className="text-2xl font-bold text-[#1A2E1E]">{nutrientResult.chemical_fertilizers.dap_kg}</p>
                          <p className="text-xs text-[#6A756C]">kg</p>
                        </div>
                        <div>
                          <p className="text-sm text-[#6A756C]">MOP</p>
                          <p className="text-2xl font-bold text-[#1A2E1E]">{nutrientResult.chemical_fertilizers.mop_kg}</p>
                          <p className="text-xs text-[#6A756C]">kg</p>
                        </div>
                      </div>
                      <p className="text-xs text-[#6A756C] mt-3 text-center">
                        {language === 'te' ? nutrientResult.chemical_fertilizers.note_te : nutrientResult.chemical_fertilizers.note}
                      </p>
                    </div>

                    {/* Organic Recommendations */}
                    {nutrientResult.organic_recommendations.length > 0 && (
                      <div className="p-4 bg-[#2D5A27]/10 rounded-lg">
                        <h4 className="font-medium text-[#2D5A27] mb-3 flex items-center gap-2">
                          <Leaf className="w-4 h-4" />
                          {language === 'te' ? 'సేంద్రీయ సిఫార్సులు' : 'Organic Recommendations'}
                        </h4>
                        <ul className="space-y-2">
                          {(language === 'te' ? nutrientResult.organic_recommendations_te : nutrientResult.organic_recommendations).map((rec, i) => (
                            <li key={i} className="text-sm text-[#3A4A3E] flex items-start gap-2">
                              <CheckCircle className="w-4 h-4 text-[#2D5A27] mt-0.5 flex-shrink-0" />
                              {rec}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* OC Note */}
                    <p className="text-sm text-[#6A756C] italic">
                      {language === 'te' ? nutrientResult.oc_note_te : nutrientResult.oc_note}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
