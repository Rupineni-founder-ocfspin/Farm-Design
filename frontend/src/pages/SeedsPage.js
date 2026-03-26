import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { Card, CardContent } from '../components/ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '../components/ui/carousel';
import axios from 'axios';
import { Loader2 } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function SeedsPage() {
  const { t, language } = useLanguage();
  const [seeds, setSeeds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSeeds();
  }, []);

  const fetchSeeds = async () => {
    try {
      const response = await axios.get(`${API}/spin/seeds`);
      setSeeds(response.data);
    } catch (error) {
      console.error('Failed to fetch seeds:', error);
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
    <div className="min-h-screen bg-[#F7F6F2] py-8" data-testid="seeds-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1A2E1E] mb-4">{t('seedsTitle')}</h1>
          <p className="text-[#6A756C] text-lg max-w-2xl mx-auto">
            {language === 'te' 
              ? 'అన్ని రకాల విత్తనాల గురించి సమాచారం - చాలా తక్కువ బడ్జెట్‌లో అత్యుత్తమ వివరాలు'
              : 'Information about all seed varieties - best details in very low budget'}
          </p>
        </div>

        {/* Seeds Carousel */}
        <div className="mb-12">
          <Carousel className="w-full max-w-5xl mx-auto" opts={{ align: "start", loop: true }}>
            <CarouselContent>
              {seeds.map((seed) => (
                <CarouselItem key={seed.id} className="md:basis-1/2 lg:basis-1/3">
                  <Card className="bg-white border-[#DEDBD0] overflow-hidden hover:shadow-lg transition-shadow" data-testid={`seed-card-${seed.id}`}>
                    <div className="aspect-video relative overflow-hidden">
                      <img 
                        src={seed.image} 
                        alt={language === 'te' ? seed.name_te : seed.name}
                        className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                      />
                    </div>
                    <CardContent className="p-6">
                      <h3 className="text-lg font-bold text-[#1A2E1E] mb-2">
                        {language === 'te' ? seed.name_te : seed.name}
                      </h3>
                      <p className="text-[#6A756C] text-sm">
                        {language === 'te' ? seed.description_te : seed.description}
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

        {/* Seeds Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {seeds.map((seed) => (
            <Card key={seed.id} className="bg-white border-[#DEDBD0] overflow-hidden hover:-translate-y-1 hover:shadow-lg transition-all cursor-pointer">
              <div className="aspect-video relative overflow-hidden">
                <img 
                  src={seed.image} 
                  alt={language === 'te' ? seed.name_te : seed.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <CardContent className="p-4">
                <h3 className="font-bold text-[#1A2E1E] mb-1">
                  {language === 'te' ? seed.name_te : seed.name}
                </h3>
                <p className="text-[#6A756C] text-sm line-clamp-2">
                  {language === 'te' ? seed.description_te : seed.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
