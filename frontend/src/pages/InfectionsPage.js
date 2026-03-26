import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { Card, CardContent } from '../components/ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '../components/ui/carousel';
import axios from 'axios';
import { Loader2, HeartPulse, Pill, AlertTriangle } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function InfectionsPage() {
  const { t, language } = useLanguage();
  const [infections, setInfections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInfections();
  }, []);

  const fetchInfections = async () => {
    try {
      const response = await axios.get(`${API}/spin/infections`);
      setInfections(response.data);
    } catch (error) {
      console.error('Failed to fetch infections:', error);
    } finally {
      setLoading(false);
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
    <div className="min-h-screen bg-[#F7F6F2] py-8" data-testid="infections-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1A2E1E] mb-4">{t('infectionsTitle')}</h1>
          <p className="text-[#6A756C] text-lg max-w-2xl mx-auto">
            {language === 'te' 
              ? 'పంట వ్యాధులు - ఆంథ్రాక్నోస్, బ్లైట్, వైరస్ల గుర్తింపు మరియు చికిత్స'
              : 'Crop diseases - Anthracnose, Blight, Viruses identification and treatment'}
          </p>
        </div>

        {/* Infections Carousel */}
        <div className="mb-12">
          <Carousel className="w-full max-w-5xl mx-auto" opts={{ align: "start", loop: true }}>
            <CarouselContent>
              {infections.map((infection) => (
                <CarouselItem key={infection.id} className="md:basis-1/2 lg:basis-1/3">
                  <Card className="bg-white border-[#DEDBD0] overflow-hidden h-full" data-testid={`infection-carousel-${infection.id}`}>
                    <div className="aspect-video relative overflow-hidden bg-red-50">
                      <img 
                        src={infection.image} 
                        alt={language === 'te' ? infection.name_te : infection.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-bold text-[#1A2E1E] mb-2">
                        {language === 'te' ? infection.name_te : infection.name}
                      </h3>
                      <p className="text-xs text-[#D2691E] font-medium mb-2">
                        {t('affectedCrops')}: {language === 'te' ? infection.affected_crops_te : infection.affected_crops}
                      </p>
                    </CardContent>
                  </Card>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="hidden md:flex" />
            <CarouselNext className="hidden md:flex" />
          </Carousel>
        </div>

        {/* Infections Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {infections.map((infection) => (
            <Card key={infection.id} className="bg-white border-[#DEDBD0] overflow-hidden hover:shadow-lg transition-shadow" data-testid={`infection-card-${infection.id}`}>
              <div className="flex flex-col sm:flex-row">
                <div className="sm:w-1/3 aspect-square sm:aspect-auto relative overflow-hidden bg-red-50">
                  <img 
                    src={infection.image} 
                    alt={language === 'te' ? infection.name_te : infection.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <CardContent className="flex-1 p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <HeartPulse className="w-5 h-5 text-[#B83A26]" />
                    <h3 className="font-bold text-lg text-[#1A2E1E]">
                      {language === 'te' ? infection.name_te : infection.name}
                    </h3>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-start gap-2">
                      <span className="text-xs font-semibold text-[#D2691E] bg-[#D2691E]/10 px-2 py-1 rounded">
                        {t('affectedCrops')}
                      </span>
                      <span className="text-sm text-[#3A4A3E]">
                        {language === 'te' ? infection.affected_crops_te : infection.affected_crops}
                      </span>
                    </div>
                    
                    <div className="bg-[#B83A26]/10 p-3 rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <AlertTriangle className="w-4 h-4 text-[#B83A26]" />
                        <span className="font-semibold text-[#B83A26] text-sm">{t('symptoms')}</span>
                      </div>
                      <p className="text-sm text-[#3A4A3E]">
                        {language === 'te' ? infection.symptoms_te : infection.symptoms}
                      </p>
                    </div>
                    
                    <div className="bg-[#2D5A27]/10 p-3 rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <Pill className="w-4 h-4 text-[#2D5A27]" />
                        <span className="font-semibold text-[#2D5A27] text-sm">{t('treatment')}</span>
                      </div>
                      <p className="text-sm text-[#3A4A3E]">
                        {language === 'te' ? infection.treatment_te : infection.treatment}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
