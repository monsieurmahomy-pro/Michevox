"use client";

import { motion } from "framer-motion";
import { UserPlus, Plug, Rocket } from "lucide-react";

const steps = [
  {
    icon: UserPlus,
    title: "Créez votre compte",
    description: "Inscription gratuite en quelques secondes. Aucune carte bancaire requise.",
    gradient: "from-emerald-500 to-teal-600",
  },
  {
    icon: Plug,
    title: "Configurez votre espace",
    description: "Créez vos boutiques, importez vos contacts et connectez WhatsApp.",
    gradient: "from-blue-500 to-indigo-600",
  },
  {
    icon: Rocket,
    title: "Lancez votre activité",
    description: "Commencez à vendre, automatiser et suivre vos performances.",
    gradient: "from-purple-500 to-violet-600",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 md:py-28 bg-muted/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-primary text-sm font-semibold uppercase tracking-wider">
            Comment ça marche
          </span>
          <h2 className="text-3xl md:text-4xl font-bold mt-3 mb-4">
            3 étapes simples
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Démarrez en quelques minutes, pas besoin de compétences techniques
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.15 }}
                className="text-center"
              >
                <div className="relative inline-flex mb-6">
                  <div
                    className={`p-5 rounded-2xl bg-gradient-to-br ${step.gradient} text-white`}
                  >
                    <Icon className="h-8 w-8" />
                  </div>
                  <span className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-card border-2 border-primary flex items-center justify-center text-sm font-bold text-primary">
                    {index + 1}
                  </span>
                </div>
                <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{step.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
