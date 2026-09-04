import { Button } from "@/components/ui/button";
import LanguageSelector from "./LanguageSelector";
import { Menu, Bell, User } from "lucide-react";
import { useState } from "react";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-background/80 backdrop-blur-lg border-b">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-gradient-civic rounded-lg">
              <div className="w-6 h-6 bg-white rounded-sm flex items-center justify-center">
                <span className="text-xs font-bold text-primary">सी</span>
              </div>
            </div>
            <div>
              <h1 className="font-bold text-lg text-primary">CivicVoice</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">सिविक वॉयस</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-6">
            <a href="#" className="text-foreground hover:text-primary transition-colors">
              होम
            </a>
            <a href="#" className="text-foreground hover:text-primary transition-colors">
              रिपोर्ट करें
            </a>
            <a href="#" className="text-foreground hover:text-primary transition-colors">
              ट्रैक करें
            </a>
            <a href="#" className="text-foreground hover:text-primary transition-colors">
              समुदाय
            </a>
          </nav>

          {/* Actions */}
          <div className="flex items-center space-x-3">
            <LanguageSelector />
            
            <Button variant="ghost" size="sm" className="relative">
              <Bell className="h-4 w-4" />
              <span className="absolute -top-1 -right-1 h-3 w-3 bg-destructive rounded-full text-xs"></span>
            </Button>

            <Button variant="ghost" size="sm" className="hidden sm:flex">
              <User className="h-4 w-4 mr-2" />
              लॉगिन
            </Button>

            <Button variant="civic" size="sm" className="hidden sm:flex">
              रिपोर्ट करें
            </Button>

            {/* Mobile Menu Button */}
            <Button 
              variant="ghost" 
              size="sm" 
              className="md:hidden"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              <Menu className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t bg-background">
            <nav className="flex flex-col space-y-3">
              <a href="#" className="text-foreground hover:text-primary transition-colors px-2">
                होम
              </a>
              <a href="#" className="text-foreground hover:text-primary transition-colors px-2">
                रिपोर्ट करें
              </a>
              <a href="#" className="text-foreground hover:text-primary transition-colors px-2">
                ट्रैक करें
              </a>
              <a href="#" className="text-foreground hover:text-primary transition-colors px-2">
                समुदाय
              </a>
              <div className="flex space-x-2 px-2 pt-2">
                <Button variant="ghost" size="sm" className="flex-1">
                  लॉगिन
                </Button>
                <Button variant="civic" size="sm" className="flex-1">
                  रिपोर्ट करें
                </Button>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;