import React from 'react';
import {
  GraduationCap,
  Clapperboard,
  MessageCircle,
  Gamepad2,
  Sparkles,
  Wrench,
  CheckSquare,
  Camera,
  Music,
  Palette,
  Wallet,
  Code2,
  Grid
} from 'lucide-react';

const ICONS = {
  GraduationCap,
  Clapperboard,
  MessageCircle,
  Gamepad2,
  Sparkles,
  Wrench,
  CheckSquare,
  Camera,
  Music,
  Palette,
  Wallet,
  Code2
};

export default function CategoryIcon({ name, size = 18 }) {
  const Icon = ICONS[name] || Grid;
  return <Icon size={size} />;
}
