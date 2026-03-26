import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import axios from 'axios';
import { MessageCircle, Loader2, AlertCircle, Clock, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function ConsultationPage() {
  const { t, language } = useLanguage();
  const { token, hasActiveSubscription } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  
  const [formData, setFormData] = useState({
    crop_type: '',
    extent_acres: '',
    issue_description: '',
    preferred_language: language
  });

  useEffect(() => {
    if (hasActiveSubscription()) {
      fetchRequests();
    } else {
      setLoadingRequests(false);
    }
  }, []);

  const fetchRequests = async () => {
    try {
      const response = await axios.get(`${API}/consultation/requests`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRequests(response.data);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
    } finally {
      setLoadingRequests(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!hasActiveSubscription()) {
      toast.error(t('subscriptionRequired'));
      return;
    }

    if (!formData.crop_type || !formData.extent_acres || !formData.issue_description) {
      toast.error(language === 'te' ? 'దయచేసి అన్ని ఫీల్డ్‌లను పూరించండి' : 'Please fill all fields');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/consultation/request`, {
        ...formData,
        extent_acres: parseFloat(formData.extent_acres)
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success(language === 'te' ? 'అభ్యర్థన సమర్పించబడింది!' : 'Request submitted!');
      setFormData({
        crop_type: '',
        extent_acres: '',
        issue_description: '',
        preferred_language: language
      });
      fetchRequests();
    } catch (error) {
      toast.error(error.response?.data?.detail || (language === 'te' ? 'అభ్యర్థన విఫలమైంది' : 'Request failed'));
    } finally {
      setLoading(false);
    }
  };

  const cropTypes = [
    { value: 'rice', label: language === 'te' ? 'వరి' : 'Rice' },
    { value: 'wheat', label: language === 'te' ? 'గోధుమ' : 'Wheat' },
    { value: 'cotton', label: language === 'te' ? 'పత్తి' : 'Cotton' },
    { value: 'sugarcane', label: language === 'te' ? 'చెరకు' : 'Sugarcane' },
    { value: 'chilli', label: language === 'te' ? 'మిరప' : 'Chilli' },
    { value: 'tomato', label: language === 'te' ? 'టమాటా' : 'Tomato' },
    { value: 'onion', label: language === 'te' ? 'ఉల్లిపాయ' : 'Onion' },
    { value: 'groundnut', label: language === 'te' ? 'వేరుశెనగ' : 'Groundnut' },
    { value: 'maize', label: language === 'te' ? 'మొక్కజొన్న' : 'Maize' },
    { value: 'vegetables', label: language === 'te' ? 'కూరగాయలు' : 'Vegetables' },
    { value: 'fruits', label: language === 'te' ? 'పండ్లు' : 'Fruits' },
    { value: 'bamboo', label: language === 'te' ? 'వెదురు' : 'Bamboo' },
    { value: 'other', label: language === 'te' ? 'ఇతరాలు' : 'Other' }
  ];

  return (
    <div className="min-h-screen bg-[#F7F6F2] py-8" data-testid="consultation-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1A2E1E] mb-4">
            {language === 'te' ? 'ప్రీమియం సంప్రదింపు' : 'Premium Consultation'}
          </h1>
          <p className="text-[#6A756C] text-lg max-w-2xl mx-auto">
            {language === 'te' 
              ? 'వ్యక్తిగత సంప్రదింపు కోసం అభ్యర్థన - పంట మరియు విస్తీర్ణం ఆధారంగా'
              : 'Request personal consultation - based on crop and extent'}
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
                    ? 'ప్రీమియం సంప్రదింపు సేవను ఉపయోగించడానికి సభ్యత్వం అవసరం'
                    : 'Subscription required to use premium consultation service'}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Request Form */}
          <Card className="bg-white border-[#DEDBD0]" data-testid="consultation-form-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#1A2E1E]">
                <MessageCircle className="w-5 h-5 text-[#2D5A27]" />
                {t('requestConsultation')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[#3A4A3E]">{t('cropType')} *</Label>
                  <Select 
                    value={formData.crop_type} 
                    onValueChange={(v) => setFormData({...formData, crop_type: v})}
                  >
                    <SelectTrigger className="bg-[#F7F6F2] border-[#DEDBD0]" data-testid="crop-type-select">
                      <SelectValue placeholder={language === 'te' ? 'పంట ఎంచుకోండి' : 'Select crop'} />
                    </SelectTrigger>
                    <SelectContent>
                      {cropTypes.map((crop) => (
                        <SelectItem key={crop.value} value={crop.value}>{crop.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-[#3A4A3E]">{t('extentAcres')} *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.extent_acres}
                    onChange={(e) => setFormData({...formData, extent_acres: e.target.value})}
                    placeholder={language === 'te' ? 'ఎకరాలలో విస్తీర్ణం' : 'Extent in acres'}
                    className="bg-[#F7F6F2] border-[#DEDBD0]"
                    data-testid="extent-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-[#3A4A3E]">{t('issueDescription')} *</Label>
                  <Textarea
                    value={formData.issue_description}
                    onChange={(e) => setFormData({...formData, issue_description: e.target.value})}
                    placeholder={language === 'te' 
                      ? 'మీ సమస్యను వివరంగా వివరించండి...'
                      : 'Describe your issue in detail...'}
                    rows={5}
                    className="bg-[#F7F6F2] border-[#DEDBD0] resize-none"
                    data-testid="issue-textarea"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-[#3A4A3E]">{t('preferredLanguage')}</Label>
                  <Select 
                    value={formData.preferred_language} 
                    onValueChange={(v) => setFormData({...formData, preferred_language: v})}
                  >
                    <SelectTrigger className="bg-[#F7F6F2] border-[#DEDBD0]" data-testid="language-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="te">తెలుగు</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  type="submit"
                  disabled={loading || !hasActiveSubscription()}
                  className="w-full bg-[#2D5A27] hover:bg-[#22451E] text-white py-3"
                  data-testid="submit-consultation-btn"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      {language === 'te' ? 'సమర్పిస్తోంది...' : 'Submitting...'}
                    </>
                  ) : (
                    t('submit')
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Request History */}
          <Card className="bg-white border-[#DEDBD0]" data-testid="consultation-history-card">
            <CardHeader>
              <CardTitle className="text-[#1A2E1E]">{t('consultationHistory')}</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingRequests ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-[#2D5A27]" />
                </div>
              ) : requests.length > 0 ? (
                <div className="space-y-4">
                  {requests.map((request, index) => (
                    <div key={request.id || index} className="border border-[#DEDBD0] rounded-lg p-4" data-testid={`consultation-item-${index}`}>
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-semibold text-[#1A2E1E] capitalize">{request.crop_type}</span>
                        <span className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
                          request.status === 'pending' 
                            ? 'bg-yellow-100 text-yellow-700' 
                            : 'bg-green-100 text-green-700'
                        }`}>
                          {request.status === 'pending' ? (
                            <><Clock className="w-3 h-3" /> {t('pending')}</>
                          ) : (
                            <><CheckCircle className="w-3 h-3" /> {t('completed')}</>
                          )}
                        </span>
                      </div>
                      <p className="text-sm text-[#6A756C] mb-2">
                        {request.extent_acres} {language === 'te' ? 'ఎకరాలు' : 'acres'}
                      </p>
                      <p className="text-sm text-[#3A4A3E] line-clamp-2">{request.issue_description}</p>
                      <p className="text-xs text-[#6A756C] mt-2">
                        {new Date(request.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-[#6A756C]">
                  <MessageCircle className="w-16 h-16 mx-auto mb-4 text-[#DEDBD0]" />
                  <p>{language === 'te' ? 'ఇంకా అభ్యర్థనలు లేవు' : 'No requests yet'}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
