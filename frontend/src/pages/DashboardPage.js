import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { 
  Sprout, Bug, HeartPulse, FlaskConical, Camera, MessageCircle, 
  Crown, AlertCircle, ArrowRight, MapPin, Leaf, Beaker
} from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function DashboardPage() {
  const { t, language } = useLanguage();
  const { user, token, hasActiveSubscription, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [plans, setPlans] = useState(null);
  const [loadingPlan, setLoadingPlan] = useState(null);

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const response = await axios.get(`${API}/subscriptions/plans`);
      setPlans(response.data);
    } catch (error) {
      console.error('Failed to fetch plans:', error);
    }
  };

  const handleSubscribe = async (planType) => {
    setLoadingPlan(planType);
    try {
      const response = await axios.post(
        `${API}/subscriptions/create-order`,
        { plan_type: planType },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const { order_id, amount, key_id } = response.data;

      // For demo mode or if Razorpay is not loaded
      if (order_id.startsWith('order_demo_') || !window.Razorpay) {
        // Simulate payment success for demo
        await axios.post(
          `${API}/subscriptions/verify-payment`,
          {
            razorpay_order_id: order_id,
            razorpay_payment_id: `pay_demo_${Date.now()}`,
            razorpay_signature: 'demo_signature'
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success(language === 'te' ? 'సభ్యత్వం సక్రియం చేయబడింది!' : 'Subscription activated!');
        refreshProfile();
        return;
      }

      // Real Razorpay integration
      const options = {
        key: key_id,
        amount: amount,
        currency: 'INR',
        name: 'OCF-SPIN',
        description: planType === 'group_classes' ? 'Group Classes Subscription' : 'Carbon Credits Program',
        order_id: order_id,
        handler: async (response) => {
          try {
            await axios.post(
              `${API}/subscriptions/verify-payment`,
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              },
              { headers: { Authorization: `Bearer ${token}` } }
            );
            toast.success(language === 'te' ? 'చెల్లింపు విజయవంతం!' : 'Payment successful!');
            refreshProfile();
          } catch (error) {
            toast.error('Payment verification failed');
          }
        },
        prefill: {
          name: user?.name,
          contact: user?.mobile
        },
        theme: {
          color: '#2D5A27'
        }
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create order');
    } finally {
      setLoadingPlan(null);
    }
  };

  const quickLinks = [
    { icon: Sprout, label: t('seeds'), path: '/seeds', color: 'bg-green-100 text-green-700' },
    { icon: Bug, label: t('pests'), path: '/pests', color: 'bg-orange-100 text-orange-700' },
    { icon: HeartPulse, label: t('infections'), path: '/infections', color: 'bg-red-100 text-red-700' },
    { icon: FlaskConical, label: t('nutrients'), path: '/nutrients', color: 'bg-blue-100 text-blue-700' },
    { icon: Camera, label: t('diagnosis'), path: '/diagnosis', color: 'bg-purple-100 text-purple-700' },
    { icon: Beaker, label: language === 'te' ? 'నేల గణన' : 'Soil Calc', path: '/soil-calculator', color: 'bg-amber-100 text-amber-700' },
    { icon: MessageCircle, label: t('consultation'), path: '/consultation', color: 'bg-teal-100 text-teal-700' },
  ];

  const totalAcres = user?.land_details?.reduce((sum, land) => sum + parseFloat(land.extent_acres || 0), 0) || 0;

  return (
    <div className="min-h-screen bg-[#F7F6F2] py-8" data-testid="dashboard-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#1A2E1E]">
            {language === 'te' ? `స్వాగతం, ${user?.name}!` : `Welcome, ${user?.name}!`}
          </h1>
          <p className="text-[#6A756C] mt-1">
            {language === 'te' ? 'మీ వ్యవసాయ డాష్‌బోర్డ్' : 'Your farming dashboard'}
          </p>
        </div>

        {/* Subscription Status */}
        {!hasActiveSubscription() && (
          <Card className="mb-8 bg-[#D2691E]/10 border-[#D2691E]/30" data-testid="subscription-alert">
            <CardContent className="flex items-center gap-4 p-6">
              <AlertCircle className="w-8 h-8 text-[#D2691E]" />
              <div className="flex-1">
                <h3 className="font-semibold text-[#1A2E1E]">
                  {language === 'te' ? 'సభ్యత్వం అవసరం' : 'Subscription Required'}
                </h3>
                <p className="text-sm text-[#6A756C]">
                  {language === 'te' 
                    ? 'AI రోగనిర్ధారణ మరియు సంప్రదింపు సేవలను యాక్సెస్ చేయడానికి సబ్‌స్క్రైబ్ చేయండి'
                    : 'Subscribe to access AI diagnosis and consultation services'}
                </p>
              </div>
              <Button 
                onClick={() => document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' })}
                className="bg-[#D2691E] hover:bg-[#B05819] text-white"
              >
                {t('subscribe')}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Active Subscription Badge */}
        {hasActiveSubscription() && (
          <Card className="mb-8 bg-[#2D5A27]/10 border-[#2D5A27]/30" data-testid="subscription-active">
            <CardContent className="flex items-center gap-4 p-6">
              <Crown className="w-8 h-8 text-[#2D5A27]" />
              <div className="flex-1">
                <h3 className="font-semibold text-[#1A2E1E] flex items-center gap-2">
                  {t('active')} 
                  <span className="text-[#2D5A27]">
                    {user?.subscription?.plan === 'group_classes' ? t('groupClasses') : ''}
                    {user?.carbon_credits_enrolled ? t('carbonCredits') : ''}
                  </span>
                </h3>
                {user?.subscription?.expires_at && (
                  <p className="text-sm text-[#6A756C]">
                    {t('expiresOn')}: {new Date(user.subscription.expires_at).toLocaleDateString()}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Farm Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-white border-[#DEDBD0]" data-testid="farm-overview-lands">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#2D5A27]/10 rounded-xl flex items-center justify-center">
                  <MapPin className="w-6 h-6 text-[#2D5A27]" />
                </div>
                <div>
                  <p className="text-sm text-[#6A756C]">{t('landDetails')}</p>
                  <p className="text-2xl font-bold text-[#1A2E1E]">{user?.land_details?.length || 0}</p>
                  <p className="text-xs text-[#6A756C]">{language === 'te' ? 'సర్వే నంబర్లు' : 'Survey Numbers'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-[#DEDBD0]" data-testid="farm-overview-acres">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#D2691E]/10 rounded-xl flex items-center justify-center">
                  <Leaf className="w-6 h-6 text-[#D2691E]" />
                </div>
                <div>
                  <p className="text-sm text-[#6A756C]">{language === 'te' ? 'మొత్తం విస్తీర్ణం' : 'Total Area'}</p>
                  <p className="text-2xl font-bold text-[#1A2E1E]">{totalAcres.toFixed(2)}</p>
                  <p className="text-xs text-[#6A756C]">{language === 'te' ? 'ఎకరాలు' : 'Acres'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-[#DEDBD0]" data-testid="farm-overview-crops">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#E4A142]/10 rounded-xl flex items-center justify-center">
                  <Sprout className="w-6 h-6 text-[#E4A142]" />
                </div>
                <div>
                  <p className="text-sm text-[#6A756C]">{t('previousCrops')}</p>
                  <p className="text-2xl font-bold text-[#1A2E1E]">{user?.previous_crops?.length || 0}</p>
                  <p className="text-xs text-[#6A756C]">{language === 'te' ? 'పంటలు నమోదు' : 'Crops Recorded'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Links */}
        <Card className="mb-8 bg-white border-[#DEDBD0]" data-testid="quick-links">
          <CardHeader>
            <CardTitle className="text-[#1A2E1E]">
              {language === 'te' ? 'త్వరిత లింక్‌లు' : 'Quick Links'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {quickLinks.map((link, index) => (
                <button
                  key={index}
                  onClick={() => navigate(link.path)}
                  className="flex flex-col items-center gap-3 p-4 rounded-xl hover:bg-[#F7F6F2] transition-colors group"
                  data-testid={`quick-link-${link.path.slice(1)}`}
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${link.color} group-hover:scale-110 transition-transform`}>
                    <link.icon className="w-6 h-6" />
                  </div>
                  <span className="text-sm font-medium text-[#3A4A3E]">{link.label}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Subscription Plans */}
        {!hasActiveSubscription() && plans && (
          <div id="plans" className="mb-8">
            <h2 className="text-2xl font-bold text-[#1A2E1E] mb-6">{t('subscriptionPlans')}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Group Classes */}
              <Card className="bg-white border-[#DEDBD0] hover:shadow-lg transition-shadow" data-testid="plan-group-classes">
                <CardContent className="p-8">
                  <h3 className="text-xl font-bold text-[#1A2E1E] mb-2">
                    {language === 'te' ? plans.group_classes.name_te : plans.group_classes.name}
                  </h3>
                  <div className="mb-6">
                    <span className="text-4xl font-black text-[#2D5A27]">₹2,500</span>
                    <span className="text-[#6A756C] ml-2">{t('perYear')}</span>
                  </div>
                  <ul className="space-y-3 mb-8">
                    {(language === 'te' ? plans.group_classes.features_te : plans.group_classes.features).map((feature, i) => (
                      <li key={i} className="flex items-center gap-2 text-[#3A4A3E]">
                        <div className="w-5 h-5 bg-[#2D5A27]/10 rounded-full flex items-center justify-center">
                          <ArrowRight className="w-3 h-3 text-[#2D5A27]" />
                        </div>
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Button
                    onClick={() => handleSubscribe('group_classes')}
                    disabled={loadingPlan === 'group_classes'}
                    className="w-full bg-[#2D5A27] hover:bg-[#22451E] text-white py-3"
                    data-testid="subscribe-group-btn"
                  >
                    {loadingPlan === 'group_classes' ? (language === 'te' ? 'ప్రాసెసింగ్...' : 'Processing...') : t('subscribe')}
                  </Button>
                </CardContent>
              </Card>

              {/* Carbon Credits */}
              <Card className="bg-[#D2691E] border-[#D2691E] text-white hover:shadow-lg transition-shadow" data-testid="plan-carbon-credits">
                <CardContent className="p-8">
                  <div className="absolute top-4 right-4 bg-white/20 px-3 py-1 rounded-full text-xs font-semibold">
                    {language === 'te' ? 'ప్రత్యేకం' : 'Special'}
                  </div>
                  <h3 className="text-xl font-bold mb-2">
                    {language === 'te' ? plans.carbon_credits.name_te : plans.carbon_credits.name}
                  </h3>
                  <div className="mb-6">
                    <span className="text-4xl font-black">₹5,000</span>
                    <span className="text-white/80 ml-2">{t('oneTime')}</span>
                  </div>
                  <ul className="space-y-3 mb-8">
                    {(language === 'te' ? plans.carbon_credits.features_te : plans.carbon_credits.features).map((feature, i) => (
                      <li key={i} className="flex items-center gap-2 text-white/90">
                        <div className="w-5 h-5 bg-white/20 rounded-full flex items-center justify-center">
                          <ArrowRight className="w-3 h-3 text-white" />
                        </div>
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Button
                    onClick={() => handleSubscribe('carbon_credits')}
                    disabled={loadingPlan === 'carbon_credits'}
                    className="w-full bg-white text-[#D2691E] hover:bg-white/90 py-3"
                    data-testid="subscribe-carbon-btn"
                  >
                    {loadingPlan === 'carbon_credits' ? (language === 'te' ? 'ప్రాసెసింగ్...' : 'Processing...') : t('subscribe')}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Land Details Table */}
        {user?.land_details?.length > 0 && (
          <Card className="bg-white border-[#DEDBD0]" data-testid="land-details-table">
            <CardHeader>
              <CardTitle className="text-[#1A2E1E]">{t('landDetails')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#DEDBD0]">
                      <th className="text-left py-3 px-4 text-[#6A756C] font-medium">{t('surveyNumber')}</th>
                      <th className="text-left py-3 px-4 text-[#6A756C] font-medium">{t('extentAcres')}</th>
                      <th className="text-left py-3 px-4 text-[#6A756C] font-medium">{t('landType')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {user.land_details.map((land, index) => (
                      <tr key={index} className="border-b border-[#DEDBD0]/50">
                        <td className="py-3 px-4 text-[#1A2E1E] font-medium">{land.survey_number}</td>
                        <td className="py-3 px-4 text-[#3A4A3E]">{land.extent_acres}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            land.land_type === 'wet' 
                              ? 'bg-blue-100 text-blue-700' 
                              : 'bg-amber-100 text-amber-700'
                          }`}>
                            {land.land_type === 'wet' ? t('wetLand') : t('dryLand')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
