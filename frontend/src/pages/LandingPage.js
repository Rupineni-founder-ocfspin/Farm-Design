import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Leaf, Sprout, Bug, HeartPulse, FlaskConical, Camera, ArrowRight, CheckCircle } from 'lucide-react';

export function LandingPage() {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  const features = [
    { icon: Sprout, title: language === 'te' ? 'విత్తనాలు (S)' : 'Seeds (S)', desc: language === 'te' ? 'అన్ని రకాల విత్తన సమాచారం' : 'Complete seed variety information' },
    { icon: Bug, title: language === 'te' ? 'పురుగులు (P)' : 'Pests (P)', desc: language === 'te' ? 'పురుగుల గుర్తింపు & నియంత్రణ' : 'Pest identification & control' },
    { icon: HeartPulse, title: language === 'te' ? 'వ్యాధులు (I)' : 'Infections (I)', desc: language === 'te' ? 'వ్యాధుల చికిత్స & నివారణ' : 'Disease treatment & prevention' },
    { icon: FlaskConical, title: language === 'te' ? 'పోషకాలు (N)' : 'Nutrients (N)', desc: language === 'te' ? 'పోషక లోప చార్ట్' : 'Nutrient deficiency chart' },
  ];

  const plans = [
    {
      name: language === 'te' ? 'గ్రూప్ క్లాసులు' : 'Group Classes',
      price: '₹2,500',
      period: language === 'te' ? 'సంవత్సరానికి' : 'per year',
      features: language === 'te' 
        ? ['పంట అభ్యాస పత్రం', 'గ్రూప్ శిక్షణ సెషన్లు', 'SPIN జ్ఞానం యాక్సెస్', 'AI రోగనిర్ధారణ']
        : ['Crop practice sheet', 'Group training sessions', 'SPIN knowledge access', 'AI diagnosis tool'],
      accent: false
    },
    {
      name: language === 'te' ? 'కార్బన్ క్రెడిట్స్ ప్రోగ్రామ్' : 'Carbon Credits Program',
      price: '₹5,000',
      period: language === 'te' ? 'ఒక్కసారి చెల్లింపు' : 'one-time payment',
      features: language === 'te'
        ? ['బహుళ మూల్యాంకన దశలు', 'కార్బన్ క్రెడిట్స్ సర్టిఫికేషన్', 'ప్రీమియం సపోర్ట్', 'క్లైమేట్ ప్రోగ్రామ్ యాక్సెస్']
        : ['Multiple evaluation stages', 'Carbon credits certification', 'Premium support', 'Climate program access'],
      accent: true
    }
  ];

  return (
    <div className="min-h-screen bg-[#F7F6F2]">
      {/* Hero Section */}
      <section className="relative overflow-hidden" data-testid="hero-section">
        <div className="absolute inset-0">
          <img 
            src="https://static.prod-images.emergentagent.com/jobs/981afe77-8e82-414a-8fee-e00b5165fd52/images/63fa01ecbb557e2652a9e4722d94a918ef7494ce2c07ef7d86d7a6d3a1ac926f.png"
            alt="Organic texture"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1A2E1E]/90 via-[#1A2E1E]/70 to-transparent"></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32 lg:py-40">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-14 h-14 bg-[#2D5A27] rounded-xl flex items-center justify-center">
                <Leaf className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tighter" data-testid="hero-title">
                  {t('heroTitle')}
                </h1>
                <p className="text-[#D2691E] font-semibold text-lg">{t('heroSubtitle')}</p>
              </div>
            </div>
            
            <p className="text-xl sm:text-2xl text-white/90 font-medium mb-4">
              {t('heroDescription')}
            </p>
            
            <p className="text-white/70 text-lg mb-8 leading-relaxed">
              {t('heroTagline')}
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                size="lg" 
                onClick={() => navigate(user ? '/dashboard' : '/register')}
                className="bg-[#D2691E] hover:bg-[#B05819] text-white px-8 py-6 text-lg font-semibold shadow-lg hover:shadow-xl transition-all"
                data-testid="get-started-btn"
              >
                {t('getStarted')}
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                className="border-white/30 text-white hover:bg-white/10 px-8 py-6 text-lg"
                data-testid="learn-more-btn"
              >
                {t('learnMore')}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* SPIN Features */}
      <section id="features" className="py-20 bg-[#EAE7DE]" data-testid="features-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-[#1A2E1E] mb-4">
              {language === 'te' ? 'SPIN - మీ వ్యవసాయ గైడ్' : 'SPIN - Your Farming Guide'}
            </h2>
            <p className="text-[#6A756C] text-lg max-w-2xl mx-auto">
              {language === 'te' 
                ? 'విత్తనాలు, పురుగులు, వ్యాధులు మరియు పోషకాల గురించి సంపూర్ణ సమాచారం'
                : 'Complete information about Seeds, Pests, Infections, and Nutrients'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="bg-white border-[#DEDBD0] hover:-translate-y-1 hover:shadow-lg transition-all cursor-pointer group" data-testid={`feature-card-${index}`}>
                <CardContent className="p-6 text-center">
                  <div className="w-16 h-16 bg-[#2D5A27]/10 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:bg-[#2D5A27] transition-colors">
                    <feature.icon className="w-8 h-8 text-[#2D5A27] group-hover:text-white transition-colors" />
                  </div>
                  <h3 className="font-bold text-lg text-[#1A2E1E] mb-2">{feature.title}</h3>
                  <p className="text-[#6A756C] text-sm">{feature.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* AI Diagnosis Feature */}
      <section className="py-20 bg-[#F7F6F2]" data-testid="diagnosis-feature-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-[#D2691E]/10 text-[#D2691E] px-4 py-2 rounded-full text-sm font-semibold mb-6">
                <Camera className="w-4 h-4" />
                {language === 'te' ? 'AI పవర్డ్' : 'AI Powered'}
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#1A2E1E] mb-6">
                {language === 'te' ? 'ఫోటో తీసి, సమస్య తెలుసుకోండి' : 'Upload Photo, Get Diagnosis'}
              </h2>
              <p className="text-[#6A756C] text-lg mb-8 leading-relaxed">
                {language === 'te' 
                  ? 'మీ పంట ఫోటో అప్‌లోడ్ చేయండి, AI వ్యాధులు, పురుగులు మరియు పోషక లోపాలను గుర్తిస్తుంది మరియు పరిష్కారాలను సూచిస్తుంది.'
                  : 'Upload your crop photo and our AI will identify diseases, pests, and nutrient deficiencies with recommended treatments.'}
              </p>
              <ul className="space-y-3 mb-8">
                {[
                  language === 'te' ? 'ఖచ్చితమైన వ్యాధి గుర్తింపు' : 'Accurate disease identification',
                  language === 'te' ? 'పురుగుల రకం విశ్లేషణ' : 'Pest type analysis',
                  language === 'te' ? 'పోషక లోపం గుర్తింపు' : 'Nutrient deficiency detection',
                  language === 'te' ? 'సేంద్రీయ పరిష్కారాలు' : 'Organic treatment solutions'
                ].map((item, index) => (
                  <li key={index} className="flex items-center gap-3 text-[#3A4A3E]">
                    <CheckCircle className="w-5 h-5 text-[#2D5A27]" />
                    {item}
                  </li>
                ))}
              </ul>
              <Button 
                onClick={() => navigate(user ? '/diagnosis' : '/register')}
                className="bg-[#2D5A27] hover:bg-[#22451E] text-white px-6 py-3"
                data-testid="try-diagnosis-btn"
              >
                {language === 'te' ? 'ఇప్పుడు ప్రయత్నించండి' : 'Try Now'}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
            <div className="relative">
              <img 
                src="https://static.prod-images.emergentagent.com/jobs/981afe77-8e82-414a-8fee-e00b5165fd52/images/93c62b9072aa37c23eb1932026e5e3c6d1f94ee6bd8d09fd9d5598388c76ab6e.png"
                alt="Crop analysis"
                className="rounded-2xl shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 bg-[#1A2E1E]" data-testid="pricing-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              {t('subscriptionPlans')}
            </h2>
            <p className="text-[#A0B0A4] text-lg">
              {language === 'te' ? '10 ఎకరాల వరకు, ఒక్కో వ్యక్తికి' : 'Per person, up to 10 acres'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {plans.map((plan, index) => (
              <Card 
                key={index} 
                className={`relative overflow-hidden ${plan.accent ? 'bg-[#D2691E] border-[#D2691E]' : 'bg-white border-[#DEDBD0]'}`}
                data-testid={`pricing-card-${index}`}
              >
                {plan.accent && (
                  <div className="absolute top-4 right-4 bg-white/20 text-white px-3 py-1 rounded-full text-xs font-semibold">
                    {language === 'te' ? 'ప్రత్యేకం' : 'Special'}
                  </div>
                )}
                <CardContent className="p-8">
                  <h3 className={`text-xl font-bold mb-2 ${plan.accent ? 'text-white' : 'text-[#1A2E1E]'}`}>
                    {plan.name}
                  </h3>
                  <div className="mb-6">
                    <span className={`text-4xl font-black ${plan.accent ? 'text-white' : 'text-[#2D5A27]'}`}>
                      {plan.price}
                    </span>
                    <span className={`text-sm ml-2 ${plan.accent ? 'text-white/80' : 'text-[#6A756C]'}`}>
                      {plan.period}
                    </span>
                  </div>
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feature, fIndex) => (
                      <li key={fIndex} className={`flex items-center gap-3 ${plan.accent ? 'text-white/90' : 'text-[#3A4A3E]'}`}>
                        <CheckCircle className={`w-5 h-5 ${plan.accent ? 'text-white' : 'text-[#2D5A27]'}`} />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Button 
                    onClick={() => navigate(user ? '/dashboard' : '/register')}
                    className={`w-full py-3 font-semibold ${plan.accent 
                      ? 'bg-white text-[#D2691E] hover:bg-white/90' 
                      : 'bg-[#2D5A27] text-white hover:bg-[#22451E]'}`}
                    data-testid={`subscribe-btn-${index}`}
                  >
                    {t('subscribe')}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Creator Section */}
      <section className="py-20 bg-[#EAE7DE]" data-testid="creator-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="order-2 lg:order-1">
              <img 
                src="https://images.pexels.com/photos/35894304/pexels-photo-35894304.jpeg"
                alt="Farmer in field"
                className="rounded-2xl shadow-xl"
              />
            </div>
            <div className="order-1 lg:order-2">
              <h2 className="text-3xl sm:text-4xl font-bold text-[#1A2E1E] mb-6">
                {t('createdBy')}
              </h2>
              <p className="text-[#D2691E] font-semibold text-lg mb-4">
                Rupineni Kaanthi
              </p>
              <p className="text-[#6A756C] mb-6">
                {t('creatorTitle')}
              </p>
              <p className="text-[#3A4A3E] leading-relaxed">
                {language === 'te' 
                  ? 'వ్యవసాయంలో సంవత్సరాల అనుభవంతో, ప్రతి రైతు స్వతంత్రంగా వ్యవసాయ సమస్యలను పరిష్కరించగలిగేలా ఈ కార్యక్రమాన్ని రూపొందించారు.'
                  : 'With years of experience in farming, this program was created to enable every farmer to independently solve agricultural problems.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bamboo Farming */}
      <section className="py-20 bg-[#F7F6F2]" data-testid="bamboo-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#1A2E1E] mb-6">
                {language === 'te' ? 'వెదురు వ్యవసాయ నైపుణ్యం' : 'Bamboo Farming Expertise'}
              </h2>
              <p className="text-[#6A756C] text-lg mb-6 leading-relaxed">
                {language === 'te' 
                  ? 'వెదురు వ్యవసాయంలో ప్రత్యేక మార్గదర్శకత్వం పొందండి - సుస్థిర ఆదాయానికి అద్భుతమైన మార్గం.'
                  : 'Get specialized guidance in bamboo farming - an excellent path to sustainable income.'}
              </p>
              <Button 
                onClick={() => navigate(user ? '/consultation' : '/register')}
                className="bg-[#2D5A27] hover:bg-[#22451E] text-white"
                data-testid="bamboo-consult-btn"
              >
                {language === 'te' ? 'సంప్రదించండి' : 'Consult Now'}
              </Button>
            </div>
            <div>
              <img 
                src="https://images.pexels.com/photos/761390/pexels-photo-761390.jpeg"
                alt="Bamboo farming"
                className="rounded-2xl shadow-xl"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
