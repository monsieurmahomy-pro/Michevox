"use client";

import { motion } from "framer-motion";
import { Star, Quote } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";

const testimonials = [
  {
    name: "Aminata Diallo",
    role: "Entrepreneur, Dakar",
    content:
      "Michevox a transformé mon activité. Je gère 3 boutiques et mes contacts depuis une seule plateforme. Mes ventes ont doublé en 2 mois.",
    rating: 5,
  },
  {
    name: "Patrick Moukoko",
    role: "Commerçant, Brazzaville",
    content:
      "L'automatisation WhatsApp me fait gagner des heures chaque jour. Les paiements Mobile Money marchent parfaitement.",
    rating: 5,
  },
  {
    name: "Fatou Traoré",
    role: "E-commerçante, Abidjan",
    content:
      "Interface super intuitive et le CRM m'aide à suivre mes prospects efficacement. Je recommande à 100%.",
    rating: 5,
  },
];

export default function Testimonials() {
  return (
    <section className="py-20 md:py-28 bg-muted/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-primary text-sm font-semibold uppercase tracking-wider">
            Témoignages
          </span>
          <h2 className="text-3xl md:text-4xl font-bold mt-3 mb-4">
            Ils nous font confiance
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((item, index) => (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="h-full">
                <CardContent className="p-6">
                  <Quote className="h-8 w-8 text-primary/20 mb-4" />
                  <div className="flex gap-0.5 mb-4">
                    {Array.from({ length: item.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground mb-6">
                    "{item.content}"
                  </p>
                  <div className="flex items-center gap-3">
                    <Avatar name={item.name} size="sm" />
                    <div>
                      <p className="font-semibold text-sm">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.role}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
