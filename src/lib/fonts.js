import localFont from 'next/font/local'

export const inter = localFont({
  src: '../fonts/Inter-Variable.ttf',
  variable: '--font-inter',
  display: 'swap',
  weight: '100 900',
})

export const plexArabic = localFont({
  src: [
    { path: '../fonts/IBMPlexSansArabic-Regular.ttf', weight: '400', style: 'normal' },
    { path: '../fonts/IBMPlexSansArabic-Medium.ttf', weight: '500', style: 'normal' },
    { path: '../fonts/IBMPlexSansArabic-SemiBold.ttf', weight: '600', style: 'normal' },
    { path: '../fonts/IBMPlexSansArabic-Bold.ttf', weight: '700', style: 'normal' },
  ],
  variable: '--font-plex-arabic',
  display: 'swap',
})
