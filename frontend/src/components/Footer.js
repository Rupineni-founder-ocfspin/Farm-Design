import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { Leaf, Mail, Phone } from 'lucide-react';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-[#1A2E1E] text-white py-12" data-testid="main-footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 bg-[#2D5A27] rounded-lg flex items-center justify-center">
                <Leaf className="w-6 h-6 text-white" />
              </div>
              <span className="font-black text-xl">OCF-SPIN</span>
            </div>
            <p className="text-[#A0B0A4] text-sm leading-relaxed">
              {t('heroDescription')}
            </p>
            <p className="text-[#A0B0A4] text-sm mt-4">
              {t('footerText')}
            </p>
          </div>

          {/* Creator Info */}
          <div>
            <h3 className="font-semibold text-lg mb-4">{t('createdBy')}</h3>
            <p className="text-[#A0B0A4] text-sm leading-relaxed">
              Rupineni Kaanthi
            </p>
            <p className="text-[#6A756C] text-xs mt-2">
              {t('creatorTitle')}
            </p>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-semibold text-lg mb-4">{t('contactUs')}</h3>
            <div className="space-y-3">
              <a href="mailto:contact@ocfspin.com" className="flex items-center gap-2 text-[#A0B0A4] hover:text-white transition-colors text-sm">
                <Mail className="w-4 h-4" />
                contact@ocfspin.com
              </a>
              <a href="tel:+919876543210" className="flex items-center gap-2 text-[#A0B0A4] hover:text-white transition-colors text-sm">
                <Phone className="w-4 h-4" />
                +91 98765 43210
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-[#2D5A27]/30 mt-8 pt-8 text-center text-[#6A756C] text-sm">
          <p>&copy; {new Date().getFullYear()} OCF-SPIN. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
