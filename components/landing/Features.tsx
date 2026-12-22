"use client";

import { motion } from "framer-motion";
import {
  MessageSquare,
  Store,
  BarChart3,
  CalendarClock,
  Shield,
  Zap,
  Users,
  Globe,
  Smartphone,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: MessageSquare,
    title: "WhatsApp Business",
    description: "Envoyez des messages, gérez vos conversations et automatisez vos réponses.",
    gradient: "from-emerald-500 to-teal-600",
  },
  {
    icon: Store,
    title: "Multi-Boutiques",
    description: "Créez et gérez plusieurs boutiques avec des produits, commandes et paiements.",
    gradient: "from-blue-500 to-indigo-600",
  },
  {
    icon: Users,
    title: "CRM Intelligent",
    description: "Pipeline commercial, scoring, tags et suivi complet de vos prospects.",
    gradient: "from-purple-500 to-violet-600",
  },
  {
    icon: CalendarClock,
    title: "Planification",
    description: "Programmez vos messages et campagnes pour un envoi automatique.",
    gradient: "from-orange-500 to-red-600",
  },
  {
    icon: BarChart3,
    title: "Analytics",
    description: "Tableaux de bord en temps réel pour suivre vos performances.",
    gradient: "from-pink-500 to-rose-600",
  },
  {
    icon: Shield,
    title: "Sécurité",
    description: "Authentification sécurisée, données chiffrées et protection avancée.",
    gradient: "from-cyan-500 to-blue-600",
  },
  {
    icon: Zap,
    title: "Paiements Mobile",
    description: "Acceptez Mobile Money, Orange Money, MTN via LengoPay.",
    gradient: "from-amber-500 to-orange-600",
  },
  {
    icon: Globe,
    title: "Sous-domaines",
    description: "Chaque boutique a son propre sous-domaine personnalisé.",
    gradient: "from-teal-500 to-emerald-600",
  },
  {
    icon: Smartphone,
    title: "Mobile First",
    description: "Interface optimisée pour mobile, tablette et desktop.",
    gradient: "from-indigo-500 to-purple-600",
  },
];

export default function Features() {
  return (
    <section id="features" className="py-20 md:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-primary text-sm font-semibold uppercase tracking-wider">
            Fonctionnalités
          </span>
          <h2 className="text-3xl md:text-4xl font-bold mt-3 mb-4">
            Tout ce dont vous avez besoin
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Une plateforme complète pour gérer votre activité commerciale via WhatsApp
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="h-full group hover:-translate-y-1 transition-all duration-300">
                  <CardContent className="p-6">
                    <div
                      className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${feature.gradient} text-white mb-4 group-hover:scale-110 transition-transform`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
