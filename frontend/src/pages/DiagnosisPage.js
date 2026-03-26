import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import axios from 'axios';
import { Camera, Upload, Loader2, AlertCircle, History, Leaf } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function DiagnosisPage() {
  const { t, language } = useLanguage();
  const { token, hasActiveSubscription } = useAuth();
  const fileInputRef = useRef(null);
  
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [diagnosis, setDiagnosis] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    if (hasActiveSubscription()) {
      fetchHistory();
    } else {
      setLoadingHistory(false);
    }
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API}/diagnosis/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setHistory(response.data);
    } catch (error) {
      console.error('Failed to fetch history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error(language === 'te' ? 'దయచేసి చిత్రాన్ని ఎంచుకోండి' : 'Please select an image file');
        return;
      }
      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
      setDiagnosis(null);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedImage) {
      toast.error(language === 'te' ? 'దయచేసి చిత్రాన్ని అప్‌లోడ్ చేయండి' : 'Please upload an image first');
      return;
    }

    if (!hasActiveSubscription()) {
      toast.error(t('subscriptionRequired'));
      return;
    }

    setAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedImage);
      formData.append('language', language);

      const response = await axios.post(`${API}/diagnosis/analyze`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      setDiagnosis(response.data.diagnosis);
      fetchHistory();
      toast.success(language === 'te' ? 'విశ్లేషణ పూర్తయింది!' : 'Analysis complete!');
    } catch (error) {
      console.error('Analysis failed:', error);
      toast.error(error.response?.data?.detail || (language === 'te' ? 'విశ్లేషణ విఫలమైంది' : 'Analysis failed'));
    } finally {
      setAnalyzing(false);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setDiagnosis(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] py-8" data-testid="diagnosis-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1A2E1E] mb-4">
            {language === 'te' ? 'AI పంట రోగనిర్ధారణ' : 'AI Crop Diagnosis'}
          </h1>
          <p className="text-[#6A756C] text-lg max-w-2xl mx-auto">
            {language === 'te' 
              ? 'మీ పంట ఫోటో అప్‌లోడ్ చేయండి - వ్యాధులు, పురుగులు, పోషక లోపాలను ఖచ్చితంగా గుర్తించండి'
              : 'Upload your crop photo - accurately identify diseases, pests, nutrient deficiencies'}
          </p>
        </div>

        {!hasActiveSubscription() && (
          <Card className="mb-8 bg-[#D2691E]/10 border-[#D2691E]/30" data-testid="subscription-required-alert">
            <CardContent className="flex items-center gap-4 p-6">
              <AlertCircle className="w-8 h-8 text-[#D2691E]" />
              <div>
                <h3 className="font-semibold text-[#1A2E1E]">{t('subscriptionRequired')}</h3>
                <p className="text-sm text-[#6A756C]">
                  {language === 'te' 
                    ? 'AI రోగనిర్ధారణ సేవను ఉపయోగించడానికి సభ్యత్వం అవసరం'
                    : 'Subscription required to use AI diagnosis service'}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="diagnose" className="w-full">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-8">
            <TabsTrigger value="diagnose" className="data-[state=active]:bg-[#2D5A27] data-[state=active]:text-white" data-testid="diagnose-tab">
              <Camera className="w-4 h-4 mr-2" />
              {language === 'te' ? 'రోగనిర్ధారణ' : 'Diagnose'}
            </TabsTrigger>
            <TabsTrigger value="history" className="data-[state=active]:bg-[#2D5A27] data-[state=active]:text-white" data-testid="history-tab">
              <History className="w-4 h-4 mr-2" />
              {t('diagnosisHistory')}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="diagnose">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Upload Section */}
              <Card className="bg-white border-[#DEDBD0]" data-testid="upload-card">
                <CardHeader>
                  <CardTitle className="text-[#1A2E1E]">{t('uploadImage')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div 
                    className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer
                      ${imagePreview ? 'border-[#2D5A27] bg-[#2D5A27]/5' : 'border-[#DEDBD0] hover:border-[#2D5A27]/50'}`}
                    onClick={() => fileInputRef.current?.click()}
                    data-testid="upload-dropzone"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="hidden"
                      data-testid="file-input"
                    />
                    
                    {imagePreview ? (
                      <div className="space-y-4">
                        <img 
                          src={imagePreview} 
                          alt="Preview" 
                          className="max-h-64 mx-auto rounded-lg object-contain"
                        />
                        <p className="text-sm text-[#6A756C]">{selectedImage?.name}</p>
                      </div>
                    ) : (
                      <>
                        <div className="w-16 h-16 bg-[#2D5A27]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Upload className="w-8 h-8 text-[#2D5A27]" />
                        </div>
                        <p className="text-[#3A4A3E] font-medium mb-2">{t('dragDrop')}</p>
                        <p className="text-sm text-[#6A756C]">PNG, JPG, WEBP</p>
                      </>
                    )}
                  </div>

                  <div className="flex gap-3 mt-6">
                    {imagePreview && (
                      <Button
                        variant="outline"
                        onClick={clearImage}
                        className="flex-1 border-[#DEDBD0] text-[#6A756C]"
                        data-testid="clear-image-btn"
                      >
                        {language === 'te' ? 'క్లియర్' : 'Clear'}
                      </Button>
                    )}
                    <Button
                      onClick={handleAnalyze}
                      disabled={!selectedImage || analyzing || !hasActiveSubscription()}
                      className="flex-1 bg-[#2D5A27] hover:bg-[#22451E] text-white"
                      data-testid="analyze-btn"
                    >
                      {analyzing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          {t('analyzing')}
                        </>
                      ) : (
                        <>
                          <Camera className="w-4 h-4 mr-2" />
                          {language === 'te' ? 'విశ్లేషించు' : 'Analyze'}
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Results Section */}
              <Card className="bg-white border-[#DEDBD0]" data-testid="results-card">
                <CardHeader>
                  <CardTitle className="text-[#1A2E1E]">{t('diagnosisResult')}</CardTitle>
                </CardHeader>
                <CardContent>
                  {diagnosis ? (
                    <div className="prose prose-sm max-w-none" data-testid="diagnosis-result">
                      <div className="bg-[#F7F6F2] p-4 rounded-lg whitespace-pre-wrap text-[#3A4A3E] text-sm leading-relaxed">
                        {diagnosis}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-[#6A756C]">
                      <Leaf className="w-16 h-16 mx-auto mb-4 text-[#DEDBD0]" />
                      <p>
                        {language === 'te' 
                          ? 'చిత్రాన్ని అప్‌లోడ్ చేసి విశ్లేషణ ప్రారంభించండి'
                          : 'Upload an image to start diagnosis'}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="history">
            <Card className="bg-white border-[#DEDBD0]" data-testid="history-card">
              <CardHeader>
                <CardTitle className="text-[#1A2E1E]">{t('diagnosisHistory')}</CardTitle>
              </CardHeader>
              <CardContent>
                {loadingHistory ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-[#2D5A27]" />
                  </div>
                ) : history.length > 0 ? (
                  <div className="space-y-4">
                    {history.map((item, index) => (
                      <div key={item.id || index} className="border border-[#DEDBD0] rounded-lg p-4" data-testid={`history-item-${index}`}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-[#6A756C]">
                            {new Date(item.created_at).toLocaleDateString()} {new Date(item.created_at).toLocaleTimeString()}
                          </span>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            item.language === 'te' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {item.language === 'te' ? 'తెలుగు' : 'English'}
                          </span>
                        </div>
                        <div className="bg-[#F7F6F2] p-3 rounded text-sm text-[#3A4A3E] whitespace-pre-wrap max-h-48 overflow-y-auto">
                          {item.diagnosis}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-[#6A756C]">
                    <History className="w-16 h-16 mx-auto mb-4 text-[#DEDBD0]" />
                    <p>{t('noDiagnosis')}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
