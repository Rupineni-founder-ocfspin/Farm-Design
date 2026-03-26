import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import axios from 'axios';
import { Loader2, FlaskConical, AlertCircle, CheckCircle } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function NutrientsPage() {
  const { t, language } = useLanguage();
  const [nutrients, setNutrients] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNutrients();
  }, []);

  const fetchNutrients = async () => {
    try {
      const response = await axios.get(`${API}/spin/nutrients`);
      setNutrients(response.data);
    } catch (error) {
      console.error('Failed to fetch nutrients:', error);
    } finally {
      setLoading(false);
    }
  };

  const nutrientColors = {
    'Nitrogen (N)': 'bg-green-100 border-green-300 text-green-800',
    'Phosphorus (P)': 'bg-purple-100 border-purple-300 text-purple-800',
    'Potassium (K)': 'bg-orange-100 border-orange-300 text-orange-800',
    'Calcium (Ca)': 'bg-blue-100 border-blue-300 text-blue-800',
    'Magnesium (Mg)': 'bg-teal-100 border-teal-300 text-teal-800',
    'Sulfur (S)': 'bg-yellow-100 border-yellow-300 text-yellow-800',
    'Iron (Fe)': 'bg-red-100 border-red-300 text-red-800',
    'Zinc (Zn)': 'bg-indigo-100 border-indigo-300 text-indigo-800',
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#2D5A27]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] py-8" data-testid="nutrients-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1A2E1E] mb-4">{t('nutrientsTitle')}</h1>
          <p className="text-[#6A756C] text-lg max-w-2xl mx-auto">
            {language === 'te' 
              ? 'మొక్కల పోషక లోపాలను గుర్తించి, సరైన పరిష్కారాలతో నేల ఆరోగ్యాన్ని మెరుగుపరచండి'
              : 'Identify plant nutrient deficiencies and improve soil health with proper solutions'}
          </p>
        </div>

        {/* Nutrient Deficiency Chart */}
        <Card className="bg-white border-[#DEDBD0] mb-8" data-testid="nutrient-chart">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[#1A2E1E]">
              <FlaskConical className="w-6 h-6 text-[#2D5A27]" />
              {language === 'te' ? 'పోషక లోపం చార్ట్' : 'Nutrient Deficiency Chart'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead>
                  <tr className="border-b-2 border-[#DEDBD0]">
                    <th className="text-left py-4 px-4 text-[#1A2E1E] font-bold">
                      {language === 'te' ? 'పోషకం' : 'Nutrient'}
                    </th>
                    <th className="text-left py-4 px-4 text-[#1A2E1E] font-bold">
                      {language === 'te' ? 'లోప లక్షణాలు' : 'Deficiency Symptoms'}
                    </th>
                    <th className="text-left py-4 px-4 text-[#1A2E1E] font-bold">
                      {language === 'te' ? 'పరిష్కారం' : 'Solution'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {nutrients?.deficiencies?.map((nutrient, index) => (
                    <tr key={nutrient.id} className={`border-b border-[#DEDBD0]/50 ${index % 2 === 0 ? 'bg-[#F7F6F2]/50' : ''}`}>
                      <td className="py-4 px-4">
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${nutrientColors[nutrient.nutrient] || 'bg-gray-100 border-gray-300 text-gray-800'}`}>
                          {language === 'te' ? nutrient.nutrient_te : nutrient.nutrient}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-[#B83A26] mt-0.5 flex-shrink-0" />
                          <span className="text-[#3A4A3E] text-sm">
                            {language === 'te' ? nutrient.symptoms_te : nutrient.symptoms}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-start gap-2">
                          <CheckCircle className="w-4 h-4 text-[#2D5A27] mt-0.5 flex-shrink-0" />
                          <span className="text-[#3A4A3E] text-sm">
                            {language === 'te' ? nutrient.solution_te : nutrient.solution}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Nutrient Cards Grid */}
        <h2 className="text-2xl font-bold text-[#1A2E1E] mb-6">
          {language === 'te' ? 'వివరమైన పోషక సమాచారం' : 'Detailed Nutrient Information'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {nutrients?.deficiencies?.map((nutrient) => (
            <Card key={nutrient.id} className="bg-white border-[#DEDBD0] hover:shadow-lg transition-shadow" data-testid={`nutrient-card-${nutrient.id}`}>
              <CardContent className="p-6">
                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-semibold border mb-4 ${nutrientColors[nutrient.nutrient] || 'bg-gray-100 border-gray-300 text-gray-800'}`}>
                  <FlaskConical className="w-4 h-4" />
                  {language === 'te' ? nutrient.nutrient_te : nutrient.nutrient}
                </div>
                
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-semibold text-[#B83A26] uppercase tracking-wide mb-1">
                      {t('symptoms')}
                    </h4>
                    <p className="text-sm text-[#3A4A3E]">
                      {language === 'te' ? nutrient.symptoms_te : nutrient.symptoms}
                    </p>
                  </div>
                  
                  <div className="bg-[#2D5A27]/10 p-3 rounded-lg">
                    <h4 className="text-xs font-semibold text-[#2D5A27] uppercase tracking-wide mb-1">
                      {t('solution')}
                    </h4>
                    <p className="text-sm text-[#3A4A3E]">
                      {language === 'te' ? nutrient.solution_te : nutrient.solution}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
