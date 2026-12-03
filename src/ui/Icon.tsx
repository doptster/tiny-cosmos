import { spriteURL } from '../render/sprites';

export function Icon({ name, scale = 3, className = '' }: { name: string; scale?: number; className?: string }) {
  return <img className={'px-icon ' + className} src={spriteURL(name, scale)} alt="" draggable={false} />;
}
