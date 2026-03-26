import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { Leaf, Menu, Globe, User, LogOut, LayoutDashboard, Sprout, Bug, FlaskConical, Camera, MessageCircle, HeartPulse, Beaker } from 'lucide-react';

export function Header() {
  const { language, toggleLanguage, t } = useLanguage();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navLinks = user ? [
    { path: '/dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { path: '/seeds', label: t('seeds'), icon: Sprout },
    { path: '/pests', label: t('pests'), icon: Bug },
    { path: '/infections', label: t('infections'), icon: HeartPulse },
    { path: '/nutrients', label: t('nutrients'), icon: FlaskConical },
    { path: '/diagnosis', label: t('diagnosis'), icon: Camera },
    { path: '/soil-calculator', label: language === 'te' ? 'నేల గణన' : 'Soil Calc', icon: Beaker },
    { path: '/consultation', label: t('consultation'), icon: MessageCircle },
  ] : [];

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 border-b border-[#DEDBD0] backdrop-saturate-150" data-testid="main-header">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group" data-testid="logo-link">
            <div className="w-10 h-10 bg-[#2D5A27] rounded-lg flex items-center justify-center group-hover:bg-[#22451E] transition-colors">
              <Leaf className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="font-black text-xl text-[#1A2E1E] tracking-tight">OCF-SPIN</span>
              <span className="hidden sm:block text-xs text-[#6A756C]">{t('heroSubtitle')}</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                data-testid={`nav-${link.path.slice(1)}`}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all
                  ${isActive(link.path) 
                    ? 'bg-[#2D5A27]/10 text-[#2D5A27]' 
                    : 'text-[#3A4A3E] hover:bg-[#F0EFEA] hover:text-[#2D5A27]'}`}
              >
                <link.icon className="w-4 h-4" />
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* Language Toggle */}
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleLanguage}
              className="flex items-center gap-2 text-[#3A4A3E] hover:text-[#2D5A27] hover:bg-[#F0EFEA]"
              data-testid="language-toggle-button"
            >
              <Globe className="w-4 h-4" />
              <span className="hidden sm:inline">{language === 'en' ? 'తెలుగు' : 'English'}</span>
            </Button>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="flex items-center gap-2" data-testid="user-menu-trigger">
                    <div className="w-8 h-8 bg-[#2D5A27] rounded-full flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                    </div>
                    <span className="hidden sm:inline text-[#1A2E1E] font-medium">{user.name?.split(' ')[0]}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={() => navigate('/profile')} data-testid="profile-menu-item">
                    <User className="w-4 h-4 mr-2" />
                    {t('profile')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600" data-testid="logout-menu-item">
                    <LogOut className="w-4 h-4 mr-2" />
                    {t('logout')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/login')}
                  className="text-[#2D5A27] hover:bg-[#F0EFEA]"
                  data-testid="login-button"
                >
                  {t('login')}
                </Button>
                <Button
                  size="sm"
                  onClick={() => navigate('/register')}
                  className="bg-[#2D5A27] text-white hover:bg-[#22451E]"
                  data-testid="register-button"
                >
                  {t('register')}
                </Button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="mobile-menu-button"
            >
              <Menu className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && user && (
          <nav className="lg:hidden py-4 border-t border-[#DEDBD0]" data-testid="mobile-nav">
            <div className="grid grid-cols-2 gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 px-3 py-3 rounded-lg text-sm font-medium transition-all
                    ${isActive(link.path) 
                      ? 'bg-[#2D5A27]/10 text-[#2D5A27]' 
                      : 'text-[#3A4A3E] hover:bg-[#F0EFEA]'}`}
                >
                  <link.icon className="w-4 h-4" />
                  {link.label}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
