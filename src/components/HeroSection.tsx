import { Button } from "@/components/ui/button";
import { MessageCircle, MapPin, Users, Mic } from "lucide-react";
import heroImage from "@/assets/civic-hero.jpg";

const HeroSection = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center bg-gradient-hero overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0 bg-white/5"></div>
      </div>

      <div className="container mx-auto px-4 py-12 relative z-10">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div className="text-white space-y-8">
            <div className="space-y-4">
              <h1 className="text-4xl md:text-6xl font-bold leading-tight">
                Your Voice
                <span className="block text-secondary">Matters</span>
              </h1>
              <p className="text-xl md:text-2xl text-white/90 leading-relaxed">
                Report civic issues instantly with AI-powered assistance. 
                Voice, text, or photos - in your language.
              </p>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap gap-4">
              <Button variant="hero" size="lg" className="group">
                <MessageCircle className="mr-2 h-5 w-5 transition-transform group-hover:scale-110" />
                Start Reporting
              </Button>
              <Button variant="hero-outline" size="lg" className="group">
                <Mic className="mr-2 h-5 w-5 transition-transform group-hover:scale-110" />
                Voice Report
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-6 pt-8">
              <div className="text-center">
                <div className="text-2xl md:text-3xl font-bold text-secondary">2,847</div>
                <div className="text-sm text-white/80">Issues Resolved</div>
              </div>
              <div className="text-center">
                <div className="text-2xl md:text-3xl font-bold text-secondary">12</div>
                <div className="text-sm text-white/80">Languages</div>
              </div>
              <div className="text-center">
                <div className="text-2xl md:text-3xl font-bold text-secondary">24h</div>
                <div className="text-sm text-white/80">Avg Response</div>
              </div>
            </div>
          </div>

          {/* Right Image */}
          <div className="relative">
            <div className="relative z-10 float-animation">
              <img 
                src={heroImage} 
                alt="Civic Engagement Platform" 
                className="w-full h-auto rounded-2xl shadow-hero"
              />
            </div>
            
            {/* Floating Elements */}
            <div className="absolute -top-4 -right-4 bg-white/20 backdrop-blur-sm rounded-full p-4 float-animation" style={{animationDelay: '0.5s'}}>
              <MapPin className="h-8 w-8 text-secondary" />
            </div>
            <div className="absolute -bottom-4 -left-4 bg-white/20 backdrop-blur-sm rounded-full p-4 float-animation" style={{animationDelay: '1s'}}>
              <Users className="h-8 w-8 text-secondary" />
            </div>
          </div>
        </div>
      </div>

      {/* Floating AI Chat Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <Button 
          size="lg" 
          className="rounded-full h-16 w-16 p-0 bg-secondary hover:bg-secondary/90 shadow-chat pulse-civic"
        >
          <MessageCircle className="h-8 w-8 text-white" />
        </Button>
      </div>
    </section>
  );
};

export default HeroSection;