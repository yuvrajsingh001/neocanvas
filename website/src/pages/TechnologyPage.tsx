import React, { useState } from 'react';
import { Eye, Sun, Wand2, ShieldCheck, Cpu, Zap, Sliders, Check } from 'lucide-react';
import { BentoFeatures } from '../components/BentoFeatures';
import { LivingAiStudioDemo } from '../components/LivingAiStudioDemo';
import { HardwareAnatomy } from '../components/HardwareAnatomy';
import { TechSpecsComparison } from '../components/TechSpecsComparison';

export const TechnologyPage: React.FC = () => {
  return (
    <div className="space-y-0">
      
      {/* Header */}
      <section className="pt-14 pb-20 px-6 sm:px-8 lg:px-12 max-w-5xl mx-auto text-center space-y-4">
        <span className="text-xs font-mono uppercase tracking-widest text-stone-500">
          Architecture & Engineering
        </span>
        <h1 className="text-4xl sm:text-6xl font-bold font-display text-stone-900 leading-tight">
          The technology behind the illusion.
        </h1>
        <p className="text-base sm:text-lg text-stone-600 max-w-2xl mx-auto font-normal leading-relaxed">
          How we engineered nanoscale etched glass, dual spectral sensors, and a low-power neural video pipeline to create a screen that never looks like a screen.
        </p>
      </section>

      {/* Interactive Glare & TrueAmbient Demonstrations */}
      <BentoFeatures />

      {/* Living AI Neural Engine Interactive Demo */}
      <LivingAiStudioDemo />

      {/* Layer-by-Layer Hardware Anatomy */}
      <HardwareAnatomy />

      {/* Full Technical Specifications & Comparison */}
      <TechSpecsComparison />

    </div>
  );
};
