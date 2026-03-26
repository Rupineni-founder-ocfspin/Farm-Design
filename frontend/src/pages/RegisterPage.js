import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Leaf, Phone, Lock, Eye, EyeOff, Loader2, User, Plus, Trash2, Building2, MapPin, Sprout } from 'lucide-react';
import { toast } from 'sonner';

export function RegisterPage() {
  const { t, language } = useLanguage();
  const { register } = useAuth();
  const navigate = useNavigate();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Step 1: Basic Info
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Step 2: Bank Details
  const [bankDetails, setBankDetails] = useState({
    account_number: '',
    ifsc_code: '',
    account_holder_name: ''
  });

  // Step 3: Land Details
  const [landDetails, setLandDetails] = useState([
    { survey_number: '', extent_acres: '', land_type: 'dry' }
  ]);

  // Step 4: Previous Crops
  const [previousCrops, setPreviousCrops] = useState([]);

  const cropCategories = [
    { value: 'grains', label: language === 'te' ? 'ధాన్యాలు' : 'Grains' },
    { value: 'cereals', label: language === 'te' ? 'తృణధాన్యాలు' : 'Cereals' },
    { value: 'pulses', label: language === 'te' ? 'పప్పులు' : 'Pulses' },
    { value: 'millets', label: language === 'te' ? 'చిరుధాన్యాలు' : 'Millets' },
    { value: 'oil_seeds', label: language === 'te' ? 'నూనె గింజలు' : 'Oil Seeds' },
    { value: 'vegetables', label: language === 'te' ? 'కూరగాయలు' : 'Vegetables' },
    { value: 'fruits', label: language === 'te' ? 'పండ్లు' : 'Fruits' },
    { value: 'flowers', label: language === 'te' ? 'పూల పంటలు' : 'Flower Crops' },
    { value: 'other', label: language === 'te' ? 'ఇతరాలు (చెరకు)' : 'Other (Sugarcane, etc.)' }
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

  const validateStep = () => {
    if (step === 1) {
      if (!name || !mobile || !password || !confirmPassword) {
        toast.error('Please fill all required fields');
        return false;
      }
      if (mobile.length !== 10) {
        toast.error('Mobile number must be 10 digits');
        return false;
      }
      if (password !== confirmPassword) {
        toast.error('Passwords do not match');
        return false;
      }
      if (password.length < 6) {
        toast.error('Password must be at least 6 characters');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep()) {
      setStep(step + 1);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const data = {
        name,
        mobile,
        password,
        bank_details: bankDetails.account_number ? bankDetails : null,
        land_details: landDetails.filter(l => l.survey_number && l.extent_acres),
        previous_crops: previousCrops.filter(c => c.category && c.crop_name)
      };

      await register(data);
      toast.success(language === 'te' ? 'నమోదు విజయవంతం!' : 'Registration successful!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] py-8 px-4" data-testid="register-page">
      <div className="max-w-2xl mx-auto">
        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          {[1, 2, 3, 4].map((s) => (
            <React.Fragment key={s}>
              <div 
                className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all
                  ${step >= s ? 'bg-[#2D5A27] text-white' : 'bg-[#DEDBD0] text-[#6A756C]'}`}
              >
                {s}
              </div>
              {s < 4 && (
                <div className={`w-12 h-1 ${step > s ? 'bg-[#2D5A27]' : 'bg-[#DEDBD0]'}`} />
              )}
            </React.Fragment>
          ))}
        </div>

        <Card className="bg-white border-[#DEDBD0] shadow-lg">
          <CardHeader className="text-center pb-2">
            <div className="flex justify-center mb-4">
              <div className="w-14 h-14 bg-[#2D5A27] rounded-xl flex items-center justify-center">
                <Leaf className="w-8 h-8 text-white" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold text-[#1A2E1E]">{t('registerTitle')}</CardTitle>
            <CardDescription className="text-[#6A756C]">
              {step === 1 && (language === 'te' ? 'ప్రాథమిక సమాచారం' : 'Basic Information')}
              {step === 2 && t('bankDetails')}
              {step === 3 && t('landDetails')}
              {step === 4 && t('previousCrops')}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Step 1: Basic Info */}
            {step === 1 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-[#3A4A3E]">{t('name')} *</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6A756C]" />
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={language === 'te' ? 'మీ పేరు' : 'Your name'}
                      className="pl-10 bg-[#F7F6F2] border-[#DEDBD0]"
                      data-testid="register-name-input"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="mobile" className="text-[#3A4A3E]">{t('mobileNumber')} *</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6A756C]" />
                    <Input
                      id="mobile"
                      type="tel"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="9876543210"
                      className="pl-10 bg-[#F7F6F2] border-[#DEDBD0]"
                      data-testid="register-mobile-input"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-[#3A4A3E]">{t('password')} *</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6A756C]" />
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pl-10 pr-10 bg-[#F7F6F2] border-[#DEDBD0]"
                      data-testid="register-password-input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6A756C]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-[#3A4A3E]">{t('confirmPassword')} *</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6A756C]" />
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pl-10 bg-[#F7F6F2] border-[#DEDBD0]"
                      data-testid="register-confirm-password-input"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Step 2: Bank Details */}
            {step === 2 && (
              <>
                <p className="text-sm text-[#6A756C] mb-4">
                  {language === 'te' ? 'భవిష్యత్తు పంట విక్రయ చెల్లింపుల కోసం (ఐచ్ఛికం)' : 'For future crop sale payments (Optional)'}
                </p>
                <div className="space-y-2">
                  <Label className="text-[#3A4A3E]">{t('accountHolderName')}</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6A756C]" />
                    <Input
                      value={bankDetails.account_holder_name}
                      onChange={(e) => setBankDetails({...bankDetails, account_holder_name: e.target.value})}
                      placeholder={language === 'te' ? 'ఖాతాదారు పేరు' : 'Account holder name'}
                      className="pl-10 bg-[#F7F6F2] border-[#DEDBD0]"
                      data-testid="register-account-holder-input"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[#3A4A3E]">{t('accountNumber')}</Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6A756C]" />
                    <Input
                      value={bankDetails.account_number}
                      onChange={(e) => setBankDetails({...bankDetails, account_number: e.target.value})}
                      placeholder="XXXXXXXXXXXX"
                      className="pl-10 bg-[#F7F6F2] border-[#DEDBD0]"
                      data-testid="register-account-number-input"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[#3A4A3E]">{t('ifscCode')}</Label>
                  <Input
                    value={bankDetails.ifsc_code}
                    onChange={(e) => setBankDetails({...bankDetails, ifsc_code: e.target.value.toUpperCase()})}
                    placeholder="SBIN0001234"
                    className="bg-[#F7F6F2] border-[#DEDBD0]"
                    data-testid="register-ifsc-input"
                  />
                </div>
              </>
            )}

            {/* Step 3: Land Details */}
            {step === 3 && (
              <>
                <p className="text-sm text-[#6A756C] mb-4">
                  {language === 'te' ? 'మీ భూమి వివరాలను జోడించండి' : 'Add your land details'}
                </p>
                {landDetails.map((land, index) => (
                  <div key={index} className="p-4 bg-[#F7F6F2] rounded-lg space-y-3 relative">
                    {index > 0 && (
                      <button
                        onClick={() => removeLand(index)}
                        className="absolute top-2 right-2 text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs text-[#6A756C]">{t('surveyNumber')}</Label>
                        <div className="relative">
                          <MapPin className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-[#6A756C]" />
                          <Input
                            value={land.survey_number}
                            onChange={(e) => updateLand(index, 'survey_number', e.target.value)}
                            placeholder="123/A"
                            className="pl-7 h-9 text-sm bg-white border-[#DEDBD0]"
                            data-testid={`land-survey-${index}`}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-[#6A756C]">{t('extentAcres')}</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={land.extent_acres}
                          onChange={(e) => updateLand(index, 'extent_acres', e.target.value)}
                          placeholder="2.5"
                          className="h-9 text-sm bg-white border-[#DEDBD0]"
                          data-testid={`land-extent-${index}`}
                        />
                      </div>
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
              </>
            )}

            {/* Step 4: Previous Crops */}
            {step === 4 && (
              <>
                <p className="text-sm text-[#6A756C] mb-4">
                  {language === 'te' ? 'మీ గత పంటల వివరాలు (ఐచ్ఛికం)' : 'Your previous crop details (Optional)'}
                </p>
                {previousCrops.map((crop, index) => (
                  <div key={index} className="p-4 bg-[#F7F6F2] rounded-lg space-y-3 relative">
                    <button
                      onClick={() => removeCrop(index)}
                      className="absolute top-2 right-2 text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="space-y-1">
                      <Label className="text-xs text-[#6A756C]">{t('cropCategory')}</Label>
                      <Select value={crop.category} onValueChange={(v) => updateCrop(index, 'category', v)}>
                        <SelectTrigger className="h-9 bg-white border-[#DEDBD0]" data-testid={`crop-category-${index}`}>
                          <SelectValue placeholder={language === 'te' ? 'వర్గం ఎంచుకోండి' : 'Select category'} />
                        </SelectTrigger>
                        <SelectContent>
                          {cropCategories.map((cat) => (
                            <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs text-[#6A756C]">{t('cropName')}</Label>
                        <div className="relative">
                          <Sprout className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-[#6A756C]" />
                          <Input
                            value={crop.crop_name}
                            onChange={(e) => updateCrop(index, 'crop_name', e.target.value)}
                            placeholder={language === 'te' ? 'పంట పేరు' : 'Crop name'}
                            className="pl-7 h-9 text-sm bg-white border-[#DEDBD0]"
                            data-testid={`crop-name-${index}`}
                          />
                        </div>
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
              </>
            )}

            {/* Navigation Buttons */}
            <div className="flex gap-3 pt-4">
              {step > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(step - 1)}
                  className="flex-1 border-[#DEDBD0] text-[#3A4A3E]"
                  data-testid="register-back-btn"
                >
                  {language === 'te' ? 'వెనుకకు' : 'Back'}
                </Button>
              )}
              {step < 4 ? (
                <Button
                  type="button"
                  onClick={handleNext}
                  className="flex-1 bg-[#2D5A27] hover:bg-[#22451E] text-white"
                  data-testid="register-next-btn"
                >
                  {language === 'te' ? 'తదుపరి' : 'Next'}
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex-1 bg-[#2D5A27] hover:bg-[#22451E] text-white"
                  data-testid="register-submit-btn"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  {t('register')}
                </Button>
              )}
            </div>

            {step === 1 && (
              <p className="text-center text-[#6A756C] text-sm">
                {t('hasAccount')}{' '}
                <Link to="/login" className="text-[#2D5A27] font-semibold hover:underline" data-testid="login-link">
                  {t('login')}
                </Link>
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
