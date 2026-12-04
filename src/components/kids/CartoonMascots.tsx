import React from 'react';
import { RabbitCutout, SheruBhaiCutout } from './PdfCartoonCutouts';
import {
  ChintuCutout,
  GajjuCutout,
  MithuCutout,
  TinkuCutout,
} from '../mascots/OriginalMascotCutouts';

export type MascotId = 'chintu' | 'gajju' | 'mithu' | 'tinku' | 'rabbit' | 'sheru';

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
    id: 'chintu',
    name: 'Chintu',
    title: 'Banyan Grove Squirrel Buddy',
    gameTitle: 'Science Puzzle & Object Match',
    accentBg: 'from-amber-100 to-emerald-100',
    borderColor: 'border-amber-400',
  },
  {
    id: 'gajju',
    name: 'Gajju',
    title: 'Playful Baby Elephant',
    gameTitle: 'Memory Match Challenge',
    accentBg: 'from-sky-100 to-indigo-100',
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
    id: 'mithu',
    name: 'Mithu',
    title: 'Smart Talking Parrot',
    gameTitle: 'Fun Math & Word Blitz',
    accentBg: 'from-emerald-100 to-lime-100',
    borderColor: 'border-emerald-400',
  },
  {
    id: 'tinku',
    name: 'Tinku',
    title: 'Bouncy Bamboo Panda',
    gameTitle: 'Shapes & Nature Spotter',
    accentBg: 'from-slate-100 to-teal-100',
    borderColor: 'border-teal-400',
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
  if (id === 'chintu') return <ChintuCutout className={className} />;
  if (id === 'gajju') return <GajjuCutout className={className} />;
  if (id === 'rabbit') return <RabbitCutout className={className} />;
  if (id === 'mithu') return <MithuCutout className={className} />;
  if (id === 'tinku') return <TinkuCutout className={className} />;
  return <SheruBhaiCutout className={className} />;
};
