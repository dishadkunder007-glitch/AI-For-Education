import React from 'react';
import {
  DoraemonCutout,
  RabbitCutout,
  SheruBhaiCutout,
  ShinchanCutout,
  TomAndJerryCutout,
} from './PdfCartoonCutouts';

export type MascotId = 'tom-jerry' | 'rabbit' | 'shinchan' | 'doraemon' | 'sheru';

export interface MascotMeta {
  id: MascotId;
  name: string;
  title: string;
  gameTitle: string;
  accentBg: string;
  borderColor: string;
}

export const MASCOTS: MascotMeta[] = [
  {
    id: 'tom-jerry',
    name: 'Tom and jerry',
    title: 'Playful Cat & Mouse Cutout',
    gameTitle: 'Memory Match Challenge',
    accentBg: 'from-slate-100 to-sky-100',
    borderColor: 'border-sky-400',
  },
  {
    id: 'rabbit',
    name: 'Rabbit',
    title: 'Fluffy Bunny Cutout',
    gameTitle: 'Carrot Counting & Garden Quiz',
    accentBg: 'from-pink-50 to-amber-50',
    borderColor: 'border-pink-400',
  },
  {
    id: 'shinchan',
    name: 'Shinchan',
    title: 'Cheerful Puzzle Kid',
    gameTitle: 'Fun Math & Word Blitz',
    accentBg: 'from-rose-100 to-amber-100',
    borderColor: 'border-rose-400',
  },
  {
    id: 'doraemon',
    name: 'Doraemon',
    title: 'Future Gadget Cat',
    gameTitle: 'Science Puzzle & Object Match',
    accentBg: 'from-sky-100 to-cyan-100',
    borderColor: 'border-sky-400',
  },
  {
    id: 'sheru',
    name: 'Sheru bhai',
    title: 'Friendly Lion Mascot',
    gameTitle: 'Animal & GK Safari Quiz',
    accentBg: 'from-amber-100 to-orange-100',
    borderColor: 'border-amber-400',
  },
];

export const SheruBhaiSvg: React.FC<{ className?: string }> = ({ className = 'w-16 h-20' }) => (
  <SheruBhaiCutout className={className} />
);

export const MascotArtwork: React.FC<{ id: MascotId; className?: string }> = ({
  id,
  className = 'w-16 h-20',
}) => {
  if (id === 'tom-jerry') return <TomAndJerryCutout className={className} />;
  if (id === 'rabbit') return <RabbitCutout className={className} />;
  if (id === 'shinchan') return <ShinchanCutout className={className} />;
  if (id === 'doraemon') return <DoraemonCutout className={className} />;
  return <SheruBhaiCutout className={className} />;
};
