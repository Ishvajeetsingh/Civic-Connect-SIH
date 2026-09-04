import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import QuickStats from "@/components/QuickStats";
import ChatInterface from "@/components/ChatInterface";
import { Button } from "@/components/ui/button";
import { MessageCircle, Smartphone, Mic, Globe, Users, Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const Index = () => {
  const features = [
    {
      icon: MessageCircle,
      title: "AI चैट असिस्टेंट",
      description: "बोलें या लिखें - आपकी भाषा में तुरंत मदद पाएं",
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      icon: Mic,
      title: "वॉयस रिपोर्टिंग",
      description: "सिर्फ बोलकर अपनी समस्या रिपोर्ट करें",
      color: "text-secondary",
      bgColor: "bg-secondary/10",
    },
    {
      icon: Globe,
      title: "12+ भाषाएं",
      description: "अपनी मातृभाषा में सेवा का लाभ उठाएं",
      color: "text-civic-green",
      bgColor: "bg-civic-green/10",
    },
    {
      icon: Smartphone,
      title: "मोबाइल फर्स्ट",
      description: "कहीं भी, कभी भी - ऑफलाइन भी काम करता है",
      color: "text-navy-blue",
      bgColor: "bg-navy-blue/10",
    },
    {
      icon: Users,
      title: "कम्युनिटी पावर",
      description: "आसपास की समस्याओं को देखें और सहयोग करें",
      color: "text-success",
      bgColor: "bg-success/10",
    },
    {
      icon: Shield,
      title: "सुरक्षित और निजी",
      description: "आपकी जानकारी पूरी तरह सुरक्षित रहती है",
      color: "text-destructive",
      bgColor: "bg-destructive/10",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <HeroSection />

      {/* Quick Stats */}
      <QuickStats />

      {/* Features Section */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
              आपकी आवाज़, आपकी शक्ति
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              AI की शक्ति से सिविक समस्याओं को रिपोर्ट करें और समाधान पाएं
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card 
                key={index}
                className="hover:shadow-civic transition-all duration-300 transform hover:-translate-y-1 group"
              >
                <CardHeader>
                  <div className={`w-12 h-12 rounded-lg ${feature.bgColor} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                    <feature.icon className={`h-6 w-6 ${feature.color}`} />
                  </div>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Chat Demo Section */}
      <section className="py-16 bg-gradient-subtle">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
              AI असिस्टेंट से बात करें
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              आजमाकर देखें - सिर्फ टाइप करें या बोलें
            </p>
          </div>

          <ChatInterface />

          <div className="text-center mt-8">
            <Button variant="civic" size="lg" className="group">
              <MessageCircle className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
              अभी शुरू करें
            </Button>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gradient-hero">
        <div className="container mx-auto px-4 text-center">
          <div className="max-w-3xl mx-auto text-white">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              आपका शहर, आपकी जिम्मेदारी
            </h2>
            <p className="text-xl mb-8 text-white/90">
              आज ही सिविक वॉयस से जुड़ें और अपने समुदाय में बदलाव लाएं। 
              आपकी हर रिपोर्ट मायने रखती है।
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button variant="hero" size="lg" className="group">
                <Smartphone className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
                ऐप डाउनलोड करें
              </Button>
              <Button variant="hero-outline" size="lg" className="group">
                <MessageCircle className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
                वेब पर शुरू करें
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-primary text-primary-foreground py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="font-bold text-lg mb-4">CivicVoice</h3>
              <p className="text-primary-foreground/80">
                AI-पावर्ड सिविक एंगेजमेंट प्लेटफॉर्म
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">सेवाएं</h4>
              <ul className="space-y-2 text-primary-foreground/80">
                <li>समस्या रिपोर्ट</li>
                <li>ट्रैकिंग</li>
                <li>कम्युनिटी चैट</li>
                <li>सरकारी अपडेट</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">सहायता</h4>
              <ul className="space-y-2 text-primary-foreground/80">
                <li>उपयोग गाइड</li>
                <li>FAQ</li>
                <li>संपर्क करें</li>
                <li>फीडबैक</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">कानूनी</h4>
              <ul className="space-y-2 text-primary-foreground/80">
                <li>प्राइवेसी पॉलिसी</li>
                <li>नियम और शर्तें</li>
                <li>डेटा सुरक्षा</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-primary-foreground/20 mt-8 pt-8 text-center text-primary-foreground/80">
            <p>&copy; 2024 CivicVoice. सभी अधिकार सुरक्षित।</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;