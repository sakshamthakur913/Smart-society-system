'use client'

import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface LoadingProps {
  message?: string
  className?: string
  fullScreen?: boolean
}

export function Loading({ message = 'Loading...', className, fullScreen = false }: LoadingProps) {
  if (fullScreen) {
    return (
      <div className={cn('flex flex-col items-center justify-center min-h-[400px]', className)}>
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="mt-3 text-sm text-muted-foreground">{message}</p>
      </div>
    )
  }
  return (
    <div className={cn('flex items-center justify-center py-8', className)}>
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <span className="ml-2 text-sm text-muted-foreground">{message}</span>
    </div>
  )
}

export function FullPageLoading() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background">
      <div className="relative">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
      <p className="mt-4 text-sm font-medium text-muted-foreground">Loading Smart Society...</p>
    </div>
  )
}
