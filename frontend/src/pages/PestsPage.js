import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { Card, CardContent } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '../components/ui/carousel';
import axios from 'axios';
import { Loader2, Bug, Shield } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function PestsPage() {
  const { t, language } = useLanguage();
  const [pests, setPests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    fetchPests();
  }, []);

  const fetchPests = async () => {
    try {
      const response = await axios.get(`${API}/spin/pests`);
      setPests(response.data);
    } catch (error) {
      console.error('Failed to fetch pests:', error);
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { value: 'all', label: language === 'te' ? 'అన్నీ' : 'All' },
    { value: 'Sucking Pests', label: language === 'te' ? 'పీల్చే పురుగులు' : 'Sucking Pests' },
    { value: 'Moths', label: language === 'te' ? 'చిమ్మటలు' : 'Moths' },
    { value: 'Caterpillars', label: language === 'te' ? 'గొంగళి పురుగులు' : 'Caterpillars' },
    { value: 'Beetles', label: language === 'te' ? 'బీటిల్స్' : 'Beetles' },
    { value: 'Weevils', label: language === 'te' ? 'వీవిల్స్' : 'Weevils' },
  ];

  const filteredPests = activeCategory === 'all' 
    ? pests 
    : pests.filter(p => p.category === activeCategory);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#2D5A27]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] py-8" data-testid="pests-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1A2E1E] mb-4">{t('pestsTitle')}</h1>
          <p className="text-[#6A756C] text-lg max-w-2xl mx-auto">
            {language === 'te' 
              ? 'వ్యవసాయ శత్రువులు - పురుగులను గుర్తించి, సేంద్రీయ పరిష్కారాలతో నియంత్రించండి'
              : 'Farm enemies - Identify pests and control with organic solutions'}
          </p>
        </div>

        {/* Pests Carousel */}
        <div className="mb-12">
          <Carousel className="w-full max-w-5xl mx-auto" opts={{ align: "start", loop: true }}>
            <CarouselContent>
              {pests.map((pest) => (
                <CarouselItem key={pest.id} className="md:basis-1/2 lg:basis-1/3">
                  <Card className="bg-white border-[#DEDBD0] overflow-hidden h-full" data-testid={`pest-carousel-${pest.id}`}>
                    <div className="aspect-video relative overflow-hidden bg-orange-50">
                      <img 
                        src={pest.image} 
                        alt={language === 'te' ? pest.name_te : pest.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 left-2 bg-[#D2691E] text-white px-2 py-1 rounded text-xs font-medium">
                        {language === 'te' ? pest.category_te : pest.category}
                      </div>
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-bold text-[#1A2E1E] mb-2">
                        {language === 'te' ? pest.name_te : pest.name}
                      </h3>
                      <p className="text-[#6A756C] text-sm mb-3">
                        {language === 'te' ? pest.description_te : pest.description}
                      </p>
                      <div className="flex items-start gap-2 bg-[#2D5A27]/10 p-2 rounded">
                        <Shield className="w-4 h-4 text-[#2D5A27] mt-0.5 flex-shrink-0" />
                        <p className="text-xs text-[#2D5A27]">
                          <span className="font-semibold">{t('solution')}:</span> {language === 'te' ? pest.solution_te : pest.solution}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="hidden md:flex" />
            <CarouselNext className="hidden md:flex" />
          </Carousel>
        </div>

        {/* Category Tabs */}
        <Tabs value={activeCategory} onValueChange={setActiveCategory} className="w-full">
          <TabsList className="flex flex-wrap justify-center gap-2 bg-transparent mb-8">
            {categories.map((cat) => (
              <TabsTrigger
                key={cat.value}
                value={cat.value}
                className="px-4 py-2 rounded-full data-[state=active]:bg-[#2D5A27] data-[state=active]:text-white bg-white border border-[#DEDBD0]"
                data-testid={`pest-tab-${cat.value}`}
              >
                {cat.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value={activeCategory}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPests.map((pest) => (
                <Card key={pest.id} className="bg-white border-[#DEDBD0] overflow-hidden hover:shadow-lg transition-shadow" data-testid={`pest-card-${pest.id}`}>
                  <div className="aspect-video relative overflow-hidden bg-orange-50">
                    <img 
                      src={pest.image} 
                      alt={language === 'te' ? pest.name_te : pest.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2 bg-[#D2691E] text-white px-2 py-1 rounded text-xs font-medium">
                      {language === 'te' ? pest.category_te : pest.category}
                    </div>
                  </div>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-3">
                      <Bug className="w-5 h-5 text-[#D2691E]" />
                      <h3 className="font-bold text-lg text-[#1A2E1E]">
                        {language === 'te' ? pest.name_te : pest.name}
                      </h3>
                    </div>
                    <p className="text-[#6A756C] text-sm mb-4">
                      {language === 'te' ? pest.description_te : pest.description}
                    </p>
                    <div className="bg-[#2D5A27]/10 p-3 rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <Shield className="w-4 h-4 text-[#2D5A27]" />
                        <span className="font-semibold text-[#2D5A27] text-sm">{t('solution')}</span>
                      </div>
                      <p className="text-sm text-[#3A4A3E]">
                        {language === 'te' ? pest.solution_te : pest.solution}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
