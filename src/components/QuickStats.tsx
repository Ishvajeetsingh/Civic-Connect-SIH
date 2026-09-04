import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, Clock, CheckCircle, AlertCircle } from "lucide-react";

const QuickStats = () => {
  const stats = [
    {
      title: "मुद्दे रिपोर्ट किए गए",
      value: "2,847",
      icon: AlertCircle,
      progress: 75,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      title: "समस्याएं हल हुईं",
      value: "2,156",
      icon: CheckCircle,
      progress: 85,
      color: "text-success",
      bgColor: "bg-success/10",
    },
    {
      title: "औसत समाधान समय",
      value: "24 घंटे",
      icon: Clock,
      progress: 90,
      color: "text-secondary",
      bgColor: "bg-secondary/10",
    },
    {
      title: "सामुदायिक भागीदारी",
      value: "89%",
      icon: TrendingUp,
      progress: 89,
      color: "text-civic-green",
      bgColor: "bg-civic-green/10",
    },
  ];

  return (
    <section className="py-16 bg-gradient-subtle">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
            वास्तविक समय में प्रगति
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            आपके शहर में सिविक सुधार का प्रभाव देखें
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <Card 
              key={index}
              className="hover:shadow-civic transition-all duration-300 transform hover:-translate-y-1"
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={`p-2 rounded-full ${stat.bgColor}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className={`text-2xl font-bold ${stat.color}`}>
                    {stat.value}
                  </div>
                  <Progress 
                    value={stat.progress} 
                    className="h-2"
                  />
                  <p className="text-xs text-muted-foreground">
                    +12% इस महीने से
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-12 text-center">
          <div className="inline-flex items-center space-x-4 bg-card p-6 rounded-xl shadow-civic">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">12+</div>
              <div className="text-sm text-muted-foreground">भाषाएं</div>
            </div>
            <div className="w-px h-12 bg-border"></div>
            <div className="text-center">
              <div className="text-2xl font-bold text-success">24/7</div>
              <div className="text-sm text-muted-foreground">AI सहायता</div>
            </div>
            <div className="w-px h-12 bg-border"></div>
            <div className="text-center">
              <div className="text-2xl font-bold text-secondary">100%</div>
              <div className="text-sm text-muted-foreground">निःशुल्क</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default QuickStats;