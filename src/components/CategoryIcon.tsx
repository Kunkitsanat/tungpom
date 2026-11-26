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
}

export function CategoryIcon({ name, className = 'w-5 h-5' }: CategoryIconProps) {
  switch (name) {
    case 'Utensils':
      return <Utensils className={className} />
    case 'Car':
      return <Car className={className} />
    case 'ShoppingBag':
      return <ShoppingBag className={className} />
    case 'Zap':
      return <Zap className={className} />
    case 'HeartPulse':
      return <HeartPulse className={className} />
    case 'Film':
      return <Film className={className} />
    case 'Wallet':
      return <Wallet className={className} />
    case 'Briefcase':
      return <Briefcase className={className} />
    case 'Gift':
      return <Gift className={className} />
    case 'TrendingUp':
      return <TrendingUp className={className} />
    case 'PlusCircle':
      return <PlusCircle className={className} />
    case 'MoreHorizontal':
    default:
      return <MoreHorizontal className={className} />
  }
}
