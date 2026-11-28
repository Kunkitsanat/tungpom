import {
  Utensils,
  Car,
  ShoppingBag,
  Zap,
  HeartPulse,
  Film,
  MoreHorizontal,
  Wallet,
  Briefcase,
  Gift,
  TrendingUp,
  PlusCircle,
} from 'lucide-react'
import type { CategoryDef } from '../types/finance'

interface CategoryIconProps {
  name: CategoryDef['iconName']
  className?: string
  strokeWidth?: number
}

export function CategoryIcon({
  name,
  className = 'w-5 h-5',
  strokeWidth = 1.5,
}: CategoryIconProps) {
  switch (name) {
    case 'Utensils':
      return <Utensils className={className} strokeWidth={strokeWidth} />
    case 'Car':
      return <Car className={className} strokeWidth={strokeWidth} />
    case 'ShoppingBag':
      return <ShoppingBag className={className} strokeWidth={strokeWidth} />
    case 'Zap':
      return <Zap className={className} strokeWidth={strokeWidth} />
    case 'HeartPulse':
      return <HeartPulse className={className} strokeWidth={strokeWidth} />
    case 'Film':
      return <Film className={className} strokeWidth={strokeWidth} />
    case 'Wallet':
      return <Wallet className={className} strokeWidth={strokeWidth} />
    case 'Briefcase':
      return <Briefcase className={className} strokeWidth={strokeWidth} />
    case 'Gift':
      return <Gift className={className} strokeWidth={strokeWidth} />
    case 'TrendingUp':
      return <TrendingUp className={className} strokeWidth={strokeWidth} />
    case 'PlusCircle':
      return <PlusCircle className={className} strokeWidth={strokeWidth} />
    case 'MoreHorizontal':
    default:
      return <MoreHorizontal className={className} strokeWidth={strokeWidth} />
  }
}
