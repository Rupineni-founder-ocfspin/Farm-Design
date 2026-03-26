import React, { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { User, Phone, Building2, MapPin, Sprout, Plus, Trash2, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';

export function ProfilePage() {
  const { t, language } = useLanguage();
  const { user, updateProfile } = useAuth();
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState(user?.name || '');
  const [bankDetails, setBankDetails] = useState(user?.bank_details || {
    account_number: '',
    ifsc_code: '',
    account_holder_name: ''
  });
  const [landDetails, setLandDetails] = useState(user?.land_details || []);
  const [previousCrops, setPreviousCrops] = useState(user?.previous_crops || []);

  const cropCategories = [
    { value: 'grains', label: language === 'te' ? 'ధాన్యాలు' : 'Grains' },
    { value: 'cereals', label: language === 'te' ? 'తృణధాన్యాలు' : 'Cereals' },
    { value: 'pulses', label: language === 'te' ? 'పప్పులు' : 'Pulses' },
    { value: 'millets', label: language === 'te' ? 'చిరుధాన్యాలు' : 'Millets' },
    { value: 'oil_seeds', label: language === 'te' ? 'నూనె గింజలు' : 'Oil Seeds' },
    { value: 'vegetables', label: language === 'te' ? 'కూరగాయలు' : 'Vegetables' },
    { value: 'fruits', label: language === 'te' ? 'పండ్లు' : 'Fruits' },
    { value: 'flowers', label: language === 'te' ? 'పూల పంటలు' : 'Flower Crops' },
    { value: 'other', label: language === 'te' ? 'ఇతరాలు' : 'Other' }
  ];

  const farmingMethods = [
    { value: 'natural', label: language === 'te' ? 'సహజ' : 'Natural' },
    { value: 'organic', label: language === 'te' ? 'సేంద్రీయ' : 'Organic' },
    { value: 'chemical', label: language === 'te' ? 'రసాయన' : 'Chemical' }
  ];

  const addLand = () => {
    setLandDetails([...landDetails, { survey_number: '', extent_acres: '', land_type: 'dry' }]);
  };

  const removeLand = (index) => {
    setLandDetails(landDetails.filter((_, i) => i !== index));
  };

  const updateLand = (index, field, value) => {
    const updated = [...landDetails];
    updated[index][field] = value;
    setLandDetails(updated);
  };

  const addCrop = () => {
    setPreviousCrops([...previousCrops, { category: '', crop_name: '', farming_method: 'organic' }]);
  };

  const removeCrop = (index) => {
    setPreviousCrops(previousCrops.filter((_, i) => i !== index));
  };

  const updateCrop = (index, field, value) => {
    const updated = [...previousCrops];
    updated[index][field] = value;
    setPreviousCrops(updated);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await updateProfile({
        name,
        bank_details: bankDetails.account_number ? bankDetails : null,
        land_details: landDetails.filter(l => l.survey_number && l.extent_acres),
        previous_crops: previousCrops.filter(c => c.category && c.crop_name)
      });
      toast.success(language === 'te' ? 'ప్రొఫైల్ అప్‌డేట్ చేయబడింది!' : 'Profile updated!');
    } catch (error) {
      toast.error(error.response?.data?.detail || (language === 'te' ? 'అప్‌డేట్ విఫలమైంది' : 'Update failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] py-8" data-testid="profile-page">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-[#1A2E1E] mb-8">{t('profile')}</h1>

        <div className="space-y-6">
          {/* Basic Info */}
          <Card className="bg-white border-[#DEDBD0]" data-testid="basic-info-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#1A2E1E]">
                <User className="w-5 h-5 text-[#2D5A27]" />
                {language === 'te' ? 'ప్రాథమిక సమాచారం' : 'Basic Information'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[#3A4A3E]">{t('name')}</Label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-[#F7F6F2] border-[#DEDBD0]"
                    data-testid="profile-name-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#3A4A3E]">{t('mobileNumber')}</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6A756C]" />
                    <Input
                      value={user?.mobile}
                      disabled
                      className="pl-10 bg-[#DEDBD0]/50 border-[#DEDBD0] text-[#6A756C]"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Bank Details */}
          <Card className="bg-white border-[#DEDBD0]" data-testid="bank-details-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#1A2E1E]">
                <Building2 className="w-5 h-5 text-[#2D5A27]" />
                {t('bankDetails')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-[#6A756C]">
                {language === 'te' ? 'భవిష్యత్తు పంట విక్రయ చెల్లింపుల కోసం' : 'For future crop sale payments'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-[#3A4A3E]">{t('accountHolderName')}</Label>
                  <Input
                    value={bankDetails.account_holder_name || ''}
                    onChange={(e) => setBankDetails({...bankDetails, account_holder_name: e.target.value})}
                    className="bg-[#F7F6F2] border-[#DEDBD0]"
                    data-testid="bank-holder-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#3A4A3E]">{t('accountNumber')}</Label>
                  <Input
                    value={bankDetails.account_number || ''}
                    onChange={(e) => setBankDetails({...bankDetails, account_number: e.target.value})}
                    className="bg-[#F7F6F2] border-[#DEDBD0]"
                    data-testid="bank-account-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#3A4A3E]">{t('ifscCode')}</Label>
                  <Input
                    value={bankDetails.ifsc_code || ''}
                    onChange={(e) => setBankDetails({...bankDetails, ifsc_code: e.target.value.toUpperCase()})}
                    className="bg-[#F7F6F2] border-[#DEDBD0]"
                    data-testid="bank-ifsc-input"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Land Details */}
          <Card className="bg-white border-[#DEDBD0]" data-testid="land-details-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#1A2E1E]">
                <MapPin className="w-5 h-5 text-[#2D5A27]" />
                {t('landDetails')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {landDetails.map((land, index) => (
                <div key={index} className="p-4 bg-[#F7F6F2] rounded-lg space-y-3 relative">
                  <button
                    onClick={() => removeLand(index)}
                    className="absolute top-2 right-2 text-red-500 hover:text-red-700"
                    data-testid={`remove-land-${index}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-[#6A756C]">{t('surveyNumber')}</Label>
                      <Input
                        value={land.survey_number}
                        onChange={(e) => updateLand(index, 'survey_number', e.target.value)}
                        className="h-9 text-sm bg-white border-[#DEDBD0]"
                        data-testid={`land-survey-${index}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-[#6A756C]">{t('extentAcres')}</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={land.extent_acres}
                        onChange={(e) => updateLand(index, 'extent_acres', e.target.value)}
                        className="h-9 text-sm bg-white border-[#DEDBD0]"
                        data-testid={`land-extent-${index}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-[#6A756C]">{t('landType')}</Label>
                      <Select value={land.land_type} onValueChange={(v) => updateLand(index, 'land_type', v)}>
                        <SelectTrigger className="h-9 bg-white border-[#DEDBD0]" data-testid={`land-type-${index}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="wet">{t('wetLand')}</SelectItem>
                          <SelectItem value="dry">{t('dryLand')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={addLand}
                className="w-full border-dashed border-[#2D5A27] text-[#2D5A27] hover:bg-[#2D5A27]/5"
                data-testid="add-land-btn"
              >
                <Plus className="w-4 h-4 mr-2" />
                {t('addLand')}
              </Button>
            </CardContent>
          </Card>

          {/* Previous Crops */}
          <Card className="bg-white border-[#DEDBD0]" data-testid="previous-crops-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#1A2E1E]">
                <Sprout className="w-5 h-5 text-[#2D5A27]" />
                {t('previousCrops')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {previousCrops.map((crop, index) => (
                <div key={index} className="p-4 bg-[#F7F6F2] rounded-lg space-y-3 relative">
                  <button
                    onClick={() => removeCrop(index)}
                    className="absolute top-2 right-2 text-red-500 hover:text-red-700"
                    data-testid={`remove-crop-${index}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-[#6A756C]">{t('cropCategory')}</Label>
                      <Select value={crop.category} onValueChange={(v) => updateCrop(index, 'category', v)}>
                        <SelectTrigger className="h-9 bg-white border-[#DEDBD0]" data-testid={`crop-category-${index}`}>
                          <SelectValue placeholder={language === 'te' ? 'వర్గం' : 'Category'} />
                        </SelectTrigger>
                        <SelectContent>
                          {cropCategories.map((cat) => (
                            <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-[#6A756C]">{t('cropName')}</Label>
                      <Input
                        value={crop.crop_name}
                        onChange={(e) => updateCrop(index, 'crop_name', e.target.value)}
                        className="h-9 text-sm bg-white border-[#DEDBD0]"
                        data-testid={`crop-name-${index}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-[#6A756C]">{t('farmingMethod')}</Label>
                      <Select value={crop.farming_method} onValueChange={(v) => updateCrop(index, 'farming_method', v)}>
                        <SelectTrigger className="h-9 bg-white border-[#DEDBD0]" data-testid={`crop-method-${index}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {farmingMethods.map((method) => (
                            <SelectItem key={method.value} value={method.value}>{method.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={addCrop}
                className="w-full border-dashed border-[#2D5A27] text-[#2D5A27] hover:bg-[#2D5A27]/5"
                data-testid="add-crop-btn"
              >
                <Plus className="w-4 h-4 mr-2" />
                {t('addCrop')}
              </Button>
            </CardContent>
          </Card>

          {/* Save Button */}
          <Button
            onClick={handleSave}
            disabled={loading}
            className="w-full bg-[#2D5A27] hover:bg-[#22451E] text-white py-6 text-lg font-semibold"
            data-testid="save-profile-btn"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                {language === 'te' ? 'సేవ్ చేస్తోంది...' : 'Saving...'}
              </>
            ) : (
              <>
                <Save className="w-5 h-5 mr-2" />
                {t('saveProfile')}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
