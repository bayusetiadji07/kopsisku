import { Apple, Bath, Droplets, LucideIcon, Smile, Zap } from 'lucide-react';
import { NeedId } from '../utils/needs';

export const NEED_ICON: Record<NeedId, LucideIcon> = { stamina: Zap, kenyang: Apple, minum: Droplets, bersih: Bath, ceria: Smile };

/** Each condition keeps its own colour until it runs low; then all turn red. */
const COLOR: Record<NeedId, string> = { stamina: '#D97706', kenyang: '#4D7C0F', minum: '#0284C7', bersih: '#0F766E', ceria: '#BE185D' };
export const LOW = 25;
export const needColor = (id: NeedId, value: number) => (value < LOW ? '#DC2626' : COLOR[id]);
